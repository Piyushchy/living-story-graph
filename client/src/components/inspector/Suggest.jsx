import { useMemo } from 'react';
import { guess } from '@core';

// Guess-then-confirm: from the selected words, offer ready-made links. One click makes one.
// Anything it cannot tell is left to the manual kinds below.
export default function Suggest({ quote, ctx, onCommit }) {
  const g = useMemo(() => guess({ quote, entities: ctx.entities, aliases: ctx.aliases, types: ctx.types }), [quote, ctx.entities, ctx.aliases, ctx.types]);
  const nameOf = (r) => r.name ?? ctx.entities.find((e) => e.id === r.id)?.name;
  const pick = (r) => (r.id ? { id: r.id } : { new: { name: r.name, type: g.fresh.find((f) => f.name === r.name)?.type ?? 'character' } });
  const place = g.place && (g.place.id ? { id: g.place.id } : { new: { name: g.place.name, type: 'location' } });
  const where = g.place ? ` in ${nameOf(g.place)}` : '';

  const options = [];
  if (g.relation) options.push([`${nameOf(g.relation.from)} → ${nameOf(g.relation.to)}, ${g.relation.tone}`, 'relation', { kind: 'relation', relation: { from: pick(g.relation.from), to: pick(g.relation.to), tone: g.relation.tone, label: '' } }]);
  if (g.status) options.push([`${nameOf(g.status.who)} is ${g.status.state}`, 'status', { kind: 'status', status: { entity: pick(g.status.who), state: g.status.state } }]);
  if (g.order.length) options.push([`Event with ${g.order.map(nameOf).join(', ')}${where}`, 'event', { kind: 'event', text: '', picks: g.order.map(pick), ...(place && { place }) }]);
  for (const f of g.fresh) options.push([`${f.name} is a new ${ctx.types[f.type]?.name?.toLowerCase() ?? f.type}`, 'entity', { kind: 'entity', picks: [{ new: { name: f.name, type: f.type } }], ...(place && { place }) }]);
  if (g.place?.name && !g.order.length) options.push([`${g.place.name} is a new place`, 'entity', { kind: 'entity', picks: [{ new: { name: g.place.name, type: 'location' } }] }]);
  if (!options.length) return null;

  return (
    <div className="suggest" role="group" aria-label="Suggestions">
      <p className="lab">Looks like</p>
      {options.map(([text, kind, draft]) => (
        <button key={`${kind}:${text}`} type="button" className="sug big" onClick={() => onCommit({ ...draft, picks: (draft.picks ?? []).map((p) => ({ how: 'appeared', ...p })) })}>＋ {text}</button>
      ))}
    </div>
  );
}
