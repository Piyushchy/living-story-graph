import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { memoryStore } from '../src/store/memory.js';
import { seed } from '../src/seed.js';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';

// A fresh seeded server per test file; every request goes over real HTTP.
const store = memoryStore();
await seed(store, config.seedDir);
const server = createApp(store).listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
test.after(() => server.close());

const call = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
};
const get = (p) => call('GET', p);

test('health', async () => assert.deepEqual((await get('/health')).body, { ok: true }));

test('GET /story has the same shape as the client fixtures', async () => {
  const { body: s } = await get('/story');
  const fixture = (f) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
  assert.deepEqual(s.events, fixture('events.json'));
  assert.deepEqual(s.entities, fixture('entities.json'));
  assert.deepEqual(Object.keys(s.types).sort(), ['character', 'general', 'item', 'location', 'organization']);
  assert.equal(s.types.character.id, undefined); // keyed by id, not repeated inside
  assert.equal(s.chapters[1], readFileSync(new URL('../../data/chapters/ch1.md', import.meta.url), 'utf8'));
  assert.equal(s.chapterTitles[1], 'Chapter 1');
});

test('seeded events keep their order', async () => {
  const ids = (await get('/events')).body.map((e) => e.id);
  assert.deepEqual(ids, ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10']);
});

test('two entities with the same name get different ids', async () => {
  const a = await call('POST', '/entities', { name: 'Kitchen', type: 'location' });
  const b = await call('POST', '/entities', { name: 'Kitchen', type: 'location' });
  assert.equal(a.status, 201);
  assert.deepEqual([a.body.id, b.body.id], ['kitchen', 'kitchen-2']);
  assert.equal((await get('/entities/kitchen-2')).body.name, 'Kitchen');
});

test('validation: bad bodies are 400 with a reason', async () => {
  assert.equal((await call('POST', '/entities', { type: 'location' })).body.error, 'name is required');
  assert.equal((await call('POST', '/events', { at: [0, 1], kind: 'custom' })).status, 400);
  assert.equal((await call('POST', '/events', { at: [1, 1] })).body.error, 'kind is required');
  assert.equal((await call('POST', '/aliases', { entity: 'lex', text: 'x', from: 'soon' })).status, 400);
  assert.equal((await call('POST', '/types', { name: 'T', vis: 'sometimes' })).status, 400);
  assert.equal((await call('POST', '/entities', [1, 2])).status, 400);
});

test('malformed JSON is 400, unknown routes are 404', async () => {
  const res = await fetch(`${base}/entities`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nope' });
  assert.equal(res.status, 400);
  assert.equal((await get('/nothing-here')).status, 404);
  assert.equal((await get('/entities/ghost')).status, 404);
});

test('POST with an id that exists is 409; PUT is an upsert', async () => {
  assert.equal((await call('POST', '/entities', { id: 'lex', name: 'Lex 2', type: 'character' })).status, 409);
  const ev = { kind: 'vis', at: [1, 5], entity: 'earth', vis: 'auto', meta: true };
  const id = encodeURIComponent('vis:earth@1.5'); // ids may contain : and @
  assert.equal((await call('PUT', `/events/${id}`, ev)).status, 200);
  assert.equal((await call('PUT', `/events/${id}`, { ...ev, vis: 'pin' })).body.vis, 'pin');
  assert.equal((await get(`/events/${id}`)).body.vis, 'pin');
  assert.equal((await call('DELETE', `/events/${id}`)).status, 204);
  assert.equal((await get(`/events/${id}`)).status, 404);
});

test('an entity the story uses cannot be deleted (409), unless forced; its aliases go with it', async () => {
  const r = await call('DELETE', '/entities/lex');
  assert.equal(r.status, 409);
  assert.match(r.body.error, /used by \d+ event/);
  assert.ok((await get('/aliases')).body.some((a) => a.entity === 'lex'));
  assert.equal((await call('DELETE', '/entities/lex?force=1')).status, 204);
  assert.ok(!(await get('/aliases')).body.some((a) => a.entity === 'lex'));
});

test('an unused entity deletes cleanly', async () => {
  await call('POST', '/entities', { name: 'Spare', type: 'item' });
  assert.equal((await call('DELETE', '/entities/spare')).status, 204);
});

test('chapters: add, edit, list in order', async () => {
  const c2 = await call('POST', '/chapters', { text: 'Second chapter text.' });
  assert.equal(c2.status, 201);
  assert.equal(c2.body.no, 2);
  assert.equal(c2.body.title, 'Chapter 2');
  const edited = await call('PUT', `/chapters/${c2.body.id}`, { title: 'The Inn' });
  assert.deepEqual([edited.body.title, edited.body.text, edited.body.no], ['The Inn', 'Second chapter text.', 2]);
  assert.deepEqual((await get('/chapters')).body.map((c) => c.no), [1, 2]);
  assert.equal((await call('POST', '/chapters', {})).status, 400);
});

test('chapters: moving one carries its events and aliases with it', async () => {
  const ch = (await get('/chapters')).body;
  await call('PUT', '/events/n1', { at: [2, 1], kind: 'custom', text: 'in chapter two' });
  await call('PUT', '/aliases/n1', { entity: 'earth', text: 'The World', from: [2, 1] });

  const moved = await call('POST', `/chapters/${ch[1].id}/move`, { to: 1 });
  assert.equal(moved.status, 200);
  assert.deepEqual(moved.body.map((c) => [c.id, c.no]), [[ch[1].id, 1], [ch[0].id, 2]]);
  assert.deepEqual((await get('/events/n1')).body.at, [1, 1]); // followed its chapter
  assert.deepEqual((await get('/events/e1')).body.at, [2, 1]); // old chapter 1 is now chapter 2
  assert.deepEqual((await get('/aliases/n1')).body.from, [1, 1]);
  const story = (await get('/story')).body;
  assert.equal(story.chapters[1], 'Second chapter text.');

  assert.equal((await call('POST', `/chapters/${ch[0].id}/move`, { to: 7 })).status, 400);
  assert.equal((await call('POST', '/chapters/ghost/move', { to: 1 })).status, 404);
});

test('chapters: deleting one removes its events and closes the gap', async () => {
  const [first, second] = (await get('/chapters')).body; // 'The Inn' is now no 1
  const r = await call('DELETE', `/chapters/${first.id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.removedEvents, ['n1']);
  assert.deepEqual(r.body.removedAliases, ['n1']);
  assert.equal((await get('/events/n1')).status, 404);
  assert.deepEqual((await get('/chapters')).body.map((c) => [c.id, c.no]), [[second.id, 1]]);
  assert.deepEqual((await get('/events/e1')).body.at, [1, 1]); // renumbered back down
});

test('types: a GUI style edit is stored and comes back in /story', async () => {
  const t = (await get('/story')).body.types.character;
  const put = await call('PUT', '/types/character', { ...t, vars: { '': { glow: '18' } } });
  assert.equal(put.status, 200);
  assert.deepEqual((await get('/story')).body.types.character.vars, { '': { glow: '18' } });
});

test('chapters: a client-made id is kept, and used twice it is a 409', async () => {
  const a = await call('POST', '/chapters', { id: 'c-mine', title: 'Mine', text: 'Hello.' });
  assert.equal(a.status, 201);
  assert.equal(a.body.id, 'c-mine');
  assert.equal((await call('POST', '/chapters', { id: 'c-mine', text: 'again' })).status, 409);
  const s = (await get('/story')).body;
  assert.equal(s.chapterList.find((c) => c.id === 'c-mine').text, 'Hello.');
  await call('DELETE', '/chapters/c-mine');
});

test('batch: entity, event and alias land together; delete is by id', async () => {
  const r = await call('POST', '/batch', {
    put: {
      entities: [{ id: 'zed', name: 'Zed', type: 'character' }],
      events: [{ id: 'ev-z', at: [1, 99], kind: 'custom', text: 'Zed arrives', entities: ['zed'] }],
      aliases: [{ id: 'a-z', entity: 'zed', text: 'the stranger', from: [1, 99] }],
    },
  });
  assert.deepEqual(r.body, { put: 3, del: 0 });
  assert.equal((await get('/entities/zed')).body.name, 'Zed');
  assert.equal((await get('/events/ev-z')).body.text, 'Zed arrives');
  const again = await call('POST', '/batch', { put: { entities: [{ id: 'zed', name: 'Zed', type: 'character' }] } });
  assert.equal(again.status, 200); // upsert: retries are safe
  const d = await call('POST', '/batch', { del: { events: ['ev-z', 'nope'], aliases: ['a-z'] } });
  assert.deepEqual(d.body, { put: 0, del: 3 });
  assert.equal((await get('/events/ev-z')).status, 404);
  await call('DELETE', '/entities/zed');
});

test('batch: one bad document and nothing is written', async () => {
  const r = await call('POST', '/batch', {
    put: { entities: [{ id: 'ok-one', name: 'Fine', type: 'character' }], events: [{ id: 'bad', at: 'x', kind: 'custom' }] },
  });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /put\.events\[bad\]/);
  assert.equal((await get('/entities/ok-one')).status, 404);
  assert.equal((await call('POST', '/batch', { put: { entities: [{ name: 'no id', type: 'character' }] } })).status, 400);
  assert.equal((await call('POST', '/batch', { put: { events: 'x' } })).status, 400);
});

test('types: create one (alien), it comes back in /story, and it cannot be deleted while used', async () => {
  const c = await call('POST', '/types', { name: 'Alien', extends: 'character', vis: 'pin', vars: { '': { fill: '#3c3' } } });
  assert.equal(c.status, 201);
  assert.equal(c.body.id, 'alien');
  assert.equal((await get('/story')).body.types.alien.vars[''].fill, '#3c3');
  await call('PUT', '/entities/zork', { name: 'Zork', type: 'alien' });
  assert.equal((await call('DELETE', '/types/alien')).status, 409);
  await call('DELETE', '/entities/zork');
  assert.equal((await call('DELETE', '/types/alien')).status, 204);
  assert.equal((await get('/types/alien')).status, 404);
});
