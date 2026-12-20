import { useState } from 'react';
import { mentionedIn, tagged } from '@core';
import EntityPicker from './EntityPicker.jsx';
import PickChip from './PickChip.jsx';
import PickField from './PickField.jsx';
import { choose, clean } from './picks.js';

// The selection is an event: what happened, who/what it involves, and where.
// Names found in the text are offered as one-click suggestions.
export default function EventForm({ sel, ctx, seen, submit }) {
  const [text, setText] = useState('');
  const [picks, setPicks] = useState([]);
  const [place, setPlace] = useState(null);
  const [expand, setExpand] = useState(false);
  const [adder, setAdder] = useState(0); // remounts the picker after each choice
  const taken = new Set(picks.map((p) => p.id));
  const found = mentionedIn({ text: `${sel.quote} ${text}`, entities: ctx.entities, aliases: ctx.aliases }).filter((id) => !taken.has(id));
  const add = (p) => { setPicks([...picks, choose(p)]); setAdder(adder + 1); };
  const go = () => submit({ kind: 'event', text, picks: picks.map((p) => clean(p, seen)), place: clean(place, seen), expand });

  return (
    <div className="cform">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="What happens (default: the selected line)" aria-label="Event text" />
      <div className="field">
        <span className="lab">Involves</span>
        <div className="chipsrow">
          {picks.map((p, i) => (
            <PickChip key={i} pick={p} ctx={ctx} seen={seen} withHow withDisposable onChange={(n) => setPicks(picks.map((x, j) => (j === i ? n : x)))} onRemove={() => setPicks(picks.filter((_, j) => j !== i))} />
          ))}
        </div>
        {found.length > 0 && (
          <div className="found" aria-label="Found in the text">
            <span className="muted">found in the text:</span>
            {found.map((id) => <button type="button" key={id} className="sug" onClick={() => add({ id })}>+ {tagged(ctx.names.get(id)) || id}</button>)}
          </div>
        )}
        <EntityPicker key={adder} ctx={ctx} onPick={add} placeholder="Add a person, place, thing…" />
      </div>
      <PickField label="At" value={place} onChange={setPlace} ctx={ctx} seen={seen} type="location" placeholder="where it happens (optional)…" />
      {place && <label className="tick"><input type="checkbox" checked={expand} onChange={(e) => setExpand(e.target.checked)} /> show the whole place chain on the graph</label>}
      <button type="button" className="go" disabled={!picks.length} onClick={go}>Link event</button>
    </div>
  );
}
