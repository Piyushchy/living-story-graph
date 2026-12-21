import { useState } from 'react';
import { cssKey, safeValue } from '../style/varsCss.js';

export default function PointRules({ vars, change }) {
  const [text,type] = useState('');
  const [count,set] = useState('1');
  const prefix = 'points-for-';
  const rules = Object.keys(vars).filter((k) => k.startsWith(prefix));
  const field = vars['points-field'] ?? '';
  return <details open={!!field}>
    <summary>Show an attribute as dots</summary>
    <div className="line">Attribute
      <input aria-label="Dot attribute" value={field} placeholder="Attribute name"
        onChange={(e) => change('points-field',e.target.value || null)} />
      <input type="color" aria-label="Dot color" value={vars['points-color'] ?? vars.label}
        onChange={(e) => change('points-color',e.target.value)} />
    </div>
    {field && !safeValue(field) && <p role="alert">Use a plain attribute name for this CSS variable.</p>}
    {rules.map((k) => <div className="line" key={k}>
      <span>{k.slice(prefix.length).replaceAll('-',' ')}</span>
      <span>{'●'.repeat(Math.min(24,Math.max(0,+vars[k] || 0)))}</span>
      <input aria-label={'Dots for '+k.slice(prefix.length)} type="number" min="0" max="24"
        value={vars[k]} onChange={(e) => change(k,e.target.value)} />
      <button aria-label={'Remove '+k} onClick={() => change(k,null)}>×</button>
    </div>)}
    <div className="form">
      <input aria-label="Attribute value" placeholder="Attribute value" value={text} onChange={(e) => type(e.target.value)} />
      <input aria-label="Number of dots" type="number" min="0" max="24" value={count} onChange={(e) => set(e.target.value)} />
      <button disabled={!field.trim() || !safeValue(field) || !cssKey(text) || !count || !Number.isInteger(+count) || +count<0 || +count>24}
        onClick={() => { change(prefix+cssKey(text),count); type(''); }}>+ Set dots</button>
    </div>
  </details>;
}
