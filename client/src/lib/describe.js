// One readable line per derived event kind. `n(id)` resolves a display name.
const set = (o) => Object.entries(o).map(([k, v]) => `${k} = ${v}`).join(', ');

const LINES = {
  seen: (e, n) => `${n(e.entity)} ${e.how} for the first time`,
  relation: (e, n) => `${n(e.from)} —${e.label ?? 'relates to'}→ ${n(e.to)}${e.tone ? ` (${e.tone})` : ''}`,
  parent: (e, n) => `${n(e.child)} is inside ${n(e.parent)}${e.inferred ? ' (inferred)' : ''}`,
  located: (e, n) => (e.place ? `${n(e.entity)} is at ${n(e.place)}` : `${n(e.entity)}: place unknown`),
  clone: (e, n) => `${n(e.child)} is a clone of ${n(e.of)}`,
  status: (e, n) => `${n(e.entity)}: ${set(e.set)}`,
  fact: (e, n) => `${n(e.entity)}: ${e.field} = ${e.value}`,
  vis: (e, n) => `${n(e.entity)} visibility: ${e.vis}`,
};

export const describe = (e, n) => (LINES[e.kind] ? LINES[e.kind](e, n) : e.kind);
