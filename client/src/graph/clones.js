// Resolve ancestry by identity, even when a clone is itself copied or renamed.
export function cloneGroups(parents) {
  const roots=new Map(), groups=new Map();
  for (const child of Object.keys(parents)) {
    const chain=new Set();
    let id=child;
    while (parents[id] && !roots.has(id) && !chain.has(id)) {
      chain.add(id);
      id=parents[id];
    }
    if (chain.has(id)) continue; // malformed cycle has no original
    const root=roots.get(id) ?? id;
    if (!groups.has(root)) groups.set(root,new Set([root]));
    for (const member of chain) {
      roots.set(member,root);
      groups.get(root).add(member);
    }
  }
  const result=new Map();
  for (const [root,ids] of groups) {
    const family={root,ids:[...ids]};
    for (const member of ids) result.set(member,family);
  }
  return result;
}
