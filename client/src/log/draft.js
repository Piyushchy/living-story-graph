import { durations } from './duration.js';
import { entityId } from '../lib/entityId.js';
import { reconcile } from './presence.js';
import { addLink, cmp } from '@core';
import { rid } from '../lib/rid.js';

export const owner = (c) => c.entity ?? c.child ?? c.from;
export const uid = () => rid('change-');

export function draftOf(story, source) {
  const event = source.id ? source : {};
  const changes = [...(event.contexts ?? []), ...(event.emits ?? []).map((c,i) => c.uid ? c : {...c,uid:event.id+'>'+i})].filter((c) => c.kind !== 'seen').map((c) => ({ ...c, ...(c.leaf && !c.context && { field: c.leaf }), uid: c.uid ?? uid() }));
  const aliases = story.aliases.filter((a) => event.at && !cmp(a.from,event.at) && event.entities?.includes(a.entity));
  const ids = [...(event.entities ?? [])];
  for (const id of ids) {
    const entry = story.entities.find((e) => e.id === id);
    const state = story.types[entry?.type]?.state;
    const earlier = story.events.some((e) => cmp(e.at,event.at) < 0 && e.entities?.includes(id));
    if (!event.defaultsReviewed && state && !earlier && !changes.some((c) => c.kind === 'status' && c.entity === id && c.set.state))
      changes.unshift({ uid: uid(), kind: 'status', entity: id, set: { state } });
  }
  return { ids, until:event.until, quests:event.quests ?? [], changes, aliases, removed: [], created: [], how: {}, title: event.text ?? source.quote };
}

export function saveDraft(story, source, d) {
  const entities = [...story.entities,...d.created];
  const ids = new Set(d.ids);
  for (const c of d.changes) for (const id of [c.target,c.parent,c.place,c.of,c.to]) if (id) ids.add(id);
  if (!ids.size) throw Error('Add someone or something to this event.');
  for (const q of d.quests ?? []) {
    if (!q.title.trim() || !q.status.trim() || !ids.has(q.issuer) || !q.people.length || q.people.some(id => !ids.has(id)))
      throw Error('Each quest needs a name, status, issuer and at least one recipient in this event.');
  }
  const base = { ...story, entities };
  const r = source.id ? { story: base, event: source, put: { events: [source], aliases: [] } }
    : addLink({ story: base, chapterText: source.text, draft: {
      ...source, kind: 'event', picks: [...ids].map((id) => ({ id })), text: d.title || 'Chapter note',
    } });
  const changes = d.changes.filter((c) => !c.context).map((c) => {
    if (c.kind !== 'fact') return c;
    const path = [c.field.trim()];
    let parent = c.parentUid;
    while (parent) {
      const p = d.changes.find((item) => item.uid === parent);
      if (!p || path.length > d.changes.length) throw Error('Check the parent detail.');
      path.unshift(p.field.trim());
      parent = p.parentUid;
    }
    if (!c.field.trim()) throw Error('Give each attribute a name.');
    return { ...c, ownerId:c.parentUid ?? c.entity, field: path.join(' › '), leaf: c.field.trim(),
      value: c.target ? entities.find((e) => e.id === c.target).name : c.value };
  });
  const event = { ...r.event, until:d.until, quests:d.quests, defaultsReviewed: true, contexts:d.changes.filter((c) => c.context).map(({uid,entity,field,value}) => ({uid,entity,field,value,kind:'fact',context:true})), text: d.title.trim() || 'Chapter note', entities: [...ids], how: {}, emits: changes };
  const aliases = d.aliases.map((a) => ({ ...a, from: event.at }));
  const replace = (part) => ({ ...part, events: part.events.map((e) => e.id === event.id ? event : e),
    aliases: [...part.aliases.filter((a) => !d.removed.includes(a.id) && !aliases.some((x) => x.id === a.id)), ...aliases] });
  const next=replace(r.story);
  if (event.until && !durations(next.events,story.chapterList).find(span => span.event.id===event.id)?.valid)
    throw Error('Choose an ending chapter or event at or after the start.');
  const affected = new Set([...ids,...(source.entities ?? [])]);
  const result = reconcile(story,next,event.at[0],affected,d.how);
  const put = replace(r.put);
  put.events = [...new Map([...put.events.map((e) => [e.id,e]),...result.changed]).values()];
  return { story: result.story, put: { ...put, entities: d.created }, event:result.changed.get(event.id) ?? event, del: { aliases: d.removed } };
}

export function createEntry(story, d, name, type) {
  const id = entityId();
  const state = story.types[type]?.state;
  const changes = state ? [...d.changes,{ uid: uid(), entity: id, kind: 'status', set: { state } }] : d.changes;
  return { ...d, changes, created: [...d.created,{ id, name, type }], ids: [...d.ids,id] };
}

export function cut(changes, id) {
  const dropped = new Set([id]);
  return changes.filter((c) => {
    if (dropped.has(c.parentUid)) dropped.add(c.uid);
    return !dropped.has(c.uid);
  });
}
