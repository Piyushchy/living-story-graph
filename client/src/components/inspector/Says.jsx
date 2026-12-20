import { describe } from '../../lib/describe.js';
import { setEmit } from '@core';

const TONES = ['friendly', 'neutral', 'hostile'];

// One thing a line says ("Lex is at the Kitchen", "Lex → Tom, hostile", "Lex: dead"), editable in place.
// Relations and statuses change right here; the rest can be removed and added again.
export default function Says({ emit, i, ev, nm, put, onRemove }) {
  const edit = (patch) => put(setEmit(ev, i, patch));
  const body = {
    relation: (
      <>
        <span>{nm(emit.from)} → {nm(emit.to)}</span>
        <select value={emit.tone ?? 'neutral'} onChange={(e) => edit({ tone: e.target.value })} aria-label="Tone">{TONES.map((t) => <option key={t}>{t}</option>)}</select>
        <input value={emit.label ?? ''} onChange={(e) => edit({ label: e.target.value })} placeholder="label" aria-label="Relation label" />
      </>
    ),
    status: (
      <>
        <span>{nm(emit.entity)}:</span>
        <input value={emit.set?.state ?? ''} onChange={(e) => edit({ set: { ...emit.set, state: e.target.value } })} aria-label={`Status of ${nm(emit.entity)}`} />
      </>
    ),
  }[emit.kind] ?? <span>{describe(emit, nm)}</span>;
  return (
    <div className="line says">
      {body}
      <button type="button" className="x" onClick={onRemove} aria-label={`Remove: ${describe(emit, nm)}`}>✕</button>
    </div>
  );
}
