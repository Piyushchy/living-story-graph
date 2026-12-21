import { config } from '../extension/config.js';
import { uid } from './draft.js';
import { rolesAt } from './roles.js';

export default function Roles({ entry, d, set, types, before }) {
  const current = d.changes.find((c) => c.entity === entry.id && c.kind === 'status' && c.set.roles);
  const { roles,identity,temporary } = rolesAt(entry,current?.set ?? before);
  const change = (patch) => {
    const next = { uid:current?.uid ?? uid(), kind:'status', entity:entry.id, set:{roles,identity,temporary,...patch} };
    set({ ...d, changes:current ? d.changes.map((c) => c === current ? next : c) : [...d.changes,next] });
  };
  return <div className={'roles '+identity+(temporary ? ' temporary' : '')}>
    <div className="roleline">From here
      <select aria-label={'Identity of '+entry.id} value={identity} onChange={(e) => change({identity:e.target.value})}>
        <option value="known">Known</option><option value="unknown">? {config.unknownLabel}</option>

      </select>
      <label><input type="checkbox" checked={temporary} onChange={(e) => change({temporary:e.target.checked})} /> Scene only</label>
      {current && <button type="button" onClick={() => set({...d,changes:d.changes.filter((c) => c !== current)})}>Undo role change</button>}
    </div>
    {temporary && <p>◇ On the graph only during events involving this ID.</p>}
    {identity === 'unknown' && <p>Keep this ID until the reveal. Add a display name when known.</p>}
    <div className="roleline">{Object.keys(types).filter((k) => k !== 'general').map((k) =>
      <button key={k} type="button" aria-pressed={roles.includes(k)} disabled={roles.length === 1 && roles[0] === k}
        onClick={() => change({roles:roles.includes(k) ? roles.filter((r) => r !== k) : [...roles,k]})}>
        {roles.includes(k) ? '✓ ' : '+ '}{types[k].name}</button>)}</div>
  </div>;
}
