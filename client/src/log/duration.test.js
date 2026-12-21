import test from 'node:test';
import assert from 'node:assert/strict';
import {durations, phase} from './duration.js';

const events=[
  {id:'trial',at:[1,1],until:{event:'finish'}},
  {id:'watch',at:[1,2],until:{chapter:'night'}},
  {id:'travel',at:[2,1],until:{open:true}},
  {id:'finish',at:[2,2]},
];

test('overlapping events include their endpoints and rewind independently',()=>{
  const spans=durations(events,[{id:'night',no:2}]);
  const active=cursor=>spans.filter(s=>phase(s,cursor)==='Ongoing').map(s=>s.event.id);
  assert.deepEqual(active([2,2]),['trial','watch','travel']);
  assert.deepEqual(active([2,3]),['watch','travel']);
  assert.deepEqual(active([3,1]),['travel']);
  assert.deepEqual(active([1,1]),['trial']);
});

test('chapter moves follow identity and deleted endpoints need repair',()=>{
  const [trial,watch]=durations(events.slice(0,3),[{id:'night',no:4}]);
  assert.equal(phase(trial,[2,2]),'Check end');
  assert.equal(phase(watch,[4,100]),'Ongoing');
});
