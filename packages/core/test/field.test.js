import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldOf, nameLike, lastMentioned, guess } from '../src/index.js';

const entities = [{ id: 'lex', name: 'Lex', type: 'character' }, { id: 'mary', name: 'Mary', type: 'character' }];
const aliases = [{ id: 'a1', entity: 'lex', text: 'the boy', from: [1, 1] }];
const types = { character: {}, location: {}, item: {}, organization: {} };

test('"Label: value" is a field; speech, sentences and speakers are not', () => {
  assert.deepEqual(fieldOf('Age: 23'), { field: 'Age', value: '23' });
  assert.deepEqual(fieldOf('Cultivation Level: Mortal'), { field: 'Cultivation Level', value: 'Mortal' });
  assert.deepEqual(fieldOf('Health: Suboptimal (damaged muscles, weakened lungs)').field, 'Health');
  assert.equal(fieldOf('He said: no'), null);
  assert.equal(fieldOf('lex went home: tired'), null);
  assert.equal(fieldOf('Mary: Hello there', { entities }), null, 'a speaker');
  assert.equal(fieldOf('The very long label of far too many words: x'), null);
});

test('nameLike: a name, not a sentence or a field', () => {
  assert.equal(nameLike('the Midnight Inn'), true);
  assert.equal(nameLike('Lex'), true);
  assert.equal(nameLike('Age: 23'), false);
  assert.equal(nameLike('Lex woke up in a small room'), false);
  assert.equal(nameLike('Lex, Mary'), false);
});

test('lastMentioned: the entity named last, by name or alias; null when nobody is', () => {
  assert.equal(lastMentioned({ text: 'Lex spoke. Then Mary replied.', entities }), 'mary');
  assert.equal(lastMentioned({ text: 'Mary spoke. Then the boy replied.', entities, aliases }), 'lex');
  assert.equal(lastMentioned({ text: 'Nobody here.', entities }), null);
  assert.equal(lastMentioned({ text: 'Marylebone', entities }), null, 'whole words only');
});

test('guess: a field line is about the person named just above it, and names nobody new', () => {
  const g = guess({ quote: 'Age: 23', entities, types, before: 'Mary spoke. Lex nodded.\n\nName: Lex Williams\n\n' });
  assert.deepEqual(g.field, { field: 'Age', value: '23' });
  assert.deepEqual(g.about, { id: 'lex' });
  assert.deepEqual(g.fresh, []);
  assert.equal(guess({ quote: 'Age: 23', entities, types }).about, null, 'nobody above: ask');
});

test('guess: a new name is typed by its last word when the story has that type', () => {
  const type = (q, t = types) => guess({ quote: q, entities, types: t }).fresh[0]?.type;
  assert.equal(type('the Midnight Inn'), 'location');
  assert.equal(type('the Status Panel'), 'item');
  assert.equal(type('the Silver Guild'), 'organization');
  assert.equal(type('Old Tom'), 'character');
  assert.equal(type('the Midnight Inn', { character: {} }), 'character', 'no location type: keep the default');
});
