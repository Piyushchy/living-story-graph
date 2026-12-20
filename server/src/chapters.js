import { Router } from 'express';
import { moveChapter, removeChapter } from '../../packages/core/src/index.js';
import { HttpError, bad, route } from './http.js';

// Chapters are numbered 1..N (`no`); events and aliases point at those numbers.
// Moving or deleting a chapter therefore rewrites them too, using the pure functions in core.
const byNo = (a, b) => a.no - b.no;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const load = async (store) => ({
  chapters: (await store.all('chapters')).sort(byNo),
  events: await store.all('events'),
  aliases: await store.all('aliases'),
});

// Write back only what changed, and delete what the pure function removed.
async function save(store, before, after) {
  for (const col of ['chapters', 'events', 'aliases']) {
    const old = new Map(before[col].map((d) => [d.id, d]));
    for (const d of after[col]) if (!same(d, old.get(d.id))) await store.put(col, d);
  }
  for (const id of after.removed?.events ?? []) await store.del('events', id);
  for (const id of after.removed?.aliases ?? []) await store.del('aliases', id);
}

export function chapterRoutes(store) {
  const r = Router();
  const find = async (id) => {
    const all = (await store.all('chapters')).sort(byNo);
    const ch = all.find((c) => c.id === id);
    if (!ch) throw new HttpError(404, 'not found');
    return ch;
  };

  r.get('/', route(async (_q, res) => res.json((await store.all('chapters')).sort(byNo))));

  r.post('/', route(async (req, res) => {
    const { id, title, text } = req.body ?? {};
    if (typeof text !== 'string') throw bad('text is required');
    if (id !== undefined && (typeof id !== 'string' || !id)) throw bad('id must be a string');
    const all = await store.all('chapters');
    if (id && all.some((c) => c.id === id)) throw new HttpError(409, `${id} already exists`); // client-made ids: retries are detectable
    const no = all.reduce((m, c) => Math.max(m, c.no), 0) + 1;
    const ch = { id: id ?? `c-${crypto.randomUUID().slice(0, 8)}`, no, title: title ?? `Chapter ${no}`, text };
    res.status(201).json(await store.put('chapters', ch));
  }));

  // edit title/text only; the number changes through /move
  r.put('/:id', route(async (req, res) => {
    const ch = await find(req.params.id);
    const { title = ch.title, text = ch.text } = req.body ?? {};
    if (typeof text !== 'string' || typeof title !== 'string') throw bad('title and text must be strings');
    res.json(await store.put('chapters', { ...ch, title, text }));
  }));

  r.post('/:id/move', route(async (req, res) => {
    const ch = await find(req.params.id);
    const before = await load(store);
    let after;
    try { after = moveChapter(before, ch.no, req.body?.to); } catch { throw bad('to must be a position from 1 to the number of chapters'); }
    await save(store, before, after);
    res.json((await store.all('chapters')).sort(byNo));
  }));

  r.delete('/:id', route(async (req, res) => {
    const ch = await find(req.params.id);
    const before = await load(store);
    const after = removeChapter(before, ch.no);
    await store.del('chapters', ch.id);
    await save(store, before, after);
    res.json({ removedEvents: after.removed.events, removedAliases: after.removed.aliases });
  }));

  return r;
}
