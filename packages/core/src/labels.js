import { ancestors } from './tree.js';
import { displayName } from './alias.js';

// Names are not unique; ids are. When several entities show the same name, give each a
// short hint made from where it is: "Kitchen" (Lex's house) vs "Kitchen" (Mira's house).
// With no place to go on, fall back to #1, #2 in story order.

// Names of the places around an entity, nearest first: its parents, or, for a
// character/item, the place it is in and that place's parents.
function context(id, state, nameOf) {
  const place = state.locatedAt[id];
  const up = state.parentOf[id] ? [...ancestors(id, state.parentOf)] : place ? [place, ...ancestors(place, state.parentOf)] : [];
  return up.map(nameOf).filter(Boolean);
}

// The shortest nearest-first prefix of my context that no one else in the group shares.
function hintFor(chains, i) {
  for (let d = 0; d < chains[i].length; d++) {
    if (chains.every((c, j) => j === i || c[d] !== chains[i][d])) return chains[i].slice(0, d + 1).reverse().join(' › ');
  }
  return `#${i + 1}`;
}

// entities -> Map id -> { name, hint }. hint is '' when the name is unique.
export function labels({ entities, aliases, state, cursor }) {
  const byId = Object.fromEntries(entities.map((e) => [e.id, e]));
  const nameOf = (id) => (byId[id] ? displayName(byId[id], aliases, cursor) : null);
  const groups = new Map();
  for (const e of entities) {
    const key = nameOf(e.id).trim().toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const out = new Map();
  for (const members of groups.values()) {
    const chains = members.map((e) => context(e.id, state, nameOf));
    members.forEach((e, i) => out.set(e.id, { name: nameOf(e.id), hint: members.length > 1 ? hintFor(chains, i) : '' }));
  }
  return out;
}

export const tagged = (l) => (l?.hint ? `${l.name} (${l.hint})` : l?.name ?? '');
