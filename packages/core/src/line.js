import { refsOf } from './kinds/registry.js';

// Editing one linked line (a host event) after the fact. All pure: each takes the event and
// returns the next one; nothing is mutated. `emits` are the things the line says (a place, a
// relation, a status change...); `entities` are who/what is in it.

const drop = (obj, key) => { const { [key]: _gone, ...rest } = obj; return rest; };
// an object without keys that are empty / unset
const tidy = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => !(Array.isArray(v) ? v.length === 0 : v && typeof v === 'object' && !Object.keys(v).length)));

export const withEntity = (e, id, how) => (e.entities?.includes(id)
  ? e
  : { ...e, entities: [...(e.entities ?? []), id], ...(how && { how: { ...e.how, [id]: how } }) });

// Taking someone out also takes out everything the line said about them.
export const withoutEntity = (e, id) => tidy({
  ...e,
  entities: (e.entities ?? []).filter((x) => x !== id),
  how: drop(e.how ?? {}, id),
  emits: (e.emits ?? []).filter((x) => !refsOf(x).includes(id)),
});

// Adding something the line says brings the entities it mentions into the line.
export const withEmit = (e, emit) => refsOf(emit).reduce((acc, id) => withEntity(acc, id), { ...e, emits: [...(e.emits ?? []), emit] });
export const withoutEmit = (e, i) => tidy({ ...e, emits: (e.emits ?? []).filter((_, j) => j !== i) });
export const setEmit = (e, i, patch) => ({ ...e, emits: e.emits.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
