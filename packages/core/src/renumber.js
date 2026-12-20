// Chapters are numbered 1..N. Events point at them as at[0]; aliases as from[0] / to[0].
// These pure functions keep everything in step when a chapter moves or goes away.
// They take and return plain lists, so the caller decides how to store the result.

const shift = (pos, m) => (pos ? [m(pos[0]), pos[1]] : pos);
// Only arrays are positions: a relation event's `from`/`to` are entity ids (strings), an alias's are [chapter, n].
const remap = (m) => (d) => ({
  ...d,
  ...(d.at && { at: shift(d.at, m) }),
  ...(Array.isArray(d.from) && { from: shift(d.from, m) }),
  ...(Array.isArray(d.to) && { to: shift(d.to, m) }),
});

// Move chapter `from` so it sits at position `to` (1-based).
export function moveChapter({ chapters, events, aliases = [] }, from, to) {
  const order = chapters.map((c) => c.no).sort((a, b) => a - b);
  if (!order.includes(from) || !Number.isInteger(to) || to < 1 || to > order.length) throw new RangeError('no such position');
  const arranged = order.filter((n) => n !== from);
  arranged.splice(to - 1, 0, from);
  const newNo = new Map(arranged.map((old, i) => [old, i + 1]));
  const m = (n) => newNo.get(n) ?? n;
  return {
    chapters: chapters.map((c) => ({ ...c, no: m(c.no) })),
    events: events.map(remap(m)),
    aliases: aliases.map(remap(m)),
    removed: { events: [], aliases: [] },
  };
}

// Delete chapter `no`: its events go with it, later chapters move down by one.
// An alias that started there goes too; one that only ended there becomes open-ended.
export function removeChapter({ chapters, events, aliases = [] }, no) {
  if (!chapters.some((c) => c.no === no)) throw new RangeError('no such chapter');
  const m = (n) => (n > no ? n - 1 : n);
  const gone = (d) => (d.at ? d.at[0] === no : d.from?.[0] === no);
  const open = (a) => (a.to?.[0] === no ? (({ to, ...rest }) => rest)(a) : a);
  return {
    chapters: chapters.filter((c) => c.no !== no).map((c) => ({ ...c, no: m(c.no) })),
    events: events.filter((e) => !gone(e)).map(remap(m)),
    aliases: aliases.filter((a) => !gone(a)).map(open).map(remap(m)),
    removed: { events: events.filter(gone).map((e) => e.id), aliases: aliases.filter(gone).map((a) => a.id) },
  };
}
