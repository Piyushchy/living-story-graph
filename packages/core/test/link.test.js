import test from 'node:test';
import assert from 'node:assert/strict';
import { splitNovel, headingOf, chapterLabel, slotFor, shiftFrom, addLink, prepare, fold } from '../src/index.js';
import { rawEvents, entities, aliases, types, chapter1 } from './helpers.js';

// ---------- splitNovel ----------
test('no headings: the whole paste is one chapter', () => {
  const r = splitNovel(chapter1);
  assert.equal(r.length, 1);
  assert.equal(r[0].title, 'Chapter 1');
  assert.equal(r[0].text, chapter1.trimEnd());
});

test('markdown headings and "Chapter N" lines split, and the heading is not repeated in the text', () => {
  const r = splitNovel('# The Inn\n\nFirst text.\n\nChapter 2: Rain\nSecond text.\n\n## Three\nThird.\n');
  assert.deepEqual(r.map((c) => c.title), ['The Inn', 'Chapter 2: Rain', 'Three']);
  assert.deepEqual(r.map((c) => c.text), ['First text.', 'Second text.', 'Third.']);
});

test('text before the first heading is kept; a heading with nothing under it is dropped', () => {
  const r = splitNovel('Intro words.\n\n# Part One\n\n# Rain\nBody.\r\n'); // also: Windows line endings are normalised
  assert.deepEqual(r, [{ title: 'Chapter 1', text: 'Intro words.' }, { title: 'Rain', text: 'Body.' }]);
});

test('scene breaks and rules are not chapter breaks', () => {
  assert.equal(splitNovel('One.\n\n*****\n\nTwo.\n\n---\n\nThree.').length, 1);
});

test('headingOf reads the first line only; chapterLabel prefers a real title', () => {
  assert.equal(headingOf('\n\n# The Inn\nText'), 'The Inn');
  assert.equal(headingOf('Chapter 12: Rain\nText'), 'Chapter 12: Rain');
  assert.equal(headingOf('Once upon a time\n# Not first'), null);
  assert.equal(headingOf(''), null);
  assert.equal(chapterLabel({ title: 'Chapter 3', text: '# The Inn\nText' }), 'The Inn'); // placeholder title: use the heading
  assert.equal(chapterLabel({ title: 'My own', text: '# The Inn\nText' }), 'My own'); // a title someone chose wins
  assert.equal(chapterLabel({ title: 'Chapter 3', text: 'No heading here' }), 'Chapter 3');
});

// ---------- slot ----------
const at = (quote) => chapter1.indexOf(quote);
const between = 'He reminisced about his days as a kid'; // after e6, before e7

test('the quote used below really is between e6 and e7', () => {
  assert.ok(at(between) > at(rawEvents[5].quote) && at(between) < at(rawEvents[6].quote));
});

test('slotFor puts a new event by text position', () => {
  assert.equal(slotFor(rawEvents, chapter1, 1, at(between)), 7);
  assert.equal(slotFor(rawEvents, chapter1, 1, 0), 1); // before everything
  assert.equal(slotFor(rawEvents, chapter1, 1, chapter1.length - 1), 11); // after everything
  assert.equal(slotFor(rawEvents, 'x', 2, 0), 1); // an empty chapter
});

test('shiftFrom moves only positions at or after n in that chapter, and leaves ids alone', () => {
  const docs = [{ id: 'a', at: [1, 6] }, { id: 'b', at: [1, 7] }, { id: 'c', at: [2, 9] }, { id: 'r', at: [1, 8], kind: 'relation', from: 'lex', to: 'sam' }];
  const { docs: out, changed } = shiftFrom(docs, 1, 7);
  assert.deepEqual(out.map((d) => d.at), [[1, 6], [1, 8], [2, 9], [1, 9]]);
  assert.deepEqual(changed.map((d) => d.id), ['b', 'r']);
  assert.deepEqual([out[3].from, out[3].to], ['lex', 'sam']);
});

// ---------- addLink ----------
const story = { types, entities, aliases, events: rawEvents };
const link = (draft, s = story) => addLink({ story: s, chapterText: chapter1, draft: { chapter: 1, start: at(between), quote: between, ...draft } });

test('an event is inserted by text position; later events and aliases shift', () => {
  const r = link({ kind: 'event', text: 'Lex remembers being a kid', picks: [{ id: 'lex' }] });
  assert.deepEqual(r.event.at, [1, 7]);
  assert.deepEqual(r.event.entities, ['lex']);
  const at7 = (id) => r.story.events.find((e) => e.id === id).at;
  assert.deepEqual([at7('e6'), at7('e7'), at7('e10')], [[1, 6], [1, 8], [1, 11]]);
  const sys = r.story.aliases.find((a) => a.entity === 'lex-system');
  assert.deepEqual([sys.from, sys.to], [[1, 9], [1, 10]]);
  assert.deepEqual(r.story.aliases.find((a) => a.entity === 'lex').from, [1, 5]); // before the slot: untouched
});

test('put holds exactly what changed, nothing more', () => {
  const r = link({ kind: 'event', picks: [{ id: 'lex' }] });
  assert.deepEqual(r.put.events.map((e) => e.id).sort(), ['e10', 'e7', 'e8', 'e9', r.event.id].sort());
  assert.deepEqual(r.put.aliases.map((a) => a.entity), ['lex-system']);
  assert.deepEqual(r.put.entities, []);
});

