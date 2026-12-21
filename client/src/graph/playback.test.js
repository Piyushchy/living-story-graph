import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from './seed.js';
import { step } from './motion.js';
import { entityId } from '../lib/entityId.js';

test('Default starting positions separate neighbors and isolated entries', () => {
  const nodes = ['a','b','c','d','e'].map((id) => ({id}));
  const positions = seed(nodes,[{a:'a',b:'b'},{a:'b',b:'c'}]);
  assert.equal(new Set([...positions.values()].map((p) => JSON.stringify(p))).size,nodes.length);
});

test('Current event remains brighter and reduced motion finishes the transition', () => {
  const source = {life:0,dim:1,current:true};
  const target = {life:0,dim:1,current:false};
  const link = {source,target,life:0,fade:1};
  const model = {nodes:[source,target],links:[link],hasFocus:true};
  step(model,0.1,new Set(),false);
  assert.ok(link.life > 0 && link.life < 1);
  assert.ok(source.dim > target.dim);
  step(model,0.01,new Set(),true);
  assert.equal(link.life,1);
});

test('Entity identity is independent of display names', () => {
  const id = entityId();
  assert.match(id,/^n-[0-9a-f]{32}$/);
  assert.notEqual(entityId(),id);
});
