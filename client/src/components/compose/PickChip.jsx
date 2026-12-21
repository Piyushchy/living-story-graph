import { tagged } from '@core';

// A chosen entity: its name, a remove button, and, for a new one, a "disposable" tick
// (a small presence: on the graph only while the story is at it).
export default function PickChip({ pick, ctx, onChange, onRemove, withDisposable = true }) {
  const e = pick.id ? ctx.entities.find((x) => x.id === pick.id) : null;
  const name = e ? tagged(ctx.names.get(e.id)) || e.name : pick.new.name;
  const type = ctx.types[e?.type ?? pick.new.type]?.name;
  return (
    <span className="pickchip">
      <b>{name}</b> <span className="tag">{pick.new ? `new ${type}` : type}</span>
      {pick.new && withDisposable && (
        <label className="tick"><input type="checkbox" checked={!!pick.new.disposable} onChange={(ev) => onChange({ new: { ...pick.new, disposable: ev.target.checked }, how: pick.how })} /> disposable</label>
      )}
      <button type="button" className="x" onClick={onRemove} aria-label={`Remove ${name}`}>✕</button>
    </span>
  );
}
