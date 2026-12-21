import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare, fold, displayName, focusEvents, focusIds, focusTouched, buildGraph, factsOf, factNames, setVis, listVis } from '../src/index.js';
import { rawEvents, entities, aliases, types, chapter1 } from './helpers.js';

const events = prepare(rawEvents);
const graphAt = (cursor, mode = 'event', evs = events, expanded = new Set()) => {
  const state = fold(evs, cursor);
  const focused = focusEvents(evs, cursor, mode);
  const focus = focusIds(focused, state);
  return buildGraph({ state, entities, types, aliases, cursor, focus, focused, expanded, touched: focusTouched(evs, focused) });
};
const names = (g) => g.nodes.map((n) => n.id).sort();

test('every quote exists in the chapter text', () => {
  for (const e of rawEvents) assert.ok(chapter1.includes(e.quote), `${e.id}: quote not found`);
});

test('first-seen events are generated, with mentioned vs appeared', () => {
  const s = fold(events, [1, 3]);
  assert.equal(s.seen['chubby-man'], 'appeared');
  assert.equal(s.seen['elisian-network'], 'mentioned');
  assert.equal(s.seen.lex, undefined);
});

test('a parent learned later re-parents the chain', () => {
  assert.equal(fold(events, [1, 1]).parentOf['solar-system'], undefined);
  assert.equal(fold(events, [1, 3]).parentOf['solar-system'], 'new-universe');
});

test('aliases: the name changes with the cursor', () => {
  const lex = entities.find((e) => e.id === 'lex');
  assert.equal(displayName(lex, aliases, [1, 5]), 'a young man');
  assert.equal(displayName(lex, aliases, [1, 7]), 'Lex');
});

test('disposable entities are on the graph only while the current event touches them', () => {
  assert.ok(names(graphAt([1, 6])).includes('streamer')); // the event that has the streamer
  assert.ok(!names(graphAt([1, 7])).includes('streamer')); // the story moved on: gone
  assert.ok(names(graphAt([1, 6], 'chapter')).includes('streamer')); // "the chapter so far" still touches it
  const star = graphAt([1, 1]).nodes.find((n) => n.id === 'star'); // reached only through the event's emits
  assert.ok(star?.disposable && star.focused);
  assert.ok(!names(graphAt([1, 2])).includes('star'));
});

test('event mode at 1.5: earth pinned, park focused, chain collapsed to a symbol', () => {
  const g = graphAt([1, 5]);
  assert.deepEqual(g.links, [{ child: 'chelsea-park', parent: 'earth', hidden: ['nyc', 'usa'], edge: 'contains' }]);
  assert.ok(g.nodes.find((n) => n.id === 'chelsea-park').focused);
});

test('the symbol can be expanded', () => {
  const g = graphAt([1, 5], 'event', events, new Set(['nyc', 'usa']));
  assert.equal(g.links.length, 3);
});

test('switching to chapter mode keeps the cursor and highlights the chapter so far', () => {
  const ev = graphAt([1, 3], 'event');
  const ch = graphAt([1, 3], 'chapter');
  assert.deepEqual(ev.nodes.filter((n) => n.focused).map((n) => n.id).sort(), ['chubby-man', 'client', 'new-universe', 'small-room', 'solar-system', 'treasure']);
  assert.ok(ch.nodes.find((n) => n.id === 'elisian-network').focused);
  assert.ok(!names(ch).includes('lex')); // nothing past 1.3 leaks in
});

test('relation tone changes: hostile strike becomes friendly assimilation', () => {
  const tone = (c) => fold(events, c).relations.find((r) => r.from === 'lex-system' && r.to === 'lex').tone;
  assert.equal(tone([1, 9]), 'hostile');
  assert.equal(tone([1, 10]), 'friendly');
});

test('status updates drive the node state', () => {
  const st = (c) => graphAt(c).nodes.find((n) => n.id === 'lex').status.state;
  assert.equal(st([1, 8]), 'alive');
  assert.equal(st([1, 9]), 'unconscious');
  assert.equal(fold(events, [1, 10]).status.lex.title, 'The Innkeeper');
});

test('manager edit at the same position as the story\'s own vis event wins', () => {
  const evs = prepare(setVis(rawEvents, [1, 5], 'earth', 'auto'));
  assert.ok(!names(graphAt([1, 5], 'event', evs)).includes('earth'));
});

test('manager: un-pin and pin change visibility from the cursor on', () => {
  const evs = prepare(setVis(rawEvents, [1, 6], 'earth', 'auto'));
  assert.ok(names(graphAt([1, 5], 'event', evs)).includes('earth'));
  assert.ok(!names(graphAt([1, 7], 'event', evs)).includes('earth'));
  const row = listVis(fold(evs, [1, 7]), entities, types).find((r) => r.id === 'earth');
  assert.equal(row.vis, 'auto');
});

test('facts are events: the value of a field is the latest one at or before the cursor, with history', () => {
  const evs = prepare([
    { id: 'f1', at: [1, 1], kind: 'custom', entities: ['lex'], emits: [{ kind: 'fact', entity: 'lex', field: 'age', value: '12' }] },
    { id: 'f2', at: [3, 1], kind: 'custom', entities: ['lex'], emits: [{ kind: 'fact', entity: 'lex', field: 'Age', value: '13' }, { kind: 'fact', entity: 'lex', field: 'eyes', value: 'green' }] },
  ]);
  assert.equal(fold(evs, [1, 5]).facts.lex.age.value, '12');
  assert.deepEqual(fold(evs, [3, 1]).facts.lex.age, { field: 'Age', value: '13', at: [3, 1] }); // same field in any case; the newest spelling shows
  const at = (c) => factsOf(evs, 'lex', c).map((f) => `${f.field}=${f.value}${f.now ? '*' : ''}`);
  assert.deepEqual(at([2, 1]), ['age=12*', 'Age=13', 'eyes=green']); // chapter 2: only the first is current
  assert.deepEqual(at([3, 1]), ['age=12', 'Age=13*', 'eyes=green*']); // chapter 3: 13 replaces 12 (same field, any case)
  assert.deepEqual(factsOf(evs, 'nobody', [3, 1]), []);
});

test('factNames: what the type lists plus what the story already used for that type', () => {
  const evs = prepare([{ id: 'f', at: [1, 1], kind: 'custom', entities: ['lex'], emits: [{ kind: 'fact', entity: 'lex', field: 'eyes', value: 'green' }] }]);
  const names = factNames(evs, [{ id: 'lex', type: 'character' }, { id: 'inn', type: 'location' }], types, 'character');
  assert.deepEqual(names, ['Age', 'Gender', 'Personality', 'eyes']);
  assert.deepEqual(factNames(evs, [{ id: 'lex', type: 'character' }], types, 'location'), []);
});
