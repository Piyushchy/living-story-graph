import test from 'node:test';
import assert from 'node:assert/strict';
import { withEntity, withoutEntity, withEmit, withoutEmit, setEmit, guess } from '../src/index.js';

const base = { id: 'ev1', at: [1, 1], kind: 'custom', text: 't', entities: ['lex', 'tom'], how: { lex: 'appeared' },
  emits: [{ kind: 'relation', from: 'lex', to: 'tom', tone: 'neutral' }, { kind: 'located', entity: 'lex', place: 'kitchen' }] };

test('withEntity: adds once, with how; never mutates', () => {
  const e = withEntity(base, 'zed', 'mentioned');
  assert.deepEqual(e.entities, ['lex', 'tom', 'zed']);
  assert.equal(e.how.zed, 'mentioned');
  assert.equal(withEntity(base, 'lex'), base);
  assert.deepEqual(base.entities, ['lex', 'tom']);
});

test('withoutEntity: removes them and everything the line said about them', () => {
  const e = withoutEntity(base, 'tom');
  assert.deepEqual(e.entities, ['lex']);
  assert.deepEqual(e.emits, [{ kind: 'located', entity: 'lex', place: 'kitchen' }]); // the relation went with Tom
  const none = withoutEntity(withoutEntity(base, 'tom'), 'lex');
  assert.equal('emits' in none, false);
  assert.equal('how' in none, false);
  assert.deepEqual(none.entities ?? [], []);
});

test('withEmit / setEmit / withoutEmit: what the line says', () => {
  const s = withEmit({ id: 'e', entities: ['a'] }, { kind: 'status', entity: 'b', set: { state: 'dead' } });
  assert.deepEqual(s.entities, ['a', 'b']); // b is now in the line
  assert.equal(s.emits.length, 1);
  assert.equal(setEmit(base, 0, { tone: 'hostile' }).emits[0].tone, 'hostile');
  assert.equal(base.emits[0].tone, 'neutral');
  assert.equal(withoutEmit(base, 0).emits.length, 1);
  assert.equal('emits' in withoutEmit(withoutEmit(base, 0), 0), false);
});

const entities = [{ id: 'tom', name: 'Tom', type: 'character' }, { id: 'kitchen', name: 'Kitchen', type: 'location' }];
const types = { character: {}, location: {} };

test('guess: known names, new capitalised names, sentence starters are not names', () => {
  const g = guess({ quote: 'Mira walked into the hall. Tom was waiting.', entities, types });
  assert.deepEqual(g.known, ['tom']);
  assert.deepEqual(g.fresh, [{ name: 'Mira', type: 'character' }]);
  assert.deepEqual(guess({ quote: 'The man sat. Then he left.', entities, types }).fresh, []);
  assert.deepEqual(guess({ quote: 'He met Lex Luthor there.', entities, types }).fresh, [{ name: 'Lex Luthor', type: 'character' }]);
});

test('guess: place from a known location or from "in the …"', () => {
  assert.deepEqual(guess({ quote: 'Tom sat in the Kitchen.', entities, types }).place, { id: 'kitchen' });
  assert.deepEqual(guess({ quote: 'Tom waited in the cellar.', entities, types }).place, { name: 'Cellar' });
  assert.deepEqual(guess({ quote: 'Tom waited in the old cellar, shaking.', entities, types }).place, { name: 'Old cellar' });
  assert.equal(guess({ quote: 'Tom waited.', entities, types }).place, null);
  const g = guess({ quote: 'Tom shouted at Mira.', entities, types }); // a capitalised word after "at" is a person
  assert.equal(g.place, null);
  assert.equal(g.relation.tone, 'hostile');
});

test('guess: a status word names who it is about; a tone verb needs two people', () => {
  const g = guess({ quote: 'Tom was killed by Mira.', entities, types });
  assert.deepEqual(g.status, { state: 'dead', who: { id: 'tom' } });
  assert.deepEqual(g.relation, { tone: 'hostile', from: { id: 'tom' }, to: { name: 'Mira' } });
  assert.deepEqual(guess({ quote: 'Mira hugged Tom.', entities, types }).relation, { tone: 'friendly', from: { name: 'Mira' }, to: { id: 'tom' } });
  assert.equal(guess({ quote: 'Tom hugged the wall.', entities, types }).relation, null);
  assert.equal(guess({ quote: 'He died quietly.', entities, types }).status, null); // nobody to attach it to
});

test('guess: a run of "in X," phrases is a setting, small to large; lower case means a small presence', () => {
  const quote = 'In a small room, in the center of a star, in solar system of little renown, a slightly chubby man was lying in bed with his feet up.';
  const g = guess({ quote, entities: [{ id: 'chubby-man', name: 'chubby man', type: 'character' }], aliases: [{ entity: 'chubby-man', text: 'a slightly chubby man', from: [1, 1] }], types });
  assert.deepEqual(g.chain, [
    { name: 'Small room', disposable: true },
    { name: 'Center of a star', disposable: true },
    { name: 'Solar system of little renown', disposable: true },
  ]);
  assert.deepEqual(g.fresh, []); // the places are not people
  assert.deepEqual(guess({ quote: 'Tom slept in bed, in the Old Inn, under a quilt.', entities, types }).chain?.map((c) => c.disposable), [true, false]);
  assert.equal(guess({ quote: 'Tom lay in bed with a cold.', entities, types }).chain, null); // one "in" is not a setting
  assert.deepEqual(guess({ quote: 'Tom sat in the Kitchen, in the cellar.', entities, types }).chain[0], { id: 'kitchen' }); // known places are found
});
