// A stage sees one participant in one event, including changes specific to them.
const lower = (s) => String(s ?? '').trim().toLowerCase();
const contains = (s, v) => lower(s).includes(v);
const tests = {
  id: (r,v) => lower(r.id) === v,
  type: (r,v) => (r.roles ?? [r.type]).some((t) => lower(t) === v),
  identity: (r,v) => v === 'temporary' ? r.temporary : r.identity === v,
  name: (r,v) => r.names.some((n) => contains(n,v)),
  appeared: (r) => (r.chapterHow ?? r.how) === 'appeared',
  mentioned: (r) => (r.chapterHow ?? r.how) === 'mentioned',
  first: (r) => r.first,
  field: (r,v) => r.changes.some((c) => contains(c.field,v)),
  value: (r,v) => r.changes.some((c) => contains(c.value,v)),
  text: (r,v) => contains(r.event.quote,v) || contains(r.event.text,v),
  range: (r,v) => {
    const m = /^(\d+)\s*(?:[-–]|\.\.|to)?\s*(\d*)$/.exec(v);
    return m && r.event.at[0] >= +m[1] && r.event.at[0] <= +(m[2] || m[1]);
  },
};

export function pipe(rows, query) {
  const stages = query.split('|').map(lower).filter(Boolean);
  const matches = stages.reduce((input, part) => {
    const i = part.indexOf(':');
    const k = i < 0 ? part : part.slice(0,i).trim();
    const v = i < 0 ? '' : part.slice(i+1).trim();
    if (k === 'field' || k === 'value') return input.flatMap((r) => {
      const changes = r.changes.filter((c) => contains(c[k],v));
      return changes.length ? [{ ...r,changes }] : [];
    });
    if (Object.hasOwn(tests,k)) return input.filter((r) => tests[k](r,v));
    if (i >= 0) return input.filter((r) => tests.type(r,k) && (!v || r.names.some((n) => lower(n) === v)));
    return input.filter((r) => ['name','field','value','text'].some((test) => tests[test](r,k)));
  }, rows);
  if (!stages.some((part) => part === 'appeared' || part === 'mentioned')) return matches;
  // Apply the other filters first. The relevant passage can be later in the chapter.
  const last = new Map();
  return matches.filter(({id,event}) => {
    if (last.get(id) === event.at[0]) return false;
    last.set(id,event.at[0]);
    return true;
  });
}
