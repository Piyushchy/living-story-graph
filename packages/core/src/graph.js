import { visible, collapse } from './collapse.js';
import { labels } from './labels.js';

const TREES = [['contains', 'parentOf'], ['clone', 'cloneOf']];
export const effectiveVis = (state, types, e) => state.vis[e.id] ?? types[e.type]?.vis ?? 'auto';
const isDisposable = (e) => e.flags?.includes('disposable');

// state + entities + focus -> what to draw. Pure data, no styling.
// A disposable entity is a small presence: it is on the graph while the current events touch it
// (a king's "subjects", "the center of a star") and gone as soon as they do not. It is never
// pinned or opened by hand, and it leaves nothing behind.
// `touched`: ids the current events point at, emits included (see focusTouched); defaults to their own entities.
export function buildGraph({ state, entities, types, aliases, cursor, focus, focused, expanded, touched = new Set(focused.flatMap((e) => e.entities ?? [])) }) {
  const live = entities.filter((e) => (isDisposable(e) ? touched.has(e.id) : state.seen[e.id]));
  const scene = new Set(live.filter(isDisposable).map((e) => e.id));
  const inFocus = new Set([...focus, ...scene]);
  const ids = live.map((e) => e.id);
  const pinned = new Set(live.filter((e) => !isDisposable(e) && effectiveVis(state, types, e) === 'pin').map((e) => e.id));
  const shown = visible({ ids, pinned, focus: inFocus, expanded });
  const names = labels({ entities: live, aliases, state, cursor });

  const links = [];
  const under = {};
  for (const [edge, key] of TREES) {
    const c = collapse({ ids, parentOf: state[key], shown });
    links.push(...c.links.map((l) => ({ ...l, edge })));
    for (const [id, hidden] of Object.entries(c.under)) under[id] = [...(under[id] ?? []), ...hidden];
  }

  const nodes = live.filter((e) => shown.has(e.id)).map((e) => ({
    id: e.id,
    type: e.type,
    ...names.get(e.id), // name + hint
    seen: state.seen[e.id],
    status: { ...(types[e.type]?.state ? { state: types[e.type].state } : {}), ...state.status[e.id] },
    focused: inFocus.has(e.id),
    disposable: scene.has(e.id),
    pinned: pinned.has(e.id),
    loose: expanded.has(e.id) && !pinned.has(e.id) && !focus.has(e.id), // open only because the user opened it
  }));

  const relations = state.relations.filter((r) => shown.has(r.from) && shown.has(r.to));
  // a solid line from each shown entity to the place it is in
  const located = Object.entries(state.locatedAt)
    .filter(([id, place]) => shown.has(id) && shown.has(place))
    .map(([from, to]) => ({ from, to }));
  const isLocated = (a, b) => located.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
  // dashed "same event" ties: the first entity of each current event links to the rest
  const seenTie = new Set(); // chapter mode can repeat a pair across events: draw it once
  const ties = focused.flatMap((e) => {
    const [head, ...rest] = (e.entities ?? []).filter((id) => shown.has(id));
    return rest
      .filter((id) => !isLocated(head, id) && !seenTie.has(`${head}|${id}`) && seenTie.add(`${head}|${id}`))
      .map((id) => ({ from: head, to: id }));
  });
  return { nodes, relations, links, located, under, ties, labels: names };
}
