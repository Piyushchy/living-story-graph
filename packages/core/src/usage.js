import { prepare } from './prepare.js';
import { refsOf } from './kinds/registry.js';
import { fieldsOf } from './types.js';
import { cmp } from './cursor.js';

// Ids of the authored events that touch an entity (directly, or through something they emit).
// Used to refuse deleting an entity that the story still depends on.
export function eventsUsing(events, id) {
  const hosts = prepare(events)
    .filter((e) => !e.auto && refsOf(e).includes(id))
    .map((e) => e.from ?? e.id);
  return [...new Set(hosts)];
}

// What the story says about an entity, fact by fact: [{ id, field, value, at, now }] in story order.
// `now` marks, per field, the fact that holds at `cursor` (the latest one at or before it).
// `events` must come out of prepare().
export function factsOf(events, id, cursor) {
  const facts = events.filter((e) => e.kind === 'fact' && e.entity === id);
  const latest = new Map();
  for (const f of facts) if (cmp(f.at, cursor) <= 0) latest.set(f.field.toLowerCase(), f.id);
  return facts.map((f) => ({ id: f.id, field: f.field, value: f.value, at: f.at, now: latest.get(f.field.toLowerCase()) === f.id }));
}

// Names to suggest when adding a fact to an entity of `type`: what its type lists, plus every
// field already used for entities of that type. So the schema is learned from the story.
export function factNames(events, entities, types, type) {
  const same = new Set(entities.filter((e) => e.type === type).map((e) => e.id));
  const used = events.filter((e) => e.kind === 'fact' && same.has(e.entity)).map((e) => e.field);
  const seen = new Map([...fieldsOf(types, type).map((f) => f.label), ...used].map((n) => [n.toLowerCase(), n]));
  return [...seen.values()];
}
