import { useState } from 'react';
import { withEmit, pipeEmit, factNames, PIPES } from '@core';
import PickField from '../compose/PickField.jsx';

// [button, form, the fact's name when the button fixes it]
const ADD = [['Fact', 'fact', ''], ['Definition', 'fact', 'Definition'], ['Link', 'fact', 'Link'], ['Connect', 'connect'], ['Status change', 'status']];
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

// "＋ Fact" (age, eyes… learned on this line), "＋ Definition" and "＋ Link" (a fact named so, with room to
// write / a web address), "＋ Connect" (one thing in or towards another) and "＋ Status change" for a line
// that is already linked. Each one is an event on this line, so the
// chapter it was learned in is on record. Every join is the same shape, from --pipe--> to, so
// "in a room, in a star, in a system" is three joins.
export default function AddSays({ ev, ctx, s, put, nm, subject }) {
  const [mode, setMode] = useState(null);
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [pipe, setPipe] = useState('in');
  const [state, setState] = useState('');
  const [preset, setPreset] = useState(''); // 'Definition' | 'Link' | '' (a fact the author names)
  const [field, setField] = useState('');
  const [value, setValue] = useState('');
  const done = () => { setMode(null); setA(null); setB(null); setPipe('in'); setState(''); setPreset(''); setField(''); setValue(''); };
  const typeOf = (p) => p.new?.type ?? ctx.entities.find((e) => e.id === p.id)?.type;

  const submit = () => {
    if (mode === 'connect') {
      const fromType = typeOf(a);
      put(withEmit(ev, pipeEmit({ from: s.entityFor(a), pipe, to: s.entityFor(b) }, () => fromType)));
    } else if (mode === 'fact') {
      const v = value.trim();
      put(withEmit(ev, { kind: 'fact', entity: s.entityFor(a), field: preset || field.trim(), value: preset === 'Link' && !/^https?:\/\//i.test(v) ? `https://${v}` : v }));
    } else if (mode === 'status') {
      put(withEmit(ev, { kind: 'status', entity: s.entityFor(a), set: { state: state.trim() } }));
    }
    done();
  };
  const ok = { connect: a && b, fact: a && (preset || field.trim()) && value.trim(), status: a && state.trim() }[mode];
  const states = [...new Set(['alive', 'dead', ...ctx.events.filter((e) => e.kind === 'status').map((e) => e.set?.state)])].filter(Boolean);
  const names = a ? factNames(ctx.events, ctx.entities, ctx.types, typeOf(a)) : [];
  // a line with one person in it: it is about them, no need to say so
  const open = (k, p) => { done(); if (mode !== k || preset !== p) { setMode(k); setPreset(p ?? ''); if (subject) setA({ id: subject }); else if (k !== 'connect' && ev.entities?.length === 1) setA({ id: ev.entities[0] }); } };

  return (
    <div className="addsays">
      <div className="kinds" role="group" aria-label="Add to this line">
        {ADD.map(([l, k, p]) => (
          <button key={l} type="button" className={mode === k && preset === (p ?? '') ? 'on' : ''} onClick={() => open(k, p)}>＋ {l}</button>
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
            {!preset && <input className="wide" list="facts" value={field} onChange={(e) => setField(e.target.value)} placeholder="What is said (age, eyes, job…)" aria-label="What is said" />}
            <datalist id="facts">{names.map((n) => <option key={n} value={n} />)}</datalist>
            <textarea className="wide" rows={preset === 'Definition' ? 3 : 1} value={value} onChange={(e) => setValue(e.target.value)} aria-label={preset || 'Value'}
              placeholder={{ Definition: 'What it is, in your own words…', Link: 'https://…' }[preset] ?? 'Value (12, green, baker…)'} />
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
