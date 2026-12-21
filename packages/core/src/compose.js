import { newId } from './identity.js';
import { slotFor, shiftFrom } from './slot.js';
import { pipeEmit } from './connect.js';

// A pick is an entity chosen for a link: { id } for an existing one, or
// { new: { name, type, disposable? } } to create it, plus an optional `how`
// ('appeared' | 'mentioned') for when it is first seen here.
//
// draft = { kind: 'entity'|'event'|'relation'|'status', chapter, start, quote, text?,
//           picks, pipes?, place?, parent?, expand?, alias?, relation?: {from,to,tone,label}, status?: {entity,state},
//           fact?: {field,value} (said about the first pick) }
// `pipes` are joins between picks ({ from, pipe: 'in'|tone, to }, see connect.js); the same pick object
// is one entity wherever it appears. `place` and `parent` are shorthands for the common pipes.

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

// Every join a draft makes, as pipes.
function pipesOf(d, typeOf) {
  const relation = d.kind === 'relation' ? [{ from: d.relation.from, pipe: d.relation.tone, to: d.relation.to, label: d.relation.label }] : [];
  const parent = d.parent ? [{ from: d.picks[0], pipe: 'in', to: d.parent }] : [];
  const place = d.place ? d.picks.filter((p) => typeOf(p) !== 'location').map((p) => ({ from: p, pipe: 'in', to: d.place })) : [];
  return [...relation, ...parent, ...place, ...(d.pipes ?? [])];
}

// The derived events a draft produces (the fork): its pipes, and a status.
function emitsFor(d, pipes, id, typeOf) {
  const out = pipes.map((p) => pipeEmit({ ...p, from: id(p.from), to: id(p.to) }, () => typeOf(p.from)));
  if (d.kind === 'status') out.push({ kind: 'status', entity: id(d.status.entity), set: { state: d.status.state } });
  if (d.fact) out.push({ kind: 'fact', entity: id(d.picks[0]), field: d.fact.field, value: d.fact.value });
  return out;
}

// story + draft -> the next story, and `put`: exactly the documents to write to the server.
export function addLink({ story, chapterText, draft }) {
  const { entities, events, aliases } = story;
  const picks = draft.kind === 'relation' ? [draft.relation.from, draft.relation.to] : draft.kind === 'status' ? [draft.status.entity] : draft.picks;
  const d = { ...draft, picks };
  if (!picks.length) throw new RangeError('pick at least one entity');

  const typeOf = (p) => p.new?.type ?? entities.find((e) => e.id === p.id)?.type;
  const pipes = pipesOf(d, typeOf);
  const { created, id } = resolve([...picks, d.place, d.parent, ...pipes.flatMap((p) => [p.from, p.to])].filter(Boolean), entities);

  const n = slotFor(events, chapterText, d.chapter, d.start);
  const at = [d.chapter, n];
  const ev = shiftFrom(events, d.chapter, n);
  const al = shiftFrom(aliases, d.chapter, n);

  const how = Object.fromEntries(picks.filter((p) => p.how).map((p) => [id(p), p.how]));
  const emits = emitsFor(d, pipes, id, typeOf);
  const members = [...new Set([...picks, ...pipes.flatMap((p) => [p.from, p.to])].map(id))]; // who is in the line, joins included
  const host = {
    id: newId(events, 'ev'),
    at,
    kind: 'custom',
    text: d.text?.trim() || d.quote.trim(),
    quote: d.quote,
    entities: members,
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
