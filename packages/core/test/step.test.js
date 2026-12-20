import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare, positions, stepEvent, stepChapter, START } from '../src/index.js';
import { rawEvents } from './helpers.js';

const pos = positions(prepare(rawEvents));
const two = [...pos, [2, 1], [2, 2]]; // pretend a second chapter exists

test('positions: one per authored event', () => assert.equal(pos.length, 10));

test('event mode walks one event at a time', () => {
  assert.deepEqual(stepEvent(pos, [1, 3], 1), [1, 4]);
  assert.deepEqual(stepEvent(pos, [1, 3], -1), [1, 2]);
  assert.deepEqual(stepEvent(pos, [1, 1], -1), START);
});

test('chapter mode: forward from 1.3 shows all of chapter 2', () => {
  assert.deepEqual(stepChapter(two, [1, 3], 1), [2, 2]);
});

test('chapter mode: back goes to the end of the previous chapter', () => {
  assert.deepEqual(stepChapter(two, [2, 2], -1), [1, 10]);
  assert.deepEqual(stepChapter(two, [1, 3], -1), START);
});

test('chapter mode in the last chapter finishes that chapter', () => {
  assert.deepEqual(stepChapter(pos, [1, 3], 1), [1, 10]);
  assert.deepEqual(stepChapter(pos, [1, 10], 1), [1, 10]);
});
