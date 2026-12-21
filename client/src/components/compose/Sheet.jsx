import { useState } from 'react';
import EntityPicker from './EntityPicker.jsx';

export default function Sheet({ rows, ctx, sel, onCommit }) {
  const [skip, setSkip] = useState([]);
  const [show, setShow] = useState(false);
  const facts = rows.filter((_, i) => !skip.includes(i));
  const name = facts.find((f) => /^name$/i.test(f.field))?.value;
  const first = name?.split(/\s+/)[0];
  const initial = ctx.entities.some((e) => e.name === first) ? first : name;
  const save = (pick) => onCommit({
    ...sel, kind: 'entity', picks: [pick], facts, displayAs: show && name,
    text: name || facts.map((f) => f.field).join(', '),
  });
  return (
    <div className="sheet">
      <b>What do we learn here?</b>
      {rows.map(({ field, value }, i) => (
        <label key={i}><input type="checkbox" checked={!skip.includes(i)}
          onChange={(e) => setSkip(e.target.checked ? skip.filter((j) => j !== i) : [...skip, i])} />
          <span><b>{field}</b> {value}</span>
        </label>
      ))}
      {name && <label><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show “{name}” on the graph from here on</label>}
      {facts.length > 0 && <>
        <b>Save {facts.length} {facts.length === 1 ? 'fact' : 'facts'} about…</b>
        <EntityPicker key={name} initial={initial ?? ''} ctx={ctx} onPick={save} placeholder="Find or create someone…" />
      </>}
    </div>
  );
}
