import { useState } from 'react';
import PickField from './PickField.jsx';
import { clean } from './picks.js';

// The selection changes something's state (alive -> dead). The state names already used are suggested.
export default function StatusForm({ sel, ctx, seen, states, submit }) {
  const [entity, setEntity] = useState(null);
  const [state, setState] = useState('');
  const go = () => submit({ kind: 'status', status: { entity: clean(entity, seen), state: state.trim() } });
  return (
    <div className="cform">
      <PickField label="Who/what" value={entity} onChange={setEntity} ctx={ctx} seen={seen} placeholder="name…" withHow withDisposable />
      <input className="wide" list="states" value={state} onChange={(e) => setState(e.target.value)} placeholder="New state (dead, alive, missing…)" aria-label="New state" />
      <datalist id="states">{states.map((s) => <option key={s} value={s} />)}</datalist>
      <button type="button" className="go" disabled={!entity || !state.trim()} onClick={go}>Link status</button>
    </div>
  );
}
