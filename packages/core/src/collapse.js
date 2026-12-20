import { ancestors } from './tree.js';

// Collapse is generic: it only knows ids and a parentOf map, so the same two
// functions fold location chains, clones, or anything else shaped like a tree.

// Which candidates are on screen: pinned, in focus, or opened by the user.
export const visible = ({ ids, pinned, focus = new Set(), expanded = new Set() }) =>
  new Set(ids.filter((id) => pinned.has(id) || focus.has(id) || expanded.has(id)));

// Close again: drop `id` from the expanded set, and everything that was opened beneath it
// (in any of the trees given), so no orphans are left hanging open.
export function foldAway(expanded, id, parentMaps) {
  const next = new Set(expanded);
  next.delete(id);
  for (const e of expanded) if (parentMaps.some((m) => [...ancestors(e, m)].includes(id))) next.delete(e);
  return next;
}

// For a set of shown ids, work out
//   links: child -> nearest shown ancestor, plus the hidden ids in between (the ⋯ symbol)
//          parent is null when hidden ancestors exist but none is shown (dangling ⋯)
//   under: shown id -> hidden descendants folded below it (the +n badge)
// Ancestors that are not candidates (disposable ones) are skipped, not counted.
export function collapse({ ids, parentOf, shown }) {
  const cand = new Set(ids);
  const nearest = (id) => {
    const gap = [];
    for (const a of ancestors(id, parentOf)) {
      if (!cand.has(a)) continue;
      if (shown.has(a)) return { parent: a, gap };
      gap.push(a);
    }
    return { parent: null, gap };
  };
  const links = [];
  const below = [];
  for (const id of cand) {
    const { parent, gap } = nearest(id);
    if (shown.has(id)) {
      if (parent || gap.length) links.push({ child: id, parent, hidden: gap });
    } else if (parent) below.push([parent, id]);
  }
  // ids already counted in a link's ⋯ are not counted again as +n
  const inGap = new Set(links.flatMap((l) => l.hidden));
  const under = {};
  for (const [parent, id] of below) if (!inGap.has(id)) (under[parent] ??= []).push(id);
  return { links, under };
}
