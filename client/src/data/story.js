// The only place the client learns where the story comes from.
//   blank:   what a first-time visitor gets; bundled: a finished sample story to look around in.
//   saved:   edits made offline, kept in this browser's localStorage.
//   fetchStory: the same shape from the server; null when there is no server.
// Chapters travel as documents ({ id, no, title, text }) in `chapterList`.
import types from '@data/types.json';
import entities from '@data/entities.json';
import aliases from '@data/aliases.json';
import events from '@data/events.json';
import ch1 from '@data/chapters/ch1.md?raw';
import { attrsToFacts } from '@core';
import { api } from './api.js';

const KEY = import.meta.env.VITE_DEMO_AT ? 'lsg.spans-demo.v1' : 'lsg.story.v1';

// Whatever shape a story arrives in -> one shape. The server also sends `chapters` (no -> text)
// and `chapterTitles`; they are derived data, so they are dropped here. Old fixed `attrs`
// (age, gender…) become facts on the first line of the entity (see attrsToFacts).
export function normalize(s) {
  const { chapters, chapterTitles, chapterList, ...rest } = s;
  const list = chapterList ?? Object.entries(chapters ?? {}).map(([no, text]) => ({ id: `c-${no}`, no: +no, title: chapterTitles?.[no] ?? `Chapter ${no}`, text }));
  return { ...rest, ...attrsToFacts(rest), types: { term: { name: "Term", vis: "auto", vars: { "": { shape: "triangle", fill: "#83d6c1" } } }, entry: { name: 'Entry', vis: 'pin', vars: { '': { fill: '#83d6c1', ring: '#44695f' } } }, ...rest.types }, chapterList: [...list].sort((a, b) => a.no - b.no) };
}

export const chaptersOf = (story) => Object.fromEntries(story.chapterList.map((c) => [c.no, c.text]));

// A new author starts here: the kinds of things (character, place…) but no story, and one empty chapter to type into.
const blank = () => normalize({ types, entities: [], aliases: [], events: [], chapterList: [{ id: 'c-1', no: 1, title: 'Chapter 1', text: '' }] });

const bundled = () => normalize(import.meta.env.VITE_NOTEBOOK_SAMPLE ? JSON.parse(import.meta.env.VITE_NOTEBOOK_SAMPLE) : { types, entities, aliases, events, chapters: { 1: ch1 } });

// browser storage can be missing or throw (private windows): never let it break the page
const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

export const hasSaved = () => safe(() => localStorage.getItem(KEY) !== null, false);
export const keepStory = (s) => safe(() => { localStorage.setItem(KEY, JSON.stringify(s)); return true; }, false);
export const forgetStory = () => safe(() => localStorage.removeItem(KEY));

export function loadStory() {
  const saved = safe(() => JSON.parse(localStorage.getItem(KEY) ?? 'null'), null);
  return Array.isArray(saved?.events) && Array.isArray(saved?.chapterList) ? normalize(saved) : import.meta.env.VITE_DEMO_AT ? bundled() : blank();
}
export const sampleStory = bundled;
export const blankStory = blank;

export async function fetchStory() {
  const r = await api('GET', '/story');
  return r.ok && Array.isArray(r.data?.events) && r.data.events.length ? normalize(r.data) : null;
}
