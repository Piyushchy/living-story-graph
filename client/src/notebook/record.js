import { entityId } from '../lib/entityId.js';
import { addLink, matches, newId } from '@core';

export const key = (s) => s.trim().toLowerCase();
export const option = (e) => e.name + ' · ' + e.id;

// Resolve once per batch. A new endpoint can immediately feed another change.
export function record(story, source, rows) {
  const entities = [...story.entities];
  const created = [];
  const resolve = (input, type = 'entry') => {
    const name = input.trim();
    if (!name) throw Error('Enter a name.');
    const exact = entities.find((e) => option(e) === name);
    if (exact) return exact.id;
    const ids = matches({ entities, aliases: story.aliases, text: name });
    if (ids.length > 1) throw Error('Several entries match “' + name + '”. Choose one from the list.');
    if (ids.length) return ids[0];
    const entity = { id: entityId(), name, type };
    created.push(entity);
    entities.push(entity);
    return entity.id;
  };
  const members = new Set();
  const aliases = [];
  const changes = rows.map(({ who, field, value, link, type, targetType, kind, tone }) => {
    const entity = resolve(who,type);
    members.add(entity);
    const target = link && resolve(value,targetType);
    if (target) members.add(target);
    if (kind === 'seen') return { kind, entity, how: 'appeared' };
    if (!field.trim() || !value.trim()) throw Error('Give the detail a name and value.');
    if (kind === 'alias') {
      aliases.push({ id: newId([...story.aliases, ...aliases], 'a'), entity, text: value.trim() });
      return null;
    }
    if (kind === 'parent') {
      if (entity === target) throw Error('A place or branch cannot contain itself.');
      return { kind, child: entity, parent: target };
    }
    if (kind === 'located') return { kind, entity, place: target };
    if (kind === 'relation') return { kind, from: entity, to: target, tone, label: field.trim() };
    if (kind === 'status') return { kind, entity, set: { state: value.trim() } };
    return { kind: 'fact', entity, field: field.trim(),
      value: target ? entities.find((e) => e.id === target).name : value.trim(),
      ...(target && { target }) };
  });
  const base = { ...story, entities };
  const result = source.id ? { story: base, event: source, put: { events: [source] } }
    : addLink({ story: base, chapterText: source.text, draft: {
      chapter: source.chapter, start: source.start, quote: source.quote,
      kind: 'event', picks: [...members].map((id) => ({ id })),
      text: source.quote || rows[0].who + ' · ' + rows[0].field,
    } });
  const host = result.event;
  const named = aliases.map((a) => ({ ...a, from: host.at }));
  const event = { ...host, entities: [...new Set([...(host.entities ?? []), ...members])],
    emits: [...(host.emits ?? []), ...changes.filter(Boolean)] };
  const replace = (part) => ({ ...part, aliases: [...(part.aliases ?? []), ...named], events: part.events.map((e) => e.id === host.id ? event : e) });
  return { story: replace(result.story), event, put: { ...replace(result.put), entities: created } };
}
