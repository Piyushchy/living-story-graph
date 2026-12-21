import { useState } from 'react';
import { label, setDisposable } from '@core';
import PosInput from './PosInput.jsx';
import Sure from './Sure.jsx';

// Edit one entity: its name and type, whether it is disposable, and its aliases (which name shows
// from where to where). What is known about it (age, eyes…) is not edited here: those are facts,
// said by lines of the story.
export default function EntityEditor({ entity, types, aliases, cursor, edit }) {
  const [alias, setAlias] = useState('');
  const [problem, setProblem] = useState('');
  const mine = aliases.filter((a) => a.entity === entity.id);
  const put = (next) => edit.entity(entity.id, next);

  return (
    <div className="editor">
      <div className="field"><span className="lab">Name</span>
        <input value={entity.name} onChange={(e) => e.target.value.trim() && put({ ...entity, name: e.target.value })} aria-label="Name" />
      </div>
      <div className="field"><span className="lab">Type</span>
        <select value={entity.type} onChange={(e) => put({ ...entity, type: e.target.value })} aria-label="Type">
          {Object.keys(types).filter((t) => t !== 'general').map((t) => <option key={t} value={t}>{types[t].name}</option>)}
        </select>
      </div>
      <label className="tick"><input type="checkbox" checked={!!entity.flags?.includes('disposable')} onChange={(e) => put(setDisposable(entity, e.target.checked))} /> disposable (on the graph only while the story is at it)</label>

      <span className="lab">Names (aliases)</span>
      <p className="muted">The name shown from one event to another. Positions are like 1.8; leave “to” empty for “from then on”.</p>
      {mine.map((a) => (
        <div key={a.id} className="line">
          <input value={a.text} onChange={(e) => e.target.value.trim() && edit.alias({ ...a, text: e.target.value })} aria-label="Alias" />
          <PosInput value={a.from} onCommit={(from) => edit.alias({ ...a, from })} aria-label={`Alias ${a.text} from`} />
          <PosInput value={a.to} allowEmpty onCommit={(to) => { const { to: _x, ...rest } = a; edit.alias(to ? { ...rest, to } : rest); }} aria-label={`Alias ${a.text} to`} placeholder="to" />
          <button type="button" className="x" onClick={() => edit.removeAlias(a.id)} aria-label={`Remove alias ${a.text}`}>✕</button>
        </div>
      ))}
      <form className="line" onSubmit={(e) => { e.preventDefault(); if (alias.trim()) { edit.newAlias(entity.id, alias.trim(), cursor); setAlias(''); } }}>
        <input value={alias} onChange={(e) => setAlias(e.target.value)} placeholder={`Another name, from ${label(cursor)}…`} aria-label="New alias" />
        <button type="submit" disabled={!alias.trim()}>Add</button>
      </form>

      <Sure ask="Delete this entity?" aria-label="Delete entity" className="wipe" onYes={() => setProblem(edit.remove(entity.id) ?? '')}>Delete entity</Sure>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}
