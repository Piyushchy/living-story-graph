import test from 'node:test';
import assert from 'node:assert/strict';
import { addField, attrsToFacts, setDisposable, parsePos, label, addType, typeUsers } from '../src/index.js';
import { types } from './helpers.js';

test('parsePos reads what label() writes, and refuses the rest', () => {
  assert.deepEqual(parsePos('1.8'), [1, 8]);
  assert.deepEqual(parsePos(' 12 : 3 '), [12, 3]);
  assert.equal(parsePos('0.1'), null);
  assert.equal(parsePos('abc'), null);
  assert.equal(parsePos('1'), null);
  assert.deepEqual(parsePos(label([4, 2])), [4, 2]);
});

test('addField: key from the label, unique across the extended chain, schema otherwise untouched', () => {
  const t = addField(types, 'character', 'Height (cm)');
  assert.deepEqual(t.fields.at(-1), { key: 'height-cm', label: 'Height (cm)' });
  assert.equal(types.character.fields, undefined); // input not mutated
  const dup = addField(types, 'character', 'Age'); // "age" already exists on general
  assert.equal(dup.fields.at(-1).key, 'age-2');
  assert.equal(addField(types, 'character', '  '), null);
  assert.equal(addField(types, 'nope', 'x'), null);
});

test('setDisposable: add and remove the flag cleanly', () => {
  const e = { id: 'a', name: 'A', type: 'character' };
  assert.deepEqual(setDisposable(e, true).flags, ['disposable']);
  assert.deepEqual(setDisposable(setDisposable(e, true), false), e);
  assert.deepEqual(setDisposable({ ...e, flags: ['x'] }, true).flags, ['x', 'disposable']);
});

test('addType: id from the name, extends and default state come from the base, vars as given', () => {
  const r = addType(types, { name: 'Alien', base: 'character', vars: { '': { fill: '#0f0' } } });
  assert.equal(r.id, 'alien');
  assert.equal(r.type.extends, 'character');
  assert.equal(r.type.state, types.character.state);
  assert.deepEqual(r.type.vars, { '': { fill: '#0f0' } });
  assert.equal(addType({ ...types, alien: r.type }, { name: 'Alien' }).id, 'alien-2'); // names may repeat, ids never
  assert.equal(addType(types, { name: 'Robot' }).type.extends, undefined);
  assert.equal(addType(types, { name: ' ' }), null);
});

test('typeUsers: entities of the type and types that extend it', () => {
  const t = { ...types, alien: { name: 'Alien', extends: 'character', vars: {} } };
  assert.deepEqual(typeUsers(t, [{ id: 'x', type: 'alien' }], 'alien'), ['x']);
  assert.deepEqual(typeUsers(t, [], 'character'), ['alien']);
  assert.deepEqual(typeUsers(t, [], 'item'), []);
});

test('attrsToFacts: an old attr becomes a fact on the first line the entity is in; running it twice changes nothing more', () => {
  const entities = [{ id: 'a', type: 'character', name: 'A', attrs: { age: '12', eyes: 'green' } }, { id: 'b', type: 'character', name: 'B', attrs: { age: '9' } }];
  const events = [{ id: 'late', at: [2, 1], entities: ['a'] }, { id: 'early', at: [1, 1], entities: ['a'], emits: [{ kind: 'located', entity: 'a', place: 'p' }] }];
  const r = attrsToFacts({ entities, events, types: { general: { fields: [{ key: 'age', label: 'Age' }] }, character: { extends: 'general' } } });
  assert.deepEqual(r.events.find((e) => e.id === 'early').emits.slice(1), [{ kind: 'fact', entity: 'a', field: 'Age', value: '12' }, { kind: 'fact', entity: 'a', field: 'eyes', value: 'green' }]);
  assert.equal(r.events.find((e) => e.id === 'late').emits, undefined);
  assert.equal(r.entities[0].attrs, undefined);
  assert.deepEqual(r.entities[1].attrs, { age: '9' }); // in no line: nothing to attach to, nothing lost
  const again = attrsToFacts({ ...r, entities: entities.slice(0, 1), types: {} }); // attrs still on the stored entity
  assert.equal(again.events.find((e) => e.id === 'early').emits.length, 3);
});
