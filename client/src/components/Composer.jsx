import { useMemo, useState } from 'react';
import { fold, slotFor } from '@core';
import EntityForm from './compose/EntityForm.jsx';
import EventForm from './compose/EventForm.jsx';
import RelationForm from './compose/RelationForm.jsx';
import StatusForm from './compose/StatusForm.jsx';
import { typeChoices } from './compose/EntityPicker.jsx';
import TypeForm from './TypeForm.jsx';

// Docked under the reader once a line is selected: "what is this line?"
// It only gathers a draft; the story changes in core's addLink (via onCommit).
export default function Composer({ sel, ctx, text, onCommit, onCancel, onNewType, children }) {
  const [kind, setKind] = useState(null); // a type name, or 'event' | 'relation' | 'status'
  const n = slotFor(ctx.events, text, sel.chapter, sel.start);
  // who has already been seen just before this line: only the others need a "how"
  const seen = useMemo(() => fold(ctx.events, [sel.chapter, n - 1]).seen, [ctx.events, sel.chapter, n]);
  const states = useMemo(() => [...new Set(['alive', 'dead', ...ctx.events.filter((e) => e.kind === 'status').map((e) => e.set?.state)])].filter(Boolean), [ctx.events]);
  const submit = (parts) => onCommit({ chapter: sel.chapter, start: sel.start, quote: sel.quote, ...parts });
  const common = { sel, ctx, seen, submit };

  return (
    <section className="composer" aria-label="Link the selected line">
      <header>
        <q>{sel.quote.length > 90 ? `${sel.quote.slice(0, 90)}…` : sel.quote}</q>
        <small className="muted">will be event {sel.chapter}.{n}</small>
        <button type="button" className="x" onClick={onCancel} aria-label="Cancel">✕</button>
      </header>
      {children}
      <p className="lab">{children ? 'Or say what it is yourself' : 'What is this?'}</p>
      <div className="kinds" role="group" aria-label="What is this?">
        {typeChoices(ctx.types).map((t) => <button type="button" key={t} className={kind === t ? 'on' : ''} onClick={() => setKind(t)}>{ctx.types[t].name}</button>)}
        {['event', 'relation', 'status'].map((k) => <button type="button" key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{{ event: 'Event', relation: 'Relationship', status: 'Status' }[k]}</button>)}
        {onNewType && <TypeForm types={ctx.types} onCreate={(name, base, vars) => { const id = onNewType(name, base, vars); if (id) setKind(id); return id; }} />}
      </div>
      {kind === 'event' && <EventForm key="event" {...common} />}
      {kind === 'relation' && <RelationForm key="relation" {...common} />}
      {kind === 'status' && <StatusForm key="status" {...common} states={states} />}
      {kind && !['event', 'relation', 'status'].includes(kind) && <EntityForm key={kind} {...common} type={kind} />}
    </section>
  );
}
