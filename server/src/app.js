import express from 'express';
import { newId, eventsUsing, typeUsers } from '../../packages/core/src/index.js';
import { resource } from './resource.js';
import { chapterRoutes } from './chapters.js';
import { batchRoute } from './batch.js';
import { schemas } from './schemas.js';
import { route, notFound, errors } from './http.js';

// What the client loads in one request: the same shape as its fixtures.
async function story(store) {
  const [types, entities, aliases, events, chapters] = await Promise.all(
    ['types', 'entities', 'aliases', 'events', 'chapters'].map((c) => store.all(c)),
  );
  chapters.sort((a, b) => a.no - b.no);
  return {
    types: Object.fromEntries(types.map(({ id, ...t }) => [id, t])),
    entities,
    aliases,
    events,
    chapters: Object.fromEntries(chapters.map((c) => [c.no, c.text])),
    chapterTitles: Object.fromEntries(chapters.map((c) => [c.no, c.title])),
    chapterList: chapters, // full documents: the Chapters tab needs ids
  };
}

// Entities are never deleted out from under the story: refuse (409) while events use them,
// unless ?force=1. Their aliases always go with them.
const entityHooks = () => ({
  makeId: (doc, all) => newId(all, doc.name),
  canDelete: async (id, store) => {
    const used = eventsUsing(await store.all('events'), id);
    return used.length ? `used by ${used.length} event(s): ${used.slice(0, 5).join(', ')}` : null;
  },
  afterDelete: async (id, store) => {
    for (const a of await store.all('aliases')) if (a.entity === id) await store.del('aliases', a.id);
  },
});

export function createApp(store, { staticDir = '' } = {}) {
  const app = express();
  app.use(express.json({ limit: '10mb' })); // a chapter of a novel is big, but not that big

  app.get('/api/health', (_q, res) => res.json({ ok: true }));
  app.get('/api/story', route(async (_q, res) => res.json(await story(store))));

  app.use('/api/entities', resource(store, 'entities', schemas.entities, entityHooks()));
  app.use('/api/types', resource(store, 'types', schemas.types, {
    makeId: (doc, all) => newId(all, doc.name),
    // like entities: a type stays while something uses it (?force=1 overrides)
    canDelete: async (id, store) => {
      const users = typeUsers(Object.fromEntries((await store.all('types')).map((t) => [t.id, t])), await store.all('entities'), id);
      return users.length ? `used by ${users.length}: ${users.slice(0, 5).join(', ')}` : null;
    },
  }));
  app.use('/api/aliases', resource(store, 'aliases', schemas.aliases));
  app.use('/api/events', resource(store, 'events', schemas.events));
  app.use('/api/chapters', chapterRoutes(store));
  app.use('/api/batch', batchRoute(store));

  app.use('/api', notFound);
  if (staticDir) app.use(express.static(staticDir));
  app.use(errors);
  return app;
}
