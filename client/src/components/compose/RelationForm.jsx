import { useState } from 'react';
import PickField from './PickField.jsx';
import { clean } from './picks.js';

const TONES = ['friendly', 'neutral', 'hostile'];

// The selection shows two entities relating: a line on the graph, coloured by tone.
// A later relation between the same two replaces the earlier one (hostile -> friendly).
export default function RelationForm({ sel, ctx, seen, submit }) {
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [tone, setTone] = useState('neutral');
  const [label, setLabel] = useState('');
  const go = () => submit({ kind: 'relation', relation: { from: clean(from, seen), to: clean(to, seen), tone, label: label.trim() } });
  return (
    <div className="cform">
      <PickField label="From" value={from} onChange={setFrom} ctx={ctx} seen={seen} placeholder="who…" withHow withDisposable />
      <PickField label="To" value={to} onChange={setTo} ctx={ctx} seen={seen} placeholder="…towards whom" withHow withDisposable />
      <div className="seg" role="group" aria-label="Tone">
        {TONES.map((t) => <button type="button" key={t} className={t === tone ? 'on' : ''} onClick={() => setTone(t)}>{t}</button>)}
      </div>
      <input className="wide" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (rivals, sister of…)" aria-label="Label" />
      <button type="button" className="go" disabled={!from || !to} onClick={go}>Link relationship</button>
    </div>
  );
}
