import { newId } from './identity.js';
import { slotFor, shiftFrom } from './slot.js';

// A pick is an entity chosen for a link: { id } for an existing one, or
// { new: { name, type, disposable? } } to create it, plus an optional `how`
// ('appeared' | 'mentioned') for when it is first seen here.
//
// draft = { kind: 'entity'|'event'|'relation'|'status', chapter, start, quote, text?,
//           picks, place?, parent?, expand?, alias?, relation?: {from,to,tone,label}, status?: {entity,state} }

// Turn picks into ids, creating the new entities (ids never collide, even for equal names).
function resolve(picks, entities) {
  const created = [];
  const ids = new Map();
  for (const p of picks) {
    if (ids.has(p)) continue;
    if (p.id) { ids.set(p, p.id); continue; }
    const e = { id: newId([...entities, ...created], p.new.name), type: p.new.type, name: p.new.name.trim(), ...(p.new.disposable && { flags: ['disposable'] }) };
    created.push(e);
    ids.set(p, e.id);
  }
  return { created, id: (p) => ids.get(p) };
}

// The derived events a draft produces (the fork): a relation, a status, containment, a place.
function emitsFor(d, id, typeOf) {
  const out = [];
  if (d.kind === 'relation') out.push({ kind: 'relation', from: id(d.relation.from), to: id(d.relation.to), tone: d.relation.tone, ...(d.relation.label && { label: d.relation.label }) });
  if (d.kind === 'status') out.push({ kind: 'status', entity: id(d.status.entity), set: { state: d.status.state } });
  if (d.parent) out.push({ kind: 'parent', child: id(d.picks[0]), parent: id(d.parent) });
  if (d.place) for (const p of d.picks) if (typeOf(p) !== 'location') out.push({ kind: 'located', entity: id(p), place: id(d.place) });
  return out;
}

// story + draft -> the next story, and `put`: exactly the documents to write to the server.
export function addLink({ story, chapterText, draft }) {
  const { entities, events, aliases } = story;
  const picks = draft.kind === 'relation' ? [draft.relation.from, draft.relation.to] : draft.kind === 'status' ? [draft.status.entity] : draft.picks;
  const d = { ...draft, picks };
  if (!picks.length) throw new RangeError('pick at least one entity');

  const { created, id } = resolve([...picks, d.place, d.parent].filter(Boolean), entities);
  const typeOf = (p) => p.new?.type ?? entities.find((e) => e.id === p.id)?.type;

  const n = slotFor(events, chapterText, d.chapter, d.start);
  const at = [d.chapter, n];
  const ev = shiftFrom(events, d.chapter, n);
  const al = shiftFrom(aliases, d.chapter, n);

  const how = Object.fromEntries(picks.filter((p) => p.how).map((p) => [id(p), p.how]));
  const emits = emitsFor(d, id, typeOf);
  const host = {
    id: newId(events, 'ev'),
    at,
    kind: 'custom',
    text: d.text?.trim() || d.quote.trim(),
    quote: d.quote,
    entities: picks.map(id),
    ...(Object.keys(how).length && { how }),
    ...(d.expand && { expand: true }),
    ...(emits.length && { emits }),
  };
  const alias = d.alias && picks[0].id ? [{ id: newId(aliases, 'a'), entity: picks[0].id, text: d.quote.trim(), from: at }] : [];

  return {
    story: { ...story, entities: [...entities, ...created], events: [...ev.docs, host], aliases: [...al.docs, ...alias] },
    put: { entities: created, events: [...ev.changed, host], aliases: [...al.changed, ...alias] },
    event: host,
  };
}
