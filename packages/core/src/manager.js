import { effectiveVis } from './graph.js';

// Change an entity's visibility from `at` onwards by appending a vis event.
// A second call at the same position replaces the first.
export const setVis = (events, at, entity, vis) => {
  const id = `vis:${entity}@${at.join('.')}`;
  return [...events.filter((e) => e.id !== id), { id, at, kind: 'vis', meta: true, entity, vis }];
};

// Everything the manager panel lists: seen entities with their current visibility.
export const listVis = (state, entities, types) =>
  entities
    .filter((e) => state.seen[e.id])
    .map((e) => ({ id: e.id, name: e.name, type: e.type, vis: effectiveVis(state, types, e), disposable: !!e.flags?.includes('disposable') }));
