import PresenceHistory from './PresenceHistory.jsx';
import { factsOf, tagged } from '@core';

import EntityEditor from '../EntityEditor.jsx';
import StyleEditor from '../StyleEditor.jsx';
import Value from './Value.jsx';

// One entity: what the story says about it so far (facts, each with the chapter it was said in),
// the lines it is in, and, tucked under "Edit details", its name, type, names and visibility.

export default function EntityCard({ entity, ctx, s, cursor, onClose }) {
  const node = s.graph.nodes.find((n) => n.id === entity.id);
  const place = s.state.locatedAt[entity.id];
  const vis = s.vis.find((r) => r.id === entity.id);
  const where = place && (tagged(ctx.names.get(place)) || place);
  const facts = factsOf(s.events.filter((e) => e.at[0] < cursor[0] || (e.at[0] === cursor[0] && e.at[1] <= cursor[1])), entity.id, cursor);
  const known = facts.filter((f) => f.now);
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
        {!known.length && <p className="muted">No facts yet at this point in the story.</p>}
        {facts.length > known.length && (
          <details>
            <summary>History</summary>
            {facts.filter((f) => !f.now).map((f) => <div key={f.id} className="fact muted"><b>{f.field.toLowerCase()}</b> <Value value={f.value} /> {said(f)}</div>)}
          </details>
        )}
      </div>

      <PresenceHistory key={entity.id} events={s.story.events} id={entity.id} go={s.go} />

      <details>
        <summary>Edit details · names, visibility and type</summary>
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
      <details open className="cssfile">
        <summary>Style all {ctx.types[entity.type]?.name ?? entity.type} nodes · {entity.type}.css</summary>
        <StyleEditor key={entity.type} only={entity.type} types={ctx.types} setVar={s.setVar} newType={s.newType} removeType={s.removeType} />
      </details>
    </section>
  );
}
