import test from 'node:test';
import assert from 'node:assert/strict';
import { collapse, visible } from '../src/index.js';

const chain = { park: 'nyc', nyc: 'usa', usa: 'earth' };
const ids = ['earth', 'usa', 'nyc', 'park'];

test('locations: pinned root + focused leaf, middle of the chain collapses', () => {
  const shown = visible({ ids, pinned: new Set(['earth']), focus: new Set(['park']) });
  const { links } = collapse({ ids, parentOf: chain, shown });
  assert.deepEqual([...shown].sort(), ['earth', 'park']);
  assert.deepEqual(links, [{ child: 'park', parent: 'earth', hidden: ['nyc', 'usa'] }]);
});

test('chain members are counted in the ⋯ only, siblings get a +n', () => {
  const withMars = [...ids, 'mars'];
  const shown = visible({ ids: withMars, pinned: new Set(['earth']), focus: new Set(['park']) });
  const { under } = collapse({ ids: withMars, parentOf: { ...chain, mars: 'earth' }, shown });
  assert.deepEqual(under, { earth: ['mars'] });
});

test('clicking the symbol expands only that gap', () => {
  const shown = visible({ ids, pinned: new Set(['earth']), focus: new Set(['park']), expanded: new Set(['nyc', 'usa']) });
  const { links } = collapse({ ids, parentOf: chain, shown });
  assert.equal(links.length, 3);
  assert.ok(links.every((l) => l.hidden.length === 0));
});

test('non-candidates (disposable) are skipped, not counted as hidden', () => {
  const parentOf = { room: 'star', star: 'system', system: 'universe' };
  const cand = ['room', 'universe']; // star + system are disposable
  const shown = new Set(cand);
  const { links } = collapse({ ids: cand, parentOf, shown });
  assert.deepEqual(links, [{ child: 'room', parent: 'universe', hidden: [] }]);
});

test('hidden ancestors with nothing shown above give a dangling link', () => {
  const shown = new Set(['park']);
  const { links } = collapse({ ids, parentOf: chain, shown });
  assert.deepEqual(links, [{ child: 'park', parent: null, hidden: ['nyc', 'usa', 'earth'] }]);
});

test('same module folds clones under the main character', () => {
  const cloneIds = ['main', 'c1', 'c2'];
  const cloneOf = { c1: 'main', c2: 'main' };
  const shown = visible({ ids: cloneIds, pinned: new Set(['main']) });
  assert.deepEqual(collapse({ ids: cloneIds, parentOf: cloneOf, shown }).under, { main: ['c1', 'c2'] });
  const open = visible({ ids: cloneIds, pinned: new Set(['main']), expanded: new Set(['c1', 'c2']) });
  assert.equal(collapse({ ids: cloneIds, parentOf: cloneOf, shown: open }).links.length, 2);
});
