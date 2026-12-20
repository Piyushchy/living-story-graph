import test from 'node:test';
import assert from 'node:assert/strict';
import { pipeEmit, pipeOf, inPipes, chains, addLink, prepare, fold, focusEvents, focusIds, focusTouched, buildGraph } from '../src/index.js';
import { rawEvents, entities, aliases, types, chapter1 } from './helpers.js';

test('pipeEmit: "in" is parent for a place and located for anything else; tones are relations', () => {
  const typeOf = (id) => (id === 'room' ? 'location' : 'character');
  assert.deepEqual(pipeEmit({ from: 'room', pipe: 'in', to: 'star' }, typeOf), { kind: 'parent', child: 'room', parent: 'star' });
  assert.deepEqual(pipeEmit({ from: 'tom', pipe: 'in', to: 'room' }, typeOf), { kind: 'located', entity: 'tom', place: 'room' });
  assert.deepEqual(pipeEmit({ from: 'tom', pipe: 'hostile', to: 'mira', label: 'rival' }, typeOf), { kind: 'relation', from: 'tom', to: 'mira', tone: 'hostile', label: 'rival' });
  assert.throws(() => pipeEmit({ from: 'a', pipe: 'near', to: 'b' }, typeOf), RangeError);
});

test('pipeOf is the inverse, and ignores emits that are not joins', () => {
  for (const p of [{ from: 'room', pipe: 'in', to: 'star' }, { from: 'tom', pipe: 'in', to: 'room' }, { from: 'a', pipe: 'friendly', to: 'b' }]) {
    assert.deepEqual(pipeOf(pipeEmit(p, (id) => (id === 'room' ? 'location' : 'character'))), p);
  }
  assert.equal(pipeOf({ kind: 'status', entity: 'tom', set: { state: 'dead' } }), null);
});

test('chains thread "in" pipes into paths, each pipe remembering its emit', () => {
  const emits = [
    { kind: 'parent', child: 'star', parent: 'system' },
    { kind: 'status', entity: 'tom', set: { state: 'asleep' } },
    { kind: 'located', entity: 'tom', place: 'room' },
    { kind: 'parent', child: 'room', parent: 'star' },
  ];
  const [path] = chains(inPipes(emits));
  assert.deepEqual(path.map((p) => p.from), ['tom', 'room', 'star']);
  assert.deepEqual(path.map((p) => p.i), [2, 3, 0]);
  assert.equal(chains(inPipes(emits)).length, 1);
  assert.deepEqual(chains([]), []);
  // a loop does not hang
  assert.ok(chains([{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'x', to: 'a' }, { from: 'c', to: 'a' }]).length >= 1);
});

test('a draft with pipes makes a whole scene in one link: man in room in star in system, all disposable', () => {
  const room = { new: { name: 'Small room', type: 'location', disposable: true } };
  const star = { new: { name: 'Center of a star', type: 'location', disposable: true } };
  const system = { new: { name: 'Solar system of little renown', type: 'location', disposable: true } };
  const man = { id: 'chubby-man' };
  const q = 'a slightly chubby man was lying in bed';
  const r = addLink({
    story: { entities, events: rawEvents, aliases, types },
    chapterText: chapter1,
    draft: { kind: 'event', chapter: 1, start: chapter1.indexOf(q), quote: q, picks: [man], pipes: [{ from: man, pipe: 'in', to: room }, { from: room, pipe: 'in', to: star }, { from: star, pipe: 'in', to: system }] },
  });
  assert.equal(r.put.entities.length, 3);
  assert.ok(r.put.entities.every((e) => e.flags.includes('disposable') && e.type === 'location'));
  assert.deepEqual(r.event.emits.map((x) => x.kind), ['located', 'parent', 'parent']);
  assert.equal(r.event.entities.length, 4); // the man and the three places are all in the line
  const [path] = chains(inPipes(r.event.emits));
  assert.equal(path.length, 3);

  // on the graph: the whole scene while the event is current, and gone at the next one
  const evs = prepare(r.story.events);
  const at = r.event.at;
  const g = (cursor) => { const st = fold(evs, cursor); const f = focusEvents(evs, cursor, 'event'); return buildGraph({ state: st, entities: r.story.entities, types, aliases, cursor, focus: focusIds(f, st), focused: f, expanded: new Set(), touched: focusTouched(evs, f) }); };
  const here = g(at).nodes.map((n) => n.name);
  for (const n of ['Small room', 'Center of a star', 'Solar system of little renown']) assert.ok(here.includes(n), n);
  assert.equal(g(at).links.length, 2); // room in star, star in system (the man's own join is the `located` line)
  assert.equal(g(at).located.length, 1);
  const next = evs.find((e) => e.at[0] === 1 && e.at[1] > at[1] && !e.auto && !e.from);
  assert.ok(!g(next.at).nodes.some((n) => n.name === 'Small room'));
});
