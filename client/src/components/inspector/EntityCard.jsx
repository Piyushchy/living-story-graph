import { factsOf, label, tagged } from '@core';
import EntityEditor from '../EntityEditor.jsx';
import StyleEditor from '../StyleEditor.jsx';
import Value from './Value.jsx';

// One entity: what the story says about it so far (facts, each with the chapter it was said in),
// the lines it is in, and, tucked under "Edit details", its name, type, names and visibility.
// Facts are not typed in here: they belong to a line, so they are added on the line's card.
export default function EntityCard({ entity, ctx, s, cursor, onClose }) {
  const node = s.graph.nodes.find((n) => n.id === entity.id);
  const place = s.state.locatedAt[entity.id];
  const vis = s.vis.find((r) => r.id === entity.id);
  const where = place && (tagged(ctx.names.get(place)) || place);
  const facts = factsOf(s.events, entity.id, cursor);
  const known = facts.filter((f) => f.now);
  const appears = s.story.events.filter((e) => (e.entities ?? []).includes(entity.id)).sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
  const said = (f) => <button type="button" className="linkbtn" onClick={() => s.go(f.at)} title="Go to the line">· ch {f.at[0]}</button>;

  return (
    <section className="card" aria-label="Entity">
      <header className="cardhead">
        <b>{node?.name ?? tagged(ctx.names.get(entity.id)) ?? entity.name}</b>
        <span className="tag">{ctx.types[entity.type]?.name ?? entity.type}</span>
        {node?.status?.state && <span className="tag" title="Status now">{node.status.state}</span>}
        <button type="button" className="x" onClick={onClose} aria-label="Close">✕</button>
      </header>
      {where && <p className="muted">Now at {where}</p>}

      <div className="know" aria-label="What we know">
        <span className="lab">What we know</span>
        {known.map((f) => <div key={f.id} className="fact"><b>{f.field.toLowerCase()}</b> <Value value={f.value} /> {said(f)}</div>)}
        {!known.length && <p className="muted">Nothing yet. Click a line that says something about it, then ＋ Fact.</p>}
        {facts.length > known.length && (
          <details>
            <summary>History</summary>
            {facts.filter((f) => !f.now).map((f) => <div key={f.id} className="fact muted"><b>{f.field.toLowerCase()}</b> <Value value={f.value} /> {said(f)}</div>)}
          </details>
        )}
      </div>

      {appears.length > 0 && (
        <details>
          <summary>In {appears.length} line{appears.length > 1 ? 's' : ''}</summary>
          {appears.map((e) => <button key={e.id} type="button" className="linkbtn block" onClick={() => s.go(e.at)}>{label(e.at)} {e.how?.[entity.id] ?? 'appeared'} · {e.text}</button>)}
        </details>
      )}

      <details>
        <summary>Edit details</summary>
        {!entity.flags?.includes('disposable') && vis && (
          <label className="tick">Show on graph from {label(cursor)}:{' '}
            <select value={vis.vis} onChange={(e) => s.pin(entity.id, e.target.value)} aria-label="Show on graph">
              <option value="auto">only when the story touches it</option>
              <option value="pin">always</option>
            </select>
          </label>
        )}
        <EntityEditor key={entity.id} entity={entity} types={ctx.types} aliases={ctx.aliases} cursor={cursor}
          edit={{ entity: s.editEntity, alias: s.putAlias, newAlias: s.newAlias, removeAlias: s.removeAlias, remove: (id) => { const why = s.deleteEntity(id); if (!why) onClose(); return why; } }} />
      </details>
      <details className="cssfile">
        <summary>Look of {ctx.types[entity.type]?.name ?? entity.type} (advanced)</summary>
        <StyleEditor key={entity.type} only={entity.type} types={ctx.types} setVar={s.setVar} newType={s.newType} removeType={s.removeType} />
      </details>
    </section>
  );
}
