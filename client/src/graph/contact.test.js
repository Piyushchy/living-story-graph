import {test} from 'node:test';
import assert from 'node:assert/strict';
import {segments} from './contact.js';

test('A mention has no arrow. Meeting and awareness are independent.', () => {
  assert.deepEqual(segments({forward:'mention'}),[{start:0,end:1,dotted:true,arrow:false}]);
  assert.deepEqual(segments({reverse:'met'}),[{start:1,end:0,dotted:false,arrow:true}]);
  assert.deepEqual(segments({forward:'met',reverse:'knows'}),[
    {start:.5,end:1,dotted:false,arrow:true},
    {start:.5,end:0,dotted:true,arrow:true}
  ]);
  for (const mode of ['met','knows']) {
    const pair=segments({forward:mode,reverse:mode});
    assert.equal(pair.length,2);
    assert.ok(pair.every(s => s.arrow && s.dotted===(mode==='knows')));
  }
});
