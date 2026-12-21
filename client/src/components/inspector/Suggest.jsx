import { shortcut } from '../compose/templates.js';
import { useMemo } from 'react';
import { guess } from '@core';

// Guess-then-confirm: from the selected words, offer ready-made links. One click makes one.
// Anything it cannot tell is left to the manual kinds below.
export default function Suggest({ quote, before, ctx, onCommit }) {
  const g = useMemo(() => guess({ quote: /^in .+, in /i.test(quote) ? quote + '.' : quote, before, entities: ctx.entities, aliases: ctx.aliases, types: ctx.types }), [quote, before, ctx.entities, ctx.aliases, ctx.types]);
  const nameOf = (r) => r.name ?? ctx.entities.find((e) => e.id === r.id)?.name;
  const pick = (r) => (r.id ? { id: r.id } : { new: { name: r.name, type: g.fresh.find((f) => f.name === r.name)?.type ?? 'character' } });
  const single = !g.chain && g.place; // with a whole setting, the setting option says where
  const place = single && (g.place.id ? { id: g.place.id } : { new: { name: g.place.name, type: 'location' } });
  const where = single ? ` in ${nameOf(g.place)}` : '';

  // a setting ("in a small room, in the center of a star, ..."): one scene, made link by link
  const setting = g.chain && (() => {
    const places = g.chain.map((c) => (c.id ? { id: c.id, how: 'appeared' } : { new: { name: c.name, type: 'location', disposable: c.disposable }, how: 'appeared' }));
    const who = g.order.map((r) => ({ ...pick(r), how: 'appeared' }));
    const inner = who.length ? who : [places[0]];
    const joins = [...(who.length ? who.map((w) => [w, places[0]]) : []), ...places.slice(1).map((p, i) => [places[i], p])];
    const names = g.chain.map(nameOf).join(' › ');
    return [`${who.length ? `${g.order.map(nameOf).join(', ')} in ` : ''}${names}${g.chain.some((c) => c.disposable) ? ' (this scene only)' : ''}`, 'setting',
      { kind: 'event', text: '', picks: inner, pipes: joins.map(([from, to]) => ({ from, pipe: 'in', to })) }];
  })();

  const options = [];
  if (g.field && g.about) options.push([`${nameOf(g.about)}: ${g.field.field.toLowerCase()} = ${g.field.value}`, 'fact', { kind: 'entity', picks: [pick(g.about)], fact: g.field }]);
  if (setting) options.push(setting);
  if (g.relation) options.push([`${nameOf(g.relation.from)} → ${nameOf(g.relation.to)}, ${g.relation.tone}`, 'relation', { kind: 'relation', relation: { from: pick(g.relation.from), to: pick(g.relation.to), tone: g.relation.tone, label: '' } }]);
  if (g.status) options.push([`${nameOf(g.status.who)} is ${g.status.state}`, 'status', { kind: 'status', status: { entity: pick(g.status.who), state: g.status.state } }]);
  if (g.order.length && !g.chain) options.push([`Event with ${g.order.map(nameOf).join(', ')}${where}`, 'event', { kind: 'event', text: '', picks: g.order.map(pick), ...(place && { place }) }]);
  for (const f of g.fresh) options.push([`${f.name} is a new ${ctx.types[f.type]?.name?.toLowerCase() ?? f.type}`, 'entity', { kind: 'entity', picks: [{ new: { name: f.name, type: f.type } }], ...(place && { place }) }]);
  if (single?.name && !g.order.length) options.push([`${g.place.name} is a new place`, 'entity', { kind: 'entity', picks: [{ new: { name: single.name, type: 'location' } }] }]);
  const template = shortcut(quote, ctx.entities);
  if (template) options.splice(0, options.length, template);
  if (!options.length) return null;

  return (
    <div className="suggest" role="group" aria-label="Suggestions">
      <p className="lab">Looks like</p>
      {options.map(([text, kind, draft]) => (
        <button key={`${kind}:${text}`} type="button" className="sug big" onClick={() => onCommit({ ...draft, picks: (draft.picks ?? []).map((p) => (p.how ? p : { how: 'appeared', ...p })) })}>＋ {text}</button>
      ))}
    </div>
  );
}
