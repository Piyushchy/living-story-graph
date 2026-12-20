import { useState } from 'react';
import { cmp, isPrimary, label } from '@core';
import { describe } from '../lib/describe.js';
import Sure from './Sure.jsx';

// Every event is a row. Auto and derived events (first seen, relations, parents...)
// are listed under the row they came from.
export default function Timeline({ events, cursor, mode, go, nameAt, onDelete, onEdit }) {
  const [editing, setEditing] = useState(null); // id of the event whose text is being edited
  const rows = events.filter(isPrimary);
  const kids = (at) => events.filter((e) => (e.auto || e.from) && cmp(e.at, at) === 0);

  return (
    <div>
      {rows.map((e) => {
        const here = cmp(e.at, cursor) === 0;
        const active = mode === 'event' ? here : e.at[0] === cursor[0] && cmp(e.at, cursor) <= 0;
        const cls = ['ev', active && 'active', here && 'current', cmp(e.at, cursor) > 0 && 'future'].filter(Boolean).join(' ');
        const n = (id) => nameAt(id, e.at);
        return (
          <div key={e.id} className={cls} onClick={() => go(e.at)}>
            <span className="n">{label(e.at)}</span>
            {editing === e.id
              ? <input className="wide" autoFocus value={e.text ?? ''} aria-label="Event text" onClick={(ev) => ev.stopPropagation()} onChange={(ev) => onEdit(e.id, { text: ev.target.value })} onBlur={() => setEditing(null)} onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === 'Escape') && ev.currentTarget.blur()} />
              : e.text}
            {here && onEdit && editing !== e.id && <button type="button" className="x" aria-label={`Edit event ${label(e.at)}`} onClick={(ev) => { ev.stopPropagation(); setEditing(e.id); }}>✎</button>}
            {here && onDelete && <Sure className="x" ask="Delete event?" onYes={() => onDelete(e.id)} aria-label={`Delete event ${label(e.at)}`}>✕</Sure>}
            <div className="chips">{(e.entities ?? []).map((id) => <span key={id} className="chip">{n(id)}</span>)}</div>
            {active && (
              <ul>{kids(e.at).map((k) => <li key={k.id} className={k.auto ? 'auto' : ''}>{describe(k, n)}</li>)}</ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
