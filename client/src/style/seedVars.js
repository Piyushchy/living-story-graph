import { readStyle } from './readStyle.js';
import { NODE_DEFAULTS } from '../graph/styled.js';

// What a node of type `base` looks like right now (its CSS file plus anything set in the GUI).
export const lookOf = (base) => readStyle(base ? `t-${base}` : 'x-none', NODE_DEFAULTS);

// A new type "based on" another starts with that look, including the state colours
// (alive/dead...) that differ from the base look, so they do not have to be re-made.
export function seedVars(base, own) {
  const root = lookOf(base);
  const vars = { '': own };
  if (!base) return vars;
  for (const state of ['alive', 'dead', 'unconscious']) {
    const now = readStyle(`t-${base} is-${state}`, NODE_DEFAULTS);
    const diff = Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== root[k]));
    if (Object.keys(diff).length) vars[state] = diff;
  }
  return vars;
}
