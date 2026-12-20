// A pick is { id } or { new: { name, type, disposable? } }, plus `how` ('appeared' | 'mentioned').
export const choose = (p) => ({ ...p, how: 'appeared' }); // default for a first sighting
// `how` only means something for an entity not seen before this line
export const clean = (p, seen) => {
  if (!p) return p;
  const { how, ...rest } = p;
  return p.new || !seen[p.id] ? p : rest;
};
