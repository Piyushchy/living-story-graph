import test from 'node:test';
import assert from 'node:assert/strict';
import { reanchor, lineAt } from '../src/index.js';

const ev = (id, quote, n = 1) => ({ id, at: [1, n], kind: 'custom', text: id, quote, entities: [] });
const TEXT = 'Mira walked into the kitchen. Tom was waiting. He nodded.';
const events = [ev('a', 'Mira walked into the kitchen.'), ev('b', 'Tom was waiting.', 2)];

test('reanchor: typing outside a quote leaves every quote alone', () => {
  assert.deepEqual(reanchor(events, 1, TEXT, `Once. ${TEXT}`), []);
  assert.deepEqual(reanchor(events, 1, TEXT, `${TEXT} The end.`), []);
});

test('reanchor: typing inside a quote keeps it linked', () => {
  const next = TEXT.replace('kitchen', 'big kitchen');
  const r = reanchor(events, 1, TEXT, next);
  assert.deepEqual(r.map((e) => [e.id, e.quote]), [['a', 'Mira walked into the big kitchen.']]);
  assert.ok(next.includes(r[0].quote));
  const del = reanchor(events, 1, TEXT, TEXT.replace('walked ', ''));
  assert.equal(del[0].quote, 'Mira into the kitchen.');
});

test('reanchor: touching an end is not inside; cutting an end keeps what survived', () => {
  assert.deepEqual(reanchor(events, 1, TEXT, TEXT.replace('kitchen. ', 'kitchen!! ')).map((e) => e.id), ['a']); // replaced the "." inside
  assert.deepEqual(reanchor(events, 1, TEXT, TEXT.replace('. Tom', '.Tom')), []); // only whitespace between the lines
  const front = reanchor(events, 1, TEXT, TEXT.replace('Mira walked ', ''));
  assert.equal(front[0].quote, 'into the kitchen.');
  const back = reanchor(events, 1, TEXT, TEXT.replace(' waiting.', ''));
  assert.equal(back[0].quote, 'Tom was');
});

test('reanchor: rewriting exactly a linked line keeps the link; swallowing it with more does not; other chapters untouched', () => {
  assert.equal(reanchor(events, 1, TEXT, TEXT.replace('Tom was waiting.', 'Tom sat quietly.'))[0].quote, 'Tom sat quietly.');
  assert.deepEqual(reanchor(events, 1, TEXT, TEXT.replace('Tom was waiting. He', '!')), []);
  assert.deepEqual(reanchor(events, 1, TEXT, TEXT.replace('Tom was waiting.', '')), []); // deleted outright: nothing left to follow
  assert.deepEqual(reanchor(events, 2, TEXT, `${TEXT}!`), []);
  assert.deepEqual(reanchor(events, 1, TEXT, TEXT), []);
});

test('lineAt: caret in a quote, smallest wins; selection by overlap; none in plain text', () => {
  const nested = [ev('wide', 'Mira walked into the kitchen. Tom was waiting.'), ev('narrow', 'Tom was waiting.', 2)];
  assert.equal(lineAt(nested, 1, TEXT, 3, 3).id, 'wide');
  assert.equal(lineAt(nested, 1, TEXT, 35, 35).id, 'narrow');
  assert.equal(lineAt(events, 1, TEXT, 50, 50), null);
  assert.equal(lineAt(events, 1, TEXT, 0, 20).id, 'a');
  assert.equal(lineAt(events, 2, TEXT, 3, 3), null);
});
