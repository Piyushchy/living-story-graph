// Rows arrive in chronology order. Keep offsets rather than arrays of event groups.
export function pages(rows) {
  const bounds = new Map(), totals = new Map(), positions = new Map();
  const offsets = [], chapters = new Map(), people = new Map(), types = new Set(), fields = new Set();
  let prev;
  for (let i=0;i<rows.length;i++) {
    const r = rows[i];
    const chapter = r.event.at[0];
    if (!bounds.has(chapter)) bounds.set(chapter,[i,i]);
    bounds.get(chapter)[1] = i+1;
    if (r.event !== prev) {
      prev = r.event;
      totals.set(prev.at[0], (totals.get(prev.at[0]) ?? 0)+1);
      positions.set(prev.at.join("."),offsets.length);
      offsets.push(i);
      if (!chapters.has(prev.at[0])) chapters.set(prev.at[0],prev);
    }
    people.set(r.id,r);
    for (const type of r.roles) types.add(type);
    for (const change of r.changes) fields.add(change.field);
  }
  return {
    count:offsets.length, totals, positions, chapterList:[...chapters.keys()], chapters, people, types, fields,
    inChapter: (n) => bounds.has(n) ? rows.slice(...bounds.get(n)) : [],
    page: (start,size) => offsets.slice(start,start+size).map((at,i) => rows.slice(at,offsets[start+i+1] ?? rows.length)),
  };
}
