// A cursor / event position is [chapter, n]. [0, 0] is "before the story".
export const START = [0, 0];
export const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];
export const label = (c) => `${c[0]}.${c[1]}`;

// Primary events are the ones the user authored (not forked, auto, or manager edits).
export const isPrimary = (e) => !e.from && !e.auto && !e.meta;

// "1.8" -> [1, 8]; anything else -> null. The inverse of label().
export function parsePos(text) {
  const m = /^\s*(\d+)\s*[.:]\s*(\d+)\s*$/.exec(String(text));
  return m && +m[1] >= 1 && +m[2] >= 1 ? [+m[1], +m[2]] : null;
}
