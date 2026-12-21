import { cmp } from '@core';
import { key } from './record.js';

export function history(story) {
  const names = new Map(story.entities.map((e) => [e.id, e.name]));
  const rows = [];
  const aliasIndex = new Map(), hosts = new Map();
  for (const a of story.aliases) {
    if (!aliasIndex.has(a.entity)) aliasIndex.set(a.entity,[]);
    aliasIndex.get(a.entity).push(a.text);
  }
  const add = (event, id, field, value, target, node) => {
    if (!id || !field) return;
    const name = names.get(id) ?? id;
    const aliases = aliasIndex.get(id) ?? [];
    rows.push({ ...(node && { uid: node.uid, parentUid: node.parentUid, leaf: node.leaf }), event, id, name, field, value, target, names: key([name, id, ...aliases].join(' ')) });
  };
  for (const event of story.events) {
    for (const id of event.entities ?? []) hosts.set(event.at.join('.')+'/'+id,event);
    for (const q of event.quests ?? []) {
      for (const id of [q.issuer,...q.people]) add(event,id,'Quest',q.title+' · '+q.status);
    }
    for (const c of [event, ...(event.emits ?? [])]) {
      const link = (from, field, to) => add(event, from, field, names.get(to) ?? 'Unknown', to);
      if (c.kind === 'fact') add(event, c.entity, c.field, names.get(c.target) ?? c.value, c.target, c);
      if (c.kind === 'relation') add(event, c.from, c.label || 'Relationship', (names.get(c.to) ?? c.to) + ' · ' + c.tone, c.to);
      if (c.kind === 'parent') link(c.child, 'Part of', c.parent);
      if (c.kind === 'located') link(c.entity, 'Location', c.place);
      if (c.kind === 'clone') link(c.child, 'Clone of', c.of);
      if (c.kind === 'status') for (const [k,v] of Object.entries(c.set)) add(event, c.entity, k, String(v));
    }
  }
  for (const a of story.aliases) {
    const host = hosts.get(a.from.join('.')+'/'+a.entity);
    add(host ?? { at: a.from }, a.entity, 'Name', a.text);
  }
  return rows.sort((a, b) => cmp(a.event.at, b.event.at));
}

export function search(rows, query) {
  const parts = query.split('|').map(key);
  return rows.filter(({ names, field, value, event }) => {
    const all = [names, key(field), key(String(value)), key(event.quote ?? '')];
    return parts.length === 1 ? all.join(' ').includes(parts[0])
      : parts.every((word, i) => !word || all[i]?.includes(word));
  });
}

// Project only the last value of each named link at the current position.
export function project(graph, rows, cursor) {
  const live = new Map();
  for (const r of rows) {
    if (cmp(r.event.at, cursor) > 0) break;
    if (r.event.emits?.some((c) => c.kind === 'fact' && c.entity === r.id && c.field === r.field))
      live.set(JSON.stringify([r.id, key(r.field)]), r);
  }
  const visible = new Set(graph.nodes.map((n) => n.id));
  const edges = [...live.values()].filter((r) => visible.has(r.id) && visible.has(r.target) && r.id !== r.target);
  return { ...graph, ties: [], relations: [...graph.relations, ...edges.map((r) => ({
    from: r.id, to: r.target, tone: 'neutral', label: r.field,
  }))] };
}
