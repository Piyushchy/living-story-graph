import { Router } from 'express';
import { bad, route } from './http.js';
import { schemas } from './schemas.js';

// POST /api/batch  { put: { entities:[], events:[], aliases:[] }, del: { events:[ids], aliases:[ids] } }
// One request per "link" the reader makes, so a new entity, its event and its alias land together.
// Every document is validated before anything is written; writes are upserts, so a retry is safe.
const PUT = ['entities', 'events', 'aliases'];
const DEL = ['events', 'aliases'];
const list = (v, what) => {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw bad(`${what} must be a list`);
  return v;
};

export function batchRoute(store) {
  const r = Router();
  r.post('/', route(async (req, res) => {
    const { put = {}, del = {} } = req.body ?? {};
    const writes = PUT.flatMap((col) => list(put[col], `put.${col}`).map((doc) => {
      if (typeof doc !== 'object' || doc === null || typeof doc.id !== 'string' || !doc.id) throw bad(`put.${col}: every document needs an id`);
      const msg = schemas[col](doc);
      if (msg) throw bad(`put.${col}[${doc.id}]: ${msg}`);
      return [col, doc];
    }));
    const drops = DEL.flatMap((col) => list(del[col], `del.${col}`).map((id) => {
      if (typeof id !== 'string') throw bad(`del.${col}: ids are strings`);
      return [col, id];
    }));
    for (const [col, doc] of writes) await store.put(col, doc);
    for (const [col, id] of drops) if (await store.get(col, id)) await store.del(col, id);
    res.json({ put: writes.length, del: drops.length });
  }));
  return r;
}
