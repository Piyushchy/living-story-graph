import { NODE_DEFAULTS } from '../graph/styled.js';
import { readStyle } from './readStyle.js';

// Read the loaded stylesheet, including bundled rules and the author's edits.
// Export only differences for states so later base edits still flow through.
export function sheet(type,vars,scopes) {
  const root = readStyle('t-'+type,NODE_DEFAULTS);
  const base = {...root,...vars?.['']};
  const result = { '':base };
  for (const state of scopes) {
    if (!state) continue;
    const active = readStyle('t-'+type+' is-'+state,NODE_DEFAULTS);
    const delta = Object.entries(active).filter(([key,v]) => v !== root[key]);
    result[state] = {...Object.fromEntries(delta),...vars?.[state]};
  }
  return result;
}