test('the input story is not mutated', () => {
  const before = JSON.stringify(story);
  link({ kind: 'event', picks: [{ id: 'lex' }] });
  assert.equal(JSON.stringify(story), before);
});

test('the result plays: a new entity appears at the new position and the old story is intact', () => {
  const r = link({ kind: 'entity', picks: [{ new: { name: 'Kitchen', type: 'location' }, how: 'mentioned' }] });
  const evs = prepare(r.story.events);
  assert.equal(fold(evs, [1, 6]).seen.kitchen, undefined);
  assert.equal(fold(evs, [1, 7]).seen.kitchen, 'mentioned');
  assert.equal(fold(evs, [1, 11]).status.lex.state, 'alive'); // old e10, now at 1.11
});

test('two new entities with the same name get different ids', () => {
  const a = link({ kind: 'entity', picks: [{ new: { name: 'Kitchen', type: 'location' } }] });
  const b = link({ kind: 'entity', start: at('Lex let out a deep sigh'), quote: 'Lex let out a deep sigh', picks: [{ new: { name: 'Kitchen', type: 'location' } }] }, a.story);
  assert.deepEqual(b.story.entities.slice(-2).map((e) => e.id), ['kitchen', 'kitchen-2']);
});

test('disposable new entities carry the flag', () => {
  const r = link({ kind: 'event', picks: [{ id: 'lex' }, { new: { name: 'Subjects', type: 'character', disposable: true } }] });
  assert.deepEqual(r.put.entities[0].flags, ['disposable']);
});

test('selecting a different name for an existing entity can save it as an alias from here', () => {
  const r = link({ kind: 'entity', alias: true, quote: 'a bored young man', picks: [{ id: 'lex' }] });
  assert.deepEqual(r.put.aliases.at(-1), { id: 'a', entity: 'lex', text: 'a bored young man', from: [1, 7] });
});

test('relation, status, place and parent become derived events', () => {
  const rel = link({ kind: 'relation', relation: { from: { id: 'lex' }, to: { id: 'streamer' }, tone: 'hostile', label: 'rants at' } });
  assert.deepEqual(rel.event.entities, ['lex', 'streamer']);
  assert.deepEqual(rel.event.emits, [{ kind: 'relation', from: 'lex', to: 'streamer', tone: 'hostile', label: 'rants at' }]);

  const st = link({ kind: 'status', status: { entity: { id: 'lex' }, state: 'dead' } });
  assert.deepEqual(st.event.emits, [{ kind: 'status', entity: 'lex', set: { state: 'dead' } }]);

  const loc = link({ kind: 'entity', picks: [{ new: { name: 'Kitchen', type: 'location' } }], parent: { id: 'chelsea-park' } });
  assert.deepEqual(loc.event.emits, [{ kind: 'parent', child: 'kitchen', parent: 'chelsea-park' }]);

  const ev = link({ kind: 'event', expand: true, picks: [{ id: 'lex' }, { id: 'chelsea-park' }], place: { id: 'chelsea-park' } });
  assert.deepEqual(ev.event.emits, [{ kind: 'located', entity: 'lex', place: 'chelsea-park' }]); // a place is not "located" in itself
  assert.equal(ev.event.expand, true);
});

test('a relation to a brand-new entity creates it once', () => {
  const to = { new: { name: 'King William', type: 'character' } };
  const r = link({ kind: 'relation', relation: { from: { id: 'lex' }, to, tone: 'friendly' } });
  assert.equal(r.put.entities.length, 1);
  assert.equal(r.event.emits[0].to, 'king-william');
});

test('no picks is an error', () => {
  assert.throws(() => link({ kind: 'event', picks: [] }), RangeError);
});

// ---- quote.js ----
import { quoteAt, mentionedIn } from '../src/quote.js';

test('quoteAt: trims the selection', () => {
  const t = 'One two three.';
  assert.deepEqual(quoteAt(t, 3, 9), { start: 4, quote: 'two t' });
  assert.equal(quoteAt(t, 3, 4), null);
});

test('quoteAt: a repeated phrase grows to the left until its first occurrence is the chosen one', () => {
  const t = 'He sat down. Then he stood. Later he sat down.';
  const start = t.lastIndexOf('sat down');
  const r = quoteAt(t, start, start + 8);
  assert.equal(t.indexOf(r.quote), r.start);
  assert.ok(r.start < start && r.quote.endsWith('sat down'));
  assert.deepEqual(quoteAt(t, 3, 11), { start: 3, quote: 'sat down' }); // already first: untouched
});

test('mentionedIn: whole words by name or alias, any case', () => {
  const entities = [{ id: 'lex', name: 'Lex' }, { id: 'alex', name: 'Alex' }, { id: 'k', name: 'Kitchen' }];
  const aliases = [{ entity: 'lex', text: 'the tall man' }];
  assert.deepEqual(mentionedIn({ text: 'lex walked into the kitchen.', entities, aliases }), ['lex', 'k']);
  assert.deepEqual(mentionedIn({ text: 'The tall man smiled.', entities, aliases }), ['lex']);
  assert.deepEqual(mentionedIn({ text: 'Alexander', entities, aliases }), []);
});

test('a draft with a fact records it on the line, about the first pick', () => {
  const r = link({ kind: 'entity', picks: [{ id: 'lex' }], fact: { field: 'Age', value: '23' } });
  assert.deepEqual(r.event.emits, [{ kind: 'fact', entity: 'lex', field: 'Age', value: '23' }]);
});
