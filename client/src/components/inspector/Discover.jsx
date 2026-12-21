import { useState } from 'react';
import { label, tagged, withEmit } from '@core';
import AddSays from './AddSays.jsx';

// Undated notes belong to the author. Only a confirmed event changes playback.
export default function Discover({ entity, ctx, s }) {
  const [choice, choose] = useState('');
  const [name, rename] = useState('');
  const events = s.story.events.filter((e) => e.kind === 'custom')
    .sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
  const selected = events.find((e) => label(e.at) === label(s.cursor));
  const ev = events.find((e) => e.id === (choice || selected?.id));
  const notes = entity.notesToPlace ?? [];
  const save = (next) => s.editEntity(entity.id, { ...entity, notesToPlace: next });
  const nm = (id) => tagged(ctx.names.get(id)) || id;
  const put = (doc) => { s.putEvent(doc); s.go(doc.at); };
  return (
    <div className="sheet">
      <label>Learned at
        <select aria-label="Learned at" value={choice || selected?.id || '-'} onChange={(e) => choose(e.target.value)}>
          <option value="-">Chapter unknown</option>
          {events.map((e) => <option key={e.id} value={e.id}>{label(e.at)} · {e.text?.slice(0, 60)}</option>)}
        </select>
      </label>
      {ev ? <>
        <AddSays key={ev.id} subject={entity.id} ev={ev} ctx={ctx} s={s} put={put} nm={nm} />
        <form className="line" onSubmit={(e) => {
          e.preventDefault();
          s.newAlias(entity.id, name.trim(), ev.at);
          s.go(ev.at);
          rename('');
        }}>
          <input aria-label="Display name" placeholder="New display name" value={name} onChange={(e) => rename(e.target.value)} />
          <button disabled={!name.trim()}>Show from {label(ev.at)}</button>
        </form>
      </> : <>
        <p className="muted">Save a note now. Choose an event above later to put it on the timeline.</p>
        <form className="line" onSubmit={(e) => {
          e.preventDefault();
          const [field, value] = Array.from(new FormData(e.currentTarget).values(), (v) => v.trim());
          if (field && value) { save([...notes, { field, value }]); e.currentTarget.reset(); }
        }}>
          <input required name="field" placeholder="Detail, e.g. age" />
          <input required name="value" placeholder="Value" />
          <button>Save note</button>
        </form>
      </>}
      {notes.map((note, i) => <div key={i}>
        <b>Undated · {note.field}</b> {note.value}{' '}
        {ev && <button onClick={() => {
          s.placeNote(entity, i, withEmit(ev, { ...note, kind: 'fact', entity: entity.id }));
          s.go(ev.at);
        }}>Add at {label(ev.at)}</button>}
        <button onClick={() => save(notes.filter((_, j) => j !== i))}>Discard</button>
      </div>)}
    </div>
  );
}
