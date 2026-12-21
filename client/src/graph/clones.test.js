import test from 'node:test';
import assert from 'node:assert/strict';
import {cloneGroups} from './clones.js';

test('copies of copies share the original while keeping independent identities',()=>{
  const groups=cloneGroups({c:'b',b:'a',d:'a',e:'f'});
  assert.equal(groups.get('c').root,'a');
  assert.equal(groups.get('d'),groups.get('a'));
  assert.deepEqual(groups.get('a').ids.slice().sort(),['a','b','c','d']);
  assert.notEqual(groups.get('e'),groups.get('a'));
});

test('cyclic references have no original',()=>{
  assert.equal(cloneGroups({a:'b',b:'a'}).size,0);
});
