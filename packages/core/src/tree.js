// Ancestors of id, nearest first, following parentOf. Cycle-safe.
export function* ancestors(id, parentOf) {
  const seen = new Set([id]);
  for (let p = parentOf[id]; p && !seen.has(p); p = parentOf[p]) {
    seen.add(p);
    yield p;
  }
}
