import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare, fold, buildGraph, labels, tagged, newId, matches, collapse, foldAway } from '../src/index.js';

// Two houses, each with a kitchen; two different people both called Sam.
const entities = [
  { id: 'lex-house', type: 'location', name: "Lex's house" },
  { id: 'mira-house', type: 'location', name: "Mira's house" },
  { id: 'kitchen', type: 'location', name: 'Kitchen' },
  { id: 'kitchen-2', type: 'location', name: 'Kitchen' },
  { id: 'sam', type: 'character', name: 'Sam' },
  { id: 'sam-2', type: 'character', name: 'Sam' },
  { id: 'sam-3', type: 'character', name: 'Sam' },
  { id: 'ann', type: 'character', name: 'Ann' },
];
const types = { location: { vis: 'auto' }, character: { vis: 'pin' } };
const raw = [
  { id: 'a', at: [1, 1], kind: 'custom', entities: entities.map((e) => e.id), emits: [
    { kind: 'parent', child: 'kitchen', parent: 'lex-house' },
    { kind: 'parent', child: 'kitchen-2', parent: 'mira-house' },
    { kind: 'located', entity: 'sam', place: 'kitchen' },
    { kind: 'located', entity: 'sam-2', place: 'kitchen-2' },
  ] },
];
const state = fold(prepare(raw), [1, 1]);
const lab = labels({ entities, aliases: [], state, cursor: [1, 1] });

test('unique names get no hint', () => assert.equal(tagged(lab.get('ann')), 'Ann'));

test('two kitchens are told apart by the house they are in', () => {
  assert.equal(tagged(lab.get('kitchen')), "Kitchen (Lex's house)");
  assert.equal(tagged(lab.get('kitchen-2')), "Kitchen (Mira's house)");
});

test('two Sams in two kitchens: the hint grows until it is unique; one with no place gets a number', () => {
  assert.equal(lab.get('sam').hint, "Lex's house › Kitchen");
  assert.equal(lab.get('sam-2').hint, "Mira's house › Kitchen");
  assert.equal(lab.get('sam-3').hint, '#3');
  const all = ['sam', 'sam-2', 'sam-3'].map((id) => tagged(lab.get(id)));
  assert.equal(new Set(all).size, 3);
});

test('an alias can create a clash, and the hint resolves it', () => {
  const aliases = [{ entity: 'ann', text: 'Sam', from: [1, 1] }];
  const l = labels({ entities, aliases, state, cursor: [1, 1] });
  const names = ['sam', 'sam-2', 'sam-3', 'ann'].map((id) => tagged(l.get(id)));
  assert.equal(new Set(names).size, 4);
});

test('the graph keeps every duplicate as its own node', () => {
  const focus = new Set(['kitchen', 'kitchen-2']);
  const g = buildGraph({ state, entities, types, aliases: [], cursor: [1, 1], focus, focused: [], expanded: new Set() });
  const kitchens = g.nodes.filter((n) => n.name === 'Kitchen');
  assert.equal(kitchens.length, 2);
  assert.deepEqual(kitchens.map((n) => n.hint).sort(), ["Lex's house", "Mira's house"]);
});

test('newId never collides', () => {
  assert.equal(newId(entities, 'Kitchen'), 'kitchen-3');
  assert.equal(newId(entities, 'Lex'), 'lex');
  assert.equal(newId([], '???'), 'x');
});

test('matches returns every candidate, never just one', () => {
  assert.deepEqual(matches({ entities, aliases: [], text: ' kitchen ' }), ['kitchen', 'kitchen-2']);
  assert.deepEqual(matches({ entities, aliases: [{ entity: 'ann', text: 'Sam', from: [1, 1] }], text: 'sam' }).sort(), ['ann', 'sam', 'sam-2', 'sam-3']);
});

test('collapse works on ids, so same-named places fold independently', () => {
  const parentOf = { kitchen: 'lex-house', 'kitchen-2': 'mira-house' };
  const ids = ['lex-house', 'mira-house', 'kitchen', 'kitchen-2'];
  const { under } = collapse({ ids, parentOf, shown: new Set(['lex-house', 'mira-house']) });
  assert.deepEqual(under, { 'lex-house': ['kitchen'], 'mira-house': ['kitchen-2'] });
});

test('foldAway closes an opened node and what was opened beneath it', () => {
  const parentOf = { park: 'nyc', nyc: 'usa', usa: 'earth' };
  const open = new Set(['usa', 'nyc']);
  assert.deepEqual([...foldAway(open, 'usa', [parentOf])], []); // closing usa closes nyc under it
  assert.deepEqual([...foldAway(open, 'nyc', [parentOf])], ['usa']); // closing nyc leaves usa open
  assert.deepEqual([...foldAway(open, 'park', [parentOf])].sort(), ['nyc', 'usa']); // not open: no-op
});
