import './kinds/index.js';
import { refsOf } from './kinds/registry.js';
import { cmp } from './cursor.js';
import { pipe } from './pipe.js';

// stage 1 (fork): an event may carry `emits`; each becomes a derived event at the same position.
export function fork(events) {
  return events.flatMap(({ emits = [], ...host }) => [
    host,
    ...emits.map((k, i) => ({ id: `${host.id}>${i}`, at: host.at, from: host.id, ...k })),
  ]);
}

// order at one position: auto first, then the host event, then forked kids,
// then manager edits (so a user's visibility change beats the story's own at the same spot)
const rank = (e) => (e.auto ? 0 : e.meta ? 3 : e.from ? 2 : 1);
export const sortEvents = (events) => [...events].sort((a, b) => cmp(a.at, b.at) || rank(a) - rank(b));

// stage 3 (firstSeen): the first time an entity is touched, add an auto 'seen' event.
// `how` on an event picks 'appeared' (default) or 'mentioned' per entity.
export function firstSeen(events) {
  const known = new Set();
  return events.flatMap((e) => {
    const fresh = refsOf(e).filter((id) => !known.has(id));
    fresh.forEach((id) => known.add(id));
    const autos = fresh.map((id) => ({ id: `${e.id}#${id}`, at: e.at, auto: true, kind: 'seen', entity: id, how: e.how?.[id] ?? 'appeared' }));
    return [...autos, e];
  });
}

export const prepare = pipe(fork, sortEvents, firstSeen);
