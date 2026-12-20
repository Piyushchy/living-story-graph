// An event kind is { name, refs(e) -> ids it touches, apply(state, e) }.
// Plugins add kinds with register(); fold() and firstSeen() look them up here.
const kinds = new Map();
export const register = (k) => kinds.set(k.name, k);
export const kind = (name) => kinds.get(name);
export const refsOf = (e) => (e.entities ?? kind(e.kind)?.refs?.(e) ?? []).filter(Boolean);
