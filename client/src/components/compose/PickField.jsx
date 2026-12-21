import EntityPicker from './EntityPicker.jsx';
import PickChip from './PickChip.jsx';
import { choose } from './picks.js';

// One entity slot: the picker while empty, the chip once chosen.
export default function PickField({ label, value, onChange, ctx, type, initial, placeholder, withDisposable = false }) {
  return (
    <div className="field">
      {label && <span className="lab">{label}</span>}
      {value
        ? <PickChip pick={value} ctx={ctx} withDisposable={withDisposable} onChange={onChange} onRemove={() => onChange(null)} />
        : <EntityPicker ctx={ctx} type={type} initial={initial} placeholder={placeholder} onPick={(p) => onChange(choose(p))} />}
    </div>
  );
}
