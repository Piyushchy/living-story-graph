import { useState } from 'react';
import { tagged } from '@core';

// Pick an entity by typing: existing ones that match the name (or an alias), or create a new one.
// Same names are fine (two "Kitchen"s): every candidate is listed with its hint, the user chooses.
// ctx = { entities, aliases, types, names }.  onPick({ id }) | onPick({ new: { name, type } })
export const typeChoices = (types) => Object.keys(types).filter((t) => t !== 'general');

export default function EntityPicker({ ctx, onPick, type, makeAs, initial = '', placeholder = 'Type a name…', allowNew = true }) {
  const [text, setText] = useState(initial);
  const [newType, setNewType] = useState(type ?? makeAs ?? 'character');
  const q = text.trim().toLowerCase();
  const hits = q
    ? ctx.entities
        .filter((e) => (!type || e.type === type) && (e.name.toLowerCase().includes(q) || ctx.aliases.some((a) => a.entity === e.id && a.text.toLowerCase().includes(q))))
        .sort((a, b) => Number(b.name.toLowerCase() === q) - Number(a.name.toLowerCase() === q))
        .slice(0, 6)
    : [];
  const create = () => q && onPick({ new: { name: text.trim(), type: type ?? newType } });
  const enter = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (hits.length > 1 || hits.some((h) => ctx.aliases.some((a) => a.entity === h.id && a.text.toLowerCase() === q))) return;
    if (hits[0]?.name.toLowerCase() === q) onPick({ id: hits[0].id }); else create();
  };

  return (
    <div className="picker">
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={enter} placeholder={placeholder} aria-label={placeholder} />
      {q && (
        <ul className="opts">
          {hits.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => onPick({ id: e.id })}>
                {tagged(ctx.names.get(e.id)) || e.name} <span className="tag">{ctx.types[e.type]?.name ?? e.type}</span>
              </button>
            </li>
          ))}
          {allowNew && <li className="make">
            <button type="button" onClick={create}>Create “{text.trim()}”{type ? ` as ${ctx.types[type]?.name ?? type}` : ' as'}</button>
            {!type && (
              <select value={newType} onChange={(e) => setNewType(e.target.value)} aria-label="Type of the new entity">
                {typeChoices(ctx.types).map((t) => <option key={t} value={t}>{ctx.types[t].name}</option>)}
              </select>
            )}
          </li>}
        </ul>
      )}
    </div>
  );
}
