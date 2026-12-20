import { useState } from 'react';
import { withEmit, pipeEmit, PIPES } from '@core';
import PickField from '../compose/PickField.jsx';

const SAYS = { in: 'is in', friendly: 'is friendly to', neutral: 'is neutral to', hostile: 'is hostile to' };

// One end of a join: the things already in the line as one-click chips, or anything else by name
// (a name that does not exist yet is created, and can be marked disposable right there).
function End({ label, value, onChange, ev, ctx, nm, type }) {
  return (
    <div>
      <PickField label={label} value={value} onChange={onChange} ctx={ctx} seen={{}} type={type} placeholder="name…" withDisposable />
      {!value && (ev.entities ?? []).length > 0 && (
        <div className="chipsrow">{ev.entities.map((id) => <button key={id} type="button" className="sug" onClick={() => onChange({ id })}>{nm(id)}</button>)}</div>
      )}
    </div>
  );
}

// "＋ Connect" (one thing in or towards another) and "＋ Status change" for a line that is already linked.
// Every join is the same shape, from --pipe--> to, so "in a room, in a star, in a system" is three joins.
export default function AddSays({ ev, ctx, s, put, nm }) {
  const [mode, setMode] = useState(null);
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [pipe, setPipe] = useState('in');
  const [state, setState] = useState('');
  const done = () => { setMode(null); setA(null); setB(null); setPipe('in'); setState(''); };
  const typeOf = (p) => p.new?.type ?? ctx.entities.find((e) => e.id === p.id)?.type;

  const submit = () => {
    if (mode === 'connect') {
      const fromType = typeOf(a);
      put(withEmit(ev, pipeEmit({ from: s.entityFor(a), pipe, to: s.entityFor(b) }, () => fromType)));
    } else if (mode === 'status') {
      put(withEmit(ev, { kind: 'status', entity: s.entityFor(a), set: { state: state.trim() } }));
    }
    done();
  };
  const ok = { connect: a && b, status: a && state.trim() }[mode];

  return (
    <div className="addsays">
      <div className="kinds" role="group" aria-label="Add to this line">
        {[['connect', 'Connect'], ['status', 'Status change']].map(([k, l]) => (
          <button key={k} type="button" className={mode === k ? 'on' : ''} onClick={() => { done(); setMode(mode === k ? null : k); }}>＋ {l}</button>
        ))}
      </div>
      {mode && (
        <div className="cform">
          {mode === 'connect' && <>
            <End label="This" value={a} onChange={setA} ev={ev} ctx={ctx} nm={nm} />
            <select value={pipe} onChange={(e) => setPipe(e.target.value)} aria-label="How">{PIPES.map((p) => <option key={p} value={p}>{SAYS[p]}</option>)}</select>
            <End label="That" value={b} onChange={setB} ev={ev} ctx={ctx} nm={nm} type={pipe === 'in' ? 'location' : undefined} />
          </>}
          {mode === 'status' && <>
            <End label="Who/what" value={a} onChange={setA} ev={ev} ctx={ctx} nm={nm} />
            <input className="wide" list="states" value={state} onChange={(e) => setState(e.target.value)} placeholder="New state (dead, alive, missing…)" aria-label="New state" />
          </>}
          <button type="button" className="go" disabled={!ok} onClick={submit}>Add</button>
        </div>
      )}
    </div>
  );
}
