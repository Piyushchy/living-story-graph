import { cmp, isPrimary, START } from './cursor.js';

// Sorted unique positions of the events the user authored.
export function positions(events) {
  const seen = new Map();
  for (const e of events) if (isPrimary(e)) seen.set(e.at.join('.'), e.at);
  return [...seen.values()].sort(cmp);
}

// Event-wise: one event at a time.
export function stepEvent(pos, cur, dir) {
  if (dir > 0) return pos.find((p) => cmp(p, cur) > 0) ?? cur;
  return pos.filter((p) => cmp(p, cur) < 0).pop() ?? START;
}

const endOf = (pos, ch) => pos.filter((p) => p[0] === ch).pop();

// Chapter-wise: forward = end of the next chapter, back = end of the previous one.
// Switching modes never moves the cursor; only these steps do.
export function stepChapter(pos, cur, dir) {
  const chapters = [...new Set(pos.map((p) => p[0]))];
  if (dir > 0) {
    const next = chapters.find((c) => c > cur[0]);
    if (next != null) return endOf(pos, next);
    const own = endOf(pos, cur[0]);
    return own && cmp(own, cur) > 0 ? own : cur; // last chapter: finish it
  }
  const prev = chapters.filter((c) => c < cur[0]).pop();
  return prev == null ? START : endOf(pos, prev);
}
