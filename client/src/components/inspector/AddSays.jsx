import { useState } from 'react';
import { withEmit } from '@core';
import PickField from '../compose/PickField.jsx';

// "+ Place / Relationship / Status": add something to a line that is already linked.
export default function AddSays({ ev, ctx, s, put }) {
  const [mode, setMode] = useState(null);
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [state, setState] = useState('');
  const seen = {};
  const done = () => { setMode(null); setA(null); setB(null); setState(''); };
  const typeOf = (id) => ctx.entities.find((e) => e.id === id)?.type;

  const submit = () => {
    if (mode === 'place') {
      const place = s.entityFor(a);
      // a place applies to everyone in the line who is not a place themselves
      put(ev.entities.filter((id) => typeOf(id) !== 'location' && id !== place).reduce((acc, id) => withEmit(acc, { kind: 'located', entity: id, place }), ev));
    } else if (mode === 'relation') {
      put(withEmit(ev, { kind: 'relation', from: s.entityFor(a), to: s.entityFor(b), tone: 'neutral' }));
    } else if (mode === 'status') {
      put(withEmit(ev, { kind: 'status', entity: s.entityFor(a), set: { state: state.trim() } }));
    }
    done();
  };
  const ok = { place: a, relation: a && b, status: a && state.trim() }[mode];

  return (
    <div className="addsays">
      <div className="kinds" role="group" aria-label="Add to this line">
        {[['place', 'Where'], ['relation', 'Relationship'], ['status', 'Status change']].map(([k, l]) => (
          <button key={k} type="button" className={mode === k ? 'on' : ''} onClick={() => { done(); setMode(mode === k ? null : k); }}>＋ {l}</button>
        ))}
      </div>
      {mode && (
        <div className="cform">
          {mode === 'place' && <PickField label="It happens at" value={a} onChange={setA} ctx={ctx} seen={seen} type="location" placeholder="a place…" />}
          {mode === 'relation' && <>
            <PickField label="From" value={a} onChange={setA} ctx={ctx} seen={seen} placeholder="who…" />
            <PickField label="To" value={b} onChange={setB} ctx={ctx} seen={seen} placeholder="…towards whom" />
          </>}
          {mode === 'status' && <>
            <PickField label="Who/what" value={a} onChange={setA} ctx={ctx} seen={seen} placeholder="name…" />
            <input className="wide" list="states" value={state} onChange={(e) => setState(e.target.value)} placeholder="New state (dead, alive, missing…)" aria-label="New state" />
          </>}
          <button type="button" className="go" disabled={!ok} onClick={submit}>Add</button>
        </div>
      )}
    </div>
  );
}
