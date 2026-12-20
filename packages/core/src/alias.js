import { cmp } from './cursor.js';

// An alias is { entity, text, from, to? }: the name shown while from <= cursor <= to.
// The latest matching alias wins; with none, the entity's own name is used.
const covers = (a, c) => cmp(a.from, c) <= 0 && (!a.to || cmp(c, a.to) <= 0);

export function displayName(entity, aliases, cursor) {
  const hit = aliases.filter((a) => a.entity === entity.id && covers(a, cursor)).pop();
  return hit ? hit.text : entity.name;
}
