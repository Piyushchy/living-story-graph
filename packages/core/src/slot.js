import { cmp, isPrimary } from './cursor.js';

// Events in a chapter run in the order their quotes appear in the text.
// slotFor: the number a new event gets, i.e. just before the first existing event whose
// quote starts later than `start`, or at the end if there is none.
export function slotFor(events, text, chapter, start) {
  const mine = events.filter((e) => isPrimary(e) && e.at[0] === chapter).sort((a, b) => cmp(a.at, b.at));
  const later = mine.find((e) => e.quote && text.indexOf(e.quote) > start);
  if (later) return later.at[1];
  return mine.reduce((m, e) => Math.max(m, e.at[1]), 0) + 1;
}

const bump = (p, chapter, n) => (p[0] === chapter && p[1] >= n ? [chapter, p[1] + 1] : p);

// Make room for a new event: move every position in `chapter` at or after n down by one.
// Covers events (at) and aliases (from/to). Returns all docs plus only the ones that changed.
// Relation events keep their entity ids: only arrays are positions.
export function shiftFrom(docs, chapter, n) {
  const changed = [];
  const out = docs.map((d) => {
    const next = { ...d };
    for (const k of ['at', 'from', 'to']) if (Array.isArray(d[k])) next[k] = bump(d[k], chapter, n);
    if (JSON.stringify(next) === JSON.stringify(d)) return d;
    changed.push(next);
    return next;
  });
  return { docs: out, changed };
}
