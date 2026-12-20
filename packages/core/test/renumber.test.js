import test from 'node:test';
import assert from 'node:assert/strict';
import { moveChapter, removeChapter, eventsUsing } from '../src/index.js';
import { rawEvents } from './helpers.js';

const chapters = [{ id: 'a', no: 1 }, { id: 'b', no: 2 }, { id: 'c', no: 3 }];
const events = [
  { id: 'e1', at: [1, 1] }, { id: 'e2', at: [2, 1] }, { id: 'e3', at: [2, 2] }, { id: 'e4', at: [3, 1] },
];
const aliases = [
  { id: 'x', entity: 'lex', text: 'A', from: [2, 1], to: [3, 1] },
  { id: 'y', entity: 'lex', text: 'B', from: [3, 1] },
  { id: 'z', entity: 'lex', text: 'C', from: [1, 1], to: [2, 2] },
];
const nos = (r) => Object.fromEntries(r.chapters.map((c) => [c.id, c.no]));
const ats = (r) => Object.fromEntries(r.events.map((e) => [e.id, e.at.join('.')]));

test('move chapter 3 to the front: everything follows its chapter', () => {
  const r = moveChapter({ chapters, events, aliases }, 3, 1);
  assert.deepEqual(nos(r), { a: 2, b: 3, c: 1 });
  assert.deepEqual(ats(r), { e1: '2.1', e2: '3.1', e3: '3.2', e4: '1.1' });
  assert.deepEqual(r.aliases.find((a) => a.id === 'x').from, [3, 1]);
  assert.deepEqual(r.aliases.find((a) => a.id === 'x').to, [1, 1]);
});

test('moving to the same place changes nothing', () => {
  const r = moveChapter({ chapters, events, aliases }, 2, 2);
  assert.deepEqual(nos(r), { a: 1, b: 2, c: 3 });
  assert.deepEqual(r.events, events);
});

test('move rejects bad positions', () => {
  assert.throws(() => moveChapter({ chapters, events }, 2, 4), RangeError);
  assert.throws(() => moveChapter({ chapters, events }, 9, 1), RangeError);
});

test('a stored relation event keeps its entity ids (from/to are strings, not positions)', () => {
  const rel = { id: 'r', at: [2, 3], kind: 'relation', from: 'lex', to: 'sam' };
  const r = moveChapter({ chapters, events: [...events, rel] }, 2, 3);
  const out = r.events.find((e) => e.id === 'r');
  assert.deepEqual([out.from, out.to, out.at], ['lex', 'sam', [3, 3]]);
  const r2 = removeChapter({ chapters, events: [...events, rel] }, 1);
  assert.deepEqual(r2.events.find((e) => e.id === 'r').at, [1, 3]);
});

test('input is not mutated', () => {
  const before = JSON.stringify({ chapters, events, aliases });
  moveChapter({ chapters, events, aliases }, 1, 3);
  removeChapter({ chapters, events, aliases }, 2);
  assert.equal(JSON.stringify({ chapters, events, aliases }), before);
});

test('remove chapter 2: its events go, later chapters close the gap', () => {
  const r = removeChapter({ chapters, events, aliases }, 2);
  assert.deepEqual(nos(r), { a: 1, c: 2 });
  assert.deepEqual(ats(r), { e1: '1.1', e4: '2.1' });
  assert.deepEqual(r.removed.events, ['e2', 'e3']);
});

test('remove: an alias that started there goes; one that only ended there becomes open-ended', () => {
  const r = removeChapter({ chapters, events, aliases }, 2);
  assert.deepEqual(r.removed.aliases, ['x']);
  const z = r.aliases.find((a) => a.id === 'z');
  assert.equal(z.to, undefined);
  assert.deepEqual(r.aliases.find((a) => a.id === 'y').from, [2, 1]);
});

test('eventsUsing finds hosts, including use through emitted events', () => {
  assert.deepEqual(eventsUsing(rawEvents, 'earth'), ['e5']); // only named in e5's emits
  assert.ok(eventsUsing(rawEvents, 'lex').includes('e9'));
  assert.deepEqual(eventsUsing(rawEvents, 'nobody'), []);
});
