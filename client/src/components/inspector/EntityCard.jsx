import { label, tagged } from '@core';
import EntityEditor from '../EntityEditor.jsx';
import StyleEditor from '../StyleEditor.jsx';

// Everything about one entity in one place: what it is now, how it is shown, and every field
// editable. The look of its type is tucked under "advanced".
export default function EntityCard({ entity, ctx, s, cursor, onClose }) {
  const node = s.graph.nodes.find((n) => n.id === entity.id);
  const place = s.state.locatedAt[entity.id];
  const vis = s.vis.find((r) => r.id === entity.id);
  const where = place && (tagged(ctx.names.get(place)) || place);
  const appears = s.story.events.filter((e) => (e.entities ?? []).includes(entity.id)).sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);

  return (
    <section className="card" aria-label="Entity">
      <header className="cardhead">
        <b>{node?.name ?? tagged(ctx.names.get(entity.id)) ?? entity.name}</b>
        <span className="tag">{ctx.types[entity.type]?.name ?? entity.type}</span>
        {node?.status?.state && <span className="tag" title="Status now">{node.status.state}</span>}
        <button type="button" className="x" onClick={onClose} aria-label="Close">✕</button>
      </header>
      {where && <p className="muted">Now at {where}</p>}

      {!entity.flags?.includes('disposable') && vis && (
        <label className="tick">Show on graph from {label(cursor)}:{' '}
          <select value={vis.vis} onChange={(e) => s.pin(entity.id, e.target.value)} aria-label="Show on graph">
            <option value="auto">only when the story touches it</option>
            <option value="pin">always</option>
          </select>
        </label>
      )}

      <EntityEditor key={entity.id} entity={entity} types={ctx.types} aliases={ctx.aliases} cursor={cursor}
        edit={{ entity: s.editEntity, alias: s.putAlias, newAlias: s.newAlias, removeAlias: s.removeAlias, field: s.addTypeField, remove: (id) => { const why = s.deleteEntity(id); if (!why) onClose(); return why; } }} />

      {appears.length > 0 && (
        <details>
          <summary>In {appears.length} line{appears.length > 1 ? 's' : ''}</summary>
          {appears.map((e) => <button key={e.id} type="button" className="linkbtn block" onClick={() => s.go(e.at)}>{label(e.at)} {e.text}</button>)}
        </details>
      )}
      <details className="cssfile">
        <summary>Look of {ctx.types[entity.type]?.name ?? entity.type} (advanced)</summary>
        <StyleEditor key={entity.type} only={entity.type} types={ctx.types} setVar={s.setVar} newType={s.newType} removeType={s.removeType} />
      </details>
    </section>
  );
}
