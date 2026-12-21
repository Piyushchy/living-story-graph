// Keep IDs as option values. Show context only when the name is ambiguous.
export function describeEntries(entries, events) {
  const parents = new Map(), names = new Map(), counts = new Map();
  for (const e of entries) {
    names.set(e.id,e.name);
    counts.set(e.name,(counts.get(e.name) ?? 0)+1);
  }
  for (const c of events) {
    if (c.kind === 'parent') parents.set(c.child,c.parent);
    if (c.kind === 'located') parents.set(c.entity,c.place);
  }
  const seen = new Map();
  return new Map(entries.map((e) => {
    const place = names.get(parents.get(e.id));
    const title = counts.get(e.name) > 1 && place ? e.name + ' · ' + place : e.name;
    const index = (seen.get(title) ?? 0)+1;
    seen.set(title,index);
    return [e.id,index === 1 ? title : title+' ('+index+')'];
  }));
}
