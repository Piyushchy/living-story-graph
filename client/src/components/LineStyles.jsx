import { useState } from 'react';
import source from '../styles/edges.css?raw';
import StyleSource from './StyleSource.jsx';
import { safeValue } from '../style/varsCss.js';

const sheet = new CSSStyleSheet();
sheet.replaceSync(source);
const defaults = Object.fromEntries([...sheet.cssRules].map(({selectorText,style}) =>
  [selectorText.slice(3),Object.fromEntries([...style].map((k) => [k.slice(2),style.getPropertyValue(k).trim()]))]));

export function useLineStyles() {
  const key = import.meta.env.VITE_DEMO_AT ? 'lsg.demo.edges' : 'lsg.edges';
  const [rules,set] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? {}; } catch { return {}; }
  });
  const [error,warn] = useState(false);
  const save = (kind,vars) => {
    const next = {...rules,[kind]:vars};
    set(next);
    try { localStorage.setItem(key,JSON.stringify(next)); warn(false); } catch { warn(true); }
  };
  const css = Object.keys(defaults).map((kind) => {
    const body = Object.entries(rules[kind] ?? {}).filter(([k,v]) => /^[a-z0-9-]+$/.test(k) && safeValue(v))
      .map(([k,v]) => '--'+k+':'+v).join(';');
    return '.e-'+kind+'{'+body+'}';
  }).join('\n');
  return {css,rules,save,error};
}

export default function LineStyles({ rules,save,error }) {
  const [kind,pick] = useState(Object.keys(defaults)[0]);
  const vars = {...defaults[kind],...rules[kind]};
  return <details className="cssfile">
    <summary>Line styles · edges.css</summary>
    <p>Saved in this browser. Each kind of line has separate settings.</p>
    <div className="form">
      <select aria-label="Line kind" value={kind} onChange={(e) => pick(e.target.value)}>
        {Object.keys(defaults).map((k) => <option key={k}>{k}</option>)}
      </select>
      <label>Color <input type="color" aria-label="Line color" value={vars.stroke}
        onChange={(e) => save(kind,{...vars,stroke:e.target.value})} /></label>
      <button onClick={() => save(kind,{})}>Reset line</button>
    </div>
    <StyleSource key={kind} selector={'.e-'+kind} vars={vars} apply={(values) => save(kind,values)} />
    {error && <p role="alert">Browser storage unavailable. Changes last until reload.</p>}
  </details>;
}
