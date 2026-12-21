import { useState } from 'react';
import { withEmit, pipeEmit, factNames, PIPES } from '@core';
import PickField from '../compose/PickField.jsx';

const SAYS = { in: 'is in', friendly: 'is friendly to', neutral: 'is neutral to', hostile: 'is hostile to' };

// One end of a join: the things already in the line as one-click chips, or anything else by name
// (a name that does not exist yet is created, and can be marked disposable right there).
function End({ label, value, onChange, ev, ctx, nm, type }) {
  return (
    <div>
      <PickField label={label} value={value} onChange={onChange} ctx={ctx} type={type} placeholder="name…" withDisposable />
      {!value && (ev.entities ?? []).length > 0 && (
        <div className="chipsrow">{ev.entities.map((id) => <button key={id} type="button" className="sug" onClick={() => onChange({ id })}>{nm(id)}</button>)}</div>
      )}
    </div>
  );
}

// "＋ Fact" (age, eyes… learned on this line), "＋ Connect" (one thing in or towards another) and
// "＋ Status change" for a line that is already linked. Each one is an event on this line, so the
// chapter it was learned in is on record. Every join is the same shape, from --pipe--> to, so
// "in a room, in a star, in a system" is three joins.
export default function AddSays({ ev, ctx, s, put, nm }) {
  const [mode, setMode] = useState(null);
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [pipe, setPipe] = useState('in');
  const [state, setState] = useState('');
  const [field, setField] = useState('');
  const [value, setValue] = useState('');
  const done = () => { setMode(null); setA(null); setB(null); setPipe('in'); setState(''); setField(''); setValue(''); };
  const typeOf = (p) => p.new?.type ?? ctx.entities.find((e) => e.id === p.id)?.type;

  const submit = () => {
    if (mode === 'connect') {
      const fromType = typeOf(a);
      put(withEmit(ev, pipeEmit({ from: s.entityFor(a), pipe, to: s.entityFor(b) }, () => fromType)));
    } else if (mode === 'fact') {
      put(withEmit(ev, { kind: 'fact', entity: s.entityFor(a), field: field.trim(), value: value.trim() }));
    } else if (mode === 'status') {
      put(withEmit(ev, { kind: 'status', entity: s.entityFor(a), set: { state: state.trim() } }));
    }
    done();
  };
  const ok = { connect: a && b, fact: a && field.trim() && value.trim(), status: a && state.trim() }[mode];
  const states = [...new Set(['alive', 'dead', ...ctx.events.filter((e) => e.kind === 'status').map((e) => e.set?.state)])].filter(Boolean);
  const names = a ? factNames(ctx.events, ctx.entities, ctx.types, typeOf(a)) : [];
  // a line with one person in it: it is about them, no need to say so
  const open = (k) => { done(); if (mode !== k) { setMode(k); if (k !== 'connect' && ev.entities?.length === 1) setA({ id: ev.entities[0] }); } };

  return (
    <div className="addsays">
      <div className="kinds" role="group" aria-label="Add to this line">
        {[['fact', 'Fact'], ['connect', 'Connect'], ['status', 'Status change']].map(([k, l]) => (
          <button key={k} type="button" className={mode === k ? 'on' : ''} onClick={() => open(k)}>＋ {l}</button>
        ))}
      </div>
      {mode && (
        <div className="cform">
          {mode === 'connect' && <>
            <End label="This" value={a} onChange={setA} ev={ev} ctx={ctx} nm={nm} />
            <select value={pipe} onChange={(e) => setPipe(e.target.value)} aria-label="How">{PIPES.map((p) => <option key={p} value={p}>{SAYS[p]}</option>)}</select>
            <End label="That" value={b} onChange={setB} ev={ev} ctx={ctx} nm={nm} type={pipe === 'in' ? 'location' : undefined} />
          </>}
          {mode === 'fact' && <>
            <End label="About" value={a} onChange={setA} ev={ev} ctx={ctx} nm={nm} />
            <input className="wide" list="facts" value={field} onChange={(e) => setField(e.target.value)} placeholder="What is said (age, eyes, job…)" aria-label="What is said" />
            <datalist id="facts">{names.map((n) => <option key={n} value={n} />)}</datalist>
            <input className="wide" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Value (12, green, baker…)" aria-label="Value" />
          </>}
          {mode === 'status' && <>
            <End label="Who/what" value={a} onChange={setA} ev={ev} ctx={ctx} nm={nm} />
            <datalist id="states">{states.map((x) => <option key={x} value={x} />)}</datalist>
            <input className="wide" list="states" value={state} onChange={(e) => setState(e.target.value)} placeholder="New state (dead, alive, missing…)" aria-label="New state" />
          </>}
          <button type="button" className="go" disabled={!ok} onClick={submit}>Add</button>
        </div>
      )}
    </div>
  );
}
