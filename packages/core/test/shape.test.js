import test from 'node:test';
import assert from 'node:assert/strict';
import { shapePoints } from '../src/index.js';

test('named shapes: circle is null, polygons are points on the unit circle', () => {
  assert.equal(shapePoints('circle'), null);
  assert.equal(shapePoints(''), null);
  assert.equal(shapePoints(undefined), null);
  assert.equal(shapePoints('hex').length, 6);
  assert.equal(shapePoints('Star').length, 10); // names ignore case
  for (const [x, y] of shapePoints('pentagon')) assert.ok(Math.abs(Math.hypot(x, y) - 1) < 1e-9);
});

test('ngon(N) and star(N, inner)', () => {
  assert.equal(shapePoints('ngon(7)').length, 7);
  assert.equal(shapePoints('ngon(3, 90)').length, 3);
  assert.equal(shapePoints('star(6, 0.4)').length, 12);
  assert.ok(Math.abs(Math.hypot(...shapePoints('star(5, 0.4)')[1]) - 0.4) < 1e-9);
  assert.equal(shapePoints('ngon(2)'), undefined); // too few sides
  assert.equal(shapePoints('ngon(99)'), undefined);
  assert.equal(shapePoints('star(5, 2)'), undefined); // inner radius out of range
});

test('poly(x y, ...) takes any outline in -1..1', () => {
  assert.deepEqual(shapePoints('poly(0 -1, 1 1, -1 1)'), [[0, -1], [1, 1], [-1, 1]]);
  assert.equal(shapePoints('poly(0 -1, 1 1)'), undefined); // needs three corners
  assert.equal(shapePoints('poly(0 -1, 1, -1 1)'), undefined); // a corner needs x and y
  assert.equal(shapePoints('poly(0 -1, 9 9, -1 1)'), undefined); // out of range
});

test('anything else is not a shape', () => {
  assert.equal(shapePoints('blob'), undefined);
  assert.equal(shapePoints('star'.repeat(3)), undefined);
  assert.equal(shapePoints('url(x)'), undefined);
});
