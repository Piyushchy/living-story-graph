import { Router } from 'express';
import { HttpError, bad, route } from './http.js';

// Generic CRUD for one collection.
//   GET /           list            GET /:id   one
//   POST /          create (id made if missing; 409 if it exists)
//   PUT /:id        create or replace (so retries are safe)
//   DELETE /:id     remove
// hooks: { makeId(doc, all), canDelete(id, store) -> error|null, afterDelete(id, store) }
export function resource(store, name, validate, hooks = {}) {
  const r = Router();
  const check = (doc) => {
    if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) throw bad('body must be an object');
    const msg = validate(doc);
    if (msg) throw bad(msg);
  };

  r.get('/', route(async (_q, res) => res.json(await store.all(name))));

  r.get('/:id', route(async (req, res) => {
    const doc = await store.get(name, req.params.id);
    if (!doc) throw new HttpError(404, 'not found');
    res.json(doc);
  }));

  r.post('/', route(async (req, res) => {
    const doc = { ...req.body };
    check(doc);
    doc.id ??= hooks.makeId ? hooks.makeId(doc, await store.all(name)) : crypto.randomUUID().slice(0, 8);
    if (await store.get(name, doc.id)) throw new HttpError(409, `${doc.id} already exists`);
    res.status(201).json(await store.put(name, doc));
  }));

  r.put('/:id', route(async (req, res) => {
    const doc = { ...req.body, id: req.params.id };
    check(doc);
    res.json(await store.put(name, doc));
  }));

  r.delete('/:id', route(async (req, res) => {
    const { id } = req.params;
    if (!(await store.get(name, id))) throw new HttpError(404, 'not found');
    const why = req.query.force ? null : await hooks.canDelete?.(id, store);
    if (why) throw new HttpError(409, why);
    await store.del(name, id);
    await hooks.afterDelete?.(id, store);
    res.status(204).end();
  }));

  return r;
}
