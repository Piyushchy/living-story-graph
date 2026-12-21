// Follow IDs even when two siblings share a label. Filtered children stand alone.
export default function Tree({ changes, event }) {
  const groups = new Map();
  const ids = new Set(changes.map((c) => c.uid).filter(Boolean));
  const context = (event.contexts ?? []).filter((c) => changes.some((row) => row.parentUid === c.uid));
  for (const c of context) ids.add(c.uid);
  for (const c of [...context,...changes]) {
    const parent = ids.has(c.parentUid) ? c.parentUid : null;
    if (!groups.has(parent)) groups.set(parent,[]);
    groups.get(parent).push(c);
  }
  const render = (parent) => groups.get(parent)?.map((c,i) => {
    const title = <>{parent && c.leaf ? c.leaf : c.field}{c.value !== '' && <> · <strong>{c.value}</strong></>}</>;
    return c.uid && groups.has(c.uid)
      ? <details key={c.uid} open><summary>{title}</summary><div>{render(c.uid)}</div></details>
      : <span key={i}>{title}</span>;
  });
  return <div className="factTree">{render(null)}</div>;
}
