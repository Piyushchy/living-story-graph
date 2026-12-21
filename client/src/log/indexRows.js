import { presenceOf } from './presence.js';
import { rolesAt } from './roles.js';
import { cmp, label } from '@core';

export function indexRows(story, facts) {
  const entries = new Map(story.entities.map((e) => [e.id, e]));
  const names = new Map(story.entities.map((e) => [e.id, [e.name]]));
  for (const a of story.aliases) names.get(a.entity)?.push(a.text);
  const byEvent = new Map();
  for (const f of facts) {
    const key = label(f.event.at) + '/' + f.id;
    if (!byEvent.has(key)) byEvent.set(key, []);
    byEvent.get(key).push(f);
  }
  const active = new Map();
  const seen = new Set();
  const rows = [];
  const chapter = new Map();
  for (const event of [...story.events].sort((a,b) => cmp(a.at,b.at))) {
    const ids = new Set(event.entities ?? []);
    for (const c of [event,...(event.emits ?? [])]) {
      for (const field of ['entity','child','parent','place','target','of','from','to'])
        if (typeof c[field] === 'string' && entries.has(c[field])) ids.add(c[field]);
    }
    for (const id of ids) {
      const e = entries.get(id);
      if (!e) continue;
      for (const c of event.emits ?? []) if (c.entity === id && c.set?.roles) active.set(id,c.set);
      const {roles,identity,temporary} = rolesAt(e,active.get(id));
      const previous = chapter.get(id);
      const how = previous?.no === event.at[0] ? null : presenceOf(event,id);
      if (how) chapter.set(id,{no:event.at[0],how});
      const stamp = id + '/' + how;
      const changes = [...(byEvent.get(label(event.at) + '/' + id) ?? [])];
      if (!event.defaultsReviewed && !seen.has(id) && story.types[e.type]?.state && !changes.some((c) => c.field === 'state'))
        changes.unshift({ field: 'state', value: story.types[e.type].state });
      rows.push({ id, name: e.name, names: names.get(id), type: roles[0], roles, identity, temporary, how, chapterHow:chapter.get(id).how, first: !!how && !seen.has(stamp), event, changes });
      seen.add(id);
      if (how) seen.add(stamp);
    }
  }
  return rows;
}
