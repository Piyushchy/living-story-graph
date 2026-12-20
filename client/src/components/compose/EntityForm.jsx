import { useState } from 'react';
import PickField from './PickField.jsx';
import { clean } from './picks.js';

// The selection is an entity of `type`: link it to an existing one or create it here.
// Characters/items sit in a place; places sit inside a bigger place.
export default function EntityForm({ type, sel, ctx, seen, submit }) {
  const [pick, setPick] = useState(null);
  const [where, setWhere] = useState(null);
  const [alias, setAlias] = useState(false);
  const [text, setText] = useState('');
  const isPlace = type === 'location';
  const typeName = ctx.types[type]?.name ?? type;
  const go = () => submit({
    kind: 'entity',
    picks: [clean(pick, seen)],
    text,
    alias: alias && !!pick.id,
    ...(isPlace ? { parent: clean(where, seen) } : { place: clean(where, seen) }),
  });
  return (
    <div className="cform">
      <PickField label={typeName} value={pick} onChange={setPick} ctx={ctx} seen={seen} type={type} initial={sel.quote.length <= 40 ? sel.quote : ''} placeholder={`${typeName} name…`} withHow withDisposable />
      {pick?.id && (
        <label className="tick"><input type="checkbox" checked={alias} onChange={(e) => setAlias(e.target.checked)} /> “{sel.quote.trim()}” is another name for this, from here on</label>
      )}
      <PickField label={isPlace ? 'Inside' : 'At'} value={where} onChange={setWhere} ctx={ctx} seen={seen} type="location" placeholder="a place (optional)…" />
      <input className="wide" value={text} onChange={(e) => setText(e.target.value)} placeholder="Event text (default: the selected line)" aria-label="Event text" />
      <button type="button" className="go" disabled={!pick} onClick={go}>Link</button>
    </div>
  );
}
