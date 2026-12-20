import { prepare } from './prepare.js';
import { refsOf } from './kinds/registry.js';

// Ids of the authored events that touch an entity (directly, or through something they emit).
// Used to refuse deleting an entity that the story still depends on.
export function eventsUsing(events, id) {
  const hosts = prepare(events)
    .filter((e) => !e.auto && refsOf(e).includes(id))
    .map((e) => e.from ?? e.id);
  return [...new Set(hosts)];
}
