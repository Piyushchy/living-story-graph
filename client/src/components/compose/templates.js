// Only suggest a shortcut when the identity is unambiguous.
export function shortcut(quote, entities) {
  const short = /^(\p{Lu}[\p{L}'-]+) for short[.,]?$/u.exec(quote)?.[1];
  if (short) {
    const matches = entities.filter((e) => e.name.startsWith(short + ' '));
    if (matches.length !== 1) return null;
    const { id, name } = matches[0];
    return [`Show ${name} as ${short} from here`, 'alias',
      { kind: 'entity', picks: [{ id }], facts: [], displayAs: short }];
  }

  // An outer-to-inner setting, sometimes interrupted by the time of day.
  if (!/^On /.test(quote)) return null;
  const parts = quote.replace(/,\s*$/, '').split(/,\s*/);
  const names = parts.map((p) => /^(?:On|in|at) (?:(?:at )?(?:midnight|noon|dawn|dusk) in )?(\p{Lu}[\p{L}'-]*(?: \p{Lu}[\p{L}'-]*)*)$/u.exec(p)?.[1]);
  if (names.length < 2 || names.includes(undefined) || new Set(names).size !== names.length) return null;
  const places = names.map((name) => {
    const found = entities.filter((e) => e.type === 'location' && e.name === name);
    if (found.length > 1) return null;
    return found.length ? { id: found[0].id, how: 'appeared' } : { new: { type: 'location', name }, how: 'appeared' };
  });
  if (places.includes(null)) return null;
  const pipes = places.slice(1).map((from, i) => ({ from, pipe: 'in', to: places[i] }));
  return [`Places · ${names.join(' › ')}`, 'setting', { kind: 'event', picks: [places.at(-1)], pipes }];
}
