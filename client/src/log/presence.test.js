import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstLinks, reconcile } from './presence.js';

const a = { id:'a',at:[1,1],entities:['lex','kitchen'],how:{lex:'mentioned',kitchen:'appeared'} };
const b = { id:'b',at:[1,2],entities:['lex','kitchen-2'],how:{'kitchen-2':'appeared'} };
const c = { id:'c',at:[2,1],entities:['lex'],how:{lex:'appeared'} };
const story = {events:[b,c,a]};

test('Each ID gets its earliest link in each chapter regardless of storage order', () => {
  const first = firstLinks(story.events,1);
  assert.equal(first.get('lex'),a);
  assert.equal(first.get('kitchen'),a);
  assert.equal(first.get('kitchen-2'),b);
  assert.equal(firstLinks(story.events,2).get('lex'),c);
});

test('Deleting a first link transfers only the affected chapter choice', () => {
  const result = reconcile(story,{events:[b,c]},1,new Set(a.entities));
  assert.deepEqual([...result.changed.keys()],['b']);
  assert.deepEqual(result.changed.get('b').how,{'kitchen-2':'appeared',lex:'mentioned'});
  assert.equal(result.story.events[1],c);
});

test('Backdating and editing remove duplicate records and keep unrelated links', () => {
  const earlier = { id:'new',at:[1,1],entities:['lex'] };
  const events = [earlier,{...a,at:[1,2]},{...b,at:[1,3],how:{...b.how,lex:'appeared'}},c];
  const ids = new Set(['lex']);
  const result = reconcile(story,{events},1,ids);
  assert.deepEqual(result.story.events.map((e) => e.how),[{lex:'mentioned'},{kitchen:'appeared'},b.how,c.how]);
  const edit = reconcile(result.story,result.story,1,ids,{lex:'appeared'});
  assert.deepEqual([...edit.changed.keys()],['new']);
  assert.equal(edit.changed.get('new').how.lex,'appeared');
});
