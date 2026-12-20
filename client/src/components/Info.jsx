import { useState } from 'react';
import { fieldsOf } from '@core';
import EntityPicker from './compose/EntityPicker.jsx';
import EntityEditor from './EntityEditor.jsx';

// Details of the selected node: fields come from its type (and what it extends).
export default function Info({ entity, types, name, hint, status, place, ctx, aliases, cursor, edit, onPick }) {
  const [editing, setEditing] = useState(false);
  if (!entity) {
    return (
      <div>
        <p className="muted">Click a node to see its details, or find any entity (disposable ones too):</p>
        <EntityPicker ctx={ctx} allowNew={false} onPick={(p) => p.id && onPick(p.id)} placeholder="Find an entity…" />
      </div>
    );
  }
  const fields = fieldsOf(types, entity.type);
  return (
    <div>
      <div className="infobar">
        <EntityPicker key={entity.id} ctx={ctx} allowNew={false} onPick={(p) => p.id && onPick(p.id)} placeholder="Find another…" />
        <button type="button" className={editing ? 'on' : ''} onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit'}</button>
      </div>
      {editing && <EntityEditor key={entity.id} entity={entity} types={types} aliases={aliases} cursor={cursor} edit={{ ...edit, remove: (id) => { const why = edit.remove(id); if (!why) { setEditing(false); onPick(null); } return why; } }} />}
      {!editing && <>
      <h3 style={{ margin: '0 0 2px' }}>{name}</h3>
      <div className="muted">{types[entity.type]?.name ?? entity.type}{entity.name !== name ? ` · also "${entity.name}"` : ''}{hint ? ` · ${hint}` : ''}</div>
      <div className="list" style={{ marginTop: 10 }}>
        {place && <div className="line"><span>Last known place</span><span className="muted">{place}</span></div>}
        {fields.map((f) => (
          <div key={f.key} className="line"><span>{f.label}</span><span className="muted">{entity.attrs?.[f.key] ?? '—'}</span></div>
        ))}
        {Object.entries(status ?? {}).map(([k, v]) => (
          <div key={k} className="line"><span>{k}</span><span className="muted">{v}</span></div>
        ))}
      </div>
      </>}
    </div>
  );
}
