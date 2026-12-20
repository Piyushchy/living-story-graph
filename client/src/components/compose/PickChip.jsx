import { tagged } from '@core';

// A chosen entity: its name, a remove button, and the choices that belong to it.
//   new entity   -> a "disposable" tick (a small presence: on the graph only while the story is at it)
//   not yet seen -> "appeared" / "mentioned" for its first-seen event
export default function PickChip({ pick, ctx, seen, onChange, onRemove, withHow = true, withDisposable = true }) {
  const e = pick.id ? ctx.entities.find((x) => x.id === pick.id) : null;
  const name = e ? tagged(ctx.names.get(e.id)) || e.name : pick.new.name;
  const type = ctx.types[e?.type ?? pick.new.type]?.name;
  const unseen = pick.new || !seen[pick.id];
  return (
    <span className="pickchip">
      <b>{name}</b> <span className="tag">{pick.new ? `new ${type}` : type}</span>
      {pick.new && withDisposable && (
        <label className="tick"><input type="checkbox" checked={!!pick.new.disposable} onChange={(ev) => onChange({ new: { ...pick.new, disposable: ev.target.checked } , how: pick.how })} /> disposable</label>
      )}
      {withHow && unseen && (
        <select value={pick.how ?? 'appeared'} onChange={(ev) => onChange({ ...pick, how: ev.target.value })} aria-label={`First seen: ${name}`}>
          <option value="appeared">appeared</option>
          <option value="mentioned">mentioned</option>
        </select>
      )}
      <button type="button" className="x" onClick={onRemove} aria-label={`Remove ${name}`}>✕</button>
    </span>
  );
}
