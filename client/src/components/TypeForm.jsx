import { useState } from 'react';
import { lookOf, seedVars } from '../style/seedVars.js';

const SHAPES = ['circle', 'square', 'diamond', 'hex', 'triangle'];
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : d);

// "+ New type": name it, optionally base it on an existing type, set how it looks.
// Its CSS is written as `.t-<id>{...}` only, so nothing else changes (see lsg-style(5)).
export default function TypeForm({ types, onCreate }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [base, setBase] = useState('');
  const [look, setLook] = useState(() => lookOf(''));

  const pickBase = (b) => { setBase(b); setLook(lookOf(b)); };
  const set = (k) => (e) => setLook({ ...look, [k]: e.target.value });
  const create = () => {
    const own = { fill: look.fill, ring: look.ring, size: String(look.size), shape: look.shape };
    if (onCreate(name, base, seedVars(base, own))) { setOpen(false); setName(''); pickBase(''); }
  };

  if (!open) return <button type="button" onClick={() => setOpen(true)}>+ New type</button>;
  return (
    <div className="typeform">
      <div className="form">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Type name (Alien…)" aria-label="New type name" />
        <select value={base} onChange={(e) => pickBase(e.target.value)} aria-label="Based on">
          <option value="">based on: nothing</option>
          {Object.keys(types).filter((t) => t !== 'general').map((t) => <option key={t} value={t}>based on: {types[t].name}</option>)}
        </select>
      </div>
      <div className="form">
        <select value={look.shape} onChange={set('shape')} aria-label="Shape">{SHAPES.map((s) => <option key={s}>{s}</option>)}</select>
        <label className="tick">fill <input type="color" value={hex(look.fill, '#8b8fa3')} onChange={set('fill')} aria-label="Fill colour" /></label>
        <label className="tick">ring <input type="color" value={hex(look.ring, '#4a4e63')} onChange={set('ring')} aria-label="Ring colour" /></label>
        <label className="tick">size <input type="number" min="6" max="40" value={look.size} onChange={set('size')} aria-label="Size" style={{ width: 56 }} /></label>
      </div>
      <div className="form">
        <button type="button" className="go" disabled={!name.trim()} onClick={create}>Create type</button>
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
