import test from 'node:test';
import assert from 'node:assert/strict';
import { pipe } from './pipe.js';

const row = { type:'character', names:['Lex','Lex Williams'], id:'lex', how:'mentioned',
  event:{ at:[27,1] }, changes:[{ field:'Age',value:'23' },{ field:'Points',value:'0' }] };
const rows = [row,{ ...row, id:'mary', names:['Mary'], how:'appeared' }];

test('Presence belongs to the selected participant even in shared scenes', () => {
  assert.deepEqual(pipe(rows,'character: Lex | appeared'),[]);
  assert.deepEqual(pipe(rows,'range: 27-27 | mentioned | character: Lex Williams'),[row]);
  assert.deepEqual(pipe(rows,'character: lex | range: 28-30'),[]);
});

test('A value filter cannot match an unrelated field', () => {
  assert.deepEqual(pipe(rows,'field: Age | value: 0'),[]);
  assert.deepEqual(pipe(rows,'value: 0 | field: Age'),[]);
  assert.equal(pipe(rows,'id: lex | field: Age | value: 23').length,1);
});

test('Chapter presence composes with later details in either order', () => {
  const intro = {...row,changes:[]};
  const age = {...row,how:null,chapterHow:'mentioned',event:{at:[27,4]}};
  const events = [intro,age];
  assert.deepEqual(pipe(events,'character: Lex'),events);
  assert.deepEqual(pipe(events,'character: Lex | mentioned'),[intro]);
  assert.deepEqual(pipe(events,'mentioned | field: Age | value: 23'),[{...age,changes:[row.changes[0]]}]);
  assert.deepEqual(pipe(events,'field: Age | mentioned'),pipe(events,'mentioned | field: Age'));
});
