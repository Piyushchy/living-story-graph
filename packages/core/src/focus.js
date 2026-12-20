import { cmp, isPrimary } from './cursor.js';
import { ancestors } from './tree.js';
import { refsOf } from './kinds/registry.js';

// Authored events that are "current":
//   event mode   -> the event(s) at the cursor
//   chapter mode -> the cursor's chapter, up to the cursor
export function focusEvents(events, cursor, mode) {
  return events.filter(
    (e) => isPrimary(e) && (mode === 'event' ? cmp(e.at, cursor) === 0 : e.at[0] === cursor[0] && cmp(e.at, cursor) <= 0),
  );
}

// Ids to highlight: the entities of the current events, and the place each one is in,
// so a character is never shown floating without its location.
// An event with `expand: true` also pulls in the parent chains ("Lex in his kitchen").
export function focusIds(focused, { parentOf = {}, locatedAt = {} }) {
  const ids = new Set();
  for (const e of focused) {
    for (const id of e.entities ?? []) {
      for (const x of [id, locatedAt[id]].filter(Boolean)) {
        ids.add(x);
        if (e.expand) for (const a of ancestors(x, parentOf)) ids.add(a);
      }
    }
  }
  return ids;
}

// Every id the focused events point at: their own entities and whatever their emits mention
// (an event that puts a room inside a star touches the star too). `events` is the prepared list.
export function focusTouched(events, focused) {
  const hosts = new Set(focused.map((e) => e.id));
  return new Set(events.filter((e) => !e.auto && hosts.has(e.from ?? e.id)).flatMap(refsOf));
}
