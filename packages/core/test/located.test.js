import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare, fold, focusEvents, focusIds, buildGraph } from '../src/index.js';
import { rawEvents, entities, aliases, types } from './helpers.js';

const events = prepare(rawEvents);
const graphAt = (cursor, mode = 'event') => {
  const state = fold(events, cursor);
  const focused = focusEvents(events, cursor, mode);
  const focus = focusIds(focused, state);
  return buildGraph({ state, entities, types, aliases, cursor, focus, focused, expanded: new Set() });
};

test('located persists until changed', () => {
  assert.equal(fold(events, [1, 5]).locatedAt.lex, 'chelsea-park');
  assert.equal(fold(events, [1, 10]).locatedAt.lex, 'chelsea-park');
  assert.equal(fold(events, [1, 4]).locatedAt.lex, undefined);
});

test('regression: at the last event Lex is connected to a place', () => {
  const g = graphAt([1, 10]);
  assert.ok(g.nodes.some((n) => n.id === 'chelsea-park'), 'his place is on the graph');
  assert.deepEqual(g.located.filter((l) => l.from === 'lex'), [{ from: 'lex', to: 'chelsea-park' }]);
  // ...and the place still collapses up to Earth instead of dragging the whole chain in
  assert.deepEqual(g.links.map((l) => [l.child, l.parent, l.hidden]), [['chelsea-park', 'earth', ['nyc', 'usa']]]);
});

test('a place with nobody current in it stays off the graph', () => {
  const ids = graphAt([1, 10]).nodes.map((n) => n.id);
  assert.ok(!ids.includes('small-room'));
});

test('the same-event tie is not drawn on top of a located line', () => {
  const g = graphAt([1, 7]); // event: Lex + the park
  assert.equal(g.located.length, 1);
  assert.equal(g.ties.length, 0);
});

test('chapter mode draws each same-event pair once', () => {
  const g = graphAt([1, 10], 'chapter');
  const keys = g.ties.map((t) => `${t.from}|${t.to}`);
  assert.equal(new Set(keys).size, keys.length);
});

test('place: null means unknown, and clears the link', () => {
  const evs = prepare([
    ...rawEvents,
    { id: 'x1', at: [1, 11], kind: 'located', entity: 'lex', place: null },
  ]);
  assert.equal(fold(evs, [1, 11]).locatedAt.lex, undefined);
  assert.equal(fold(evs, [1, 11]).seen.null, undefined); // null is never recorded as an entity
});
