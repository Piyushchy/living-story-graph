import PointRules from './PointRules.jsx';
import { sheet } from '../style/sheet.js';
import StyleSource from './StyleSource.jsx';
import { useState } from 'react';
import { readStyle } from '../style/readStyle.js';
import { NODE_DEFAULTS } from '../graph/styled.js';
import { cssKey, safeValue, varsCss } from '../style/varsCss.js';
import TypeForm from './TypeForm.jsx';
import Sure from './Sure.jsx';
import ShapeField from './ShapeField.jsx';

const SCOPES = ['', 'alive', 'dead', 'unconscious', 'mentioned','unknown','disposable'];
const isColor = (v) => /^#[0-9a-f]{6}$/i.test(v ?? '');

// Edit or add CSS variables for one node type (optionally for one state).
// The rule written is `.t-<type>[.is-<state>]{--key:value}`, so it cannot touch anything else.
// `only`: edit just that one type (used inside an entity's card); otherwise pick any type or make a new one.
export default function StyleEditor({ types, setVar, newType, removeType, only }) {
  const [type, setType] = useState(only ?? 'character');
  const [scope, setScope] = useState('');
  const [key, setKey] = useState('');
  const [val, setVal] = useState('');
  const [problem, setProblem] = useState('');

  const own = types[type]?.vars?.[scope] ?? {};
  const base = readStyle(`t-${type}${scope ? ` is-${scope}` : ''}`, NODE_DEFAULTS);
  const scopes = [...new Set([...SCOPES,...Object.keys(types[type]?.vars ?? {})])];
  const rules = sheet(type,types[type]?.vars,scopes);
  const visible = {...base,...rules[scope]};
  const keys = [...new Set([...Object.keys(NODE_DEFAULTS), ...Object.keys(own)])].filter((k) => !k.startsWith("points-"));
  const selector = `.t-${type}${scope ? `.is-${scope}` : ''}`;

  // the type's CSS as a file you can keep: the app already applies it from its own data
  const css = varsCss({ [type]:{vars:rules} }).replaceAll(';',';\n  ').replaceAll('{',' {\n  ').replaceAll('}',';\n}\n');
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([css], { type: 'text/css' }));
    a.download = `${type}.css`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const create = (name, base, vars) => { const id = newType(name, base, vars); if (id) { setType(id); setScope(''); } return id; };

  return (
    <div>
      {!only && <div className="form"><TypeForm types={types} onCreate={create} /></div>}
      <div className="form">
        {!only && (
          <select value={type} onChange={(e) => { setType(e.target.value); setScope(''); }} aria-label="Type">
            {Object.keys(types).filter((t) => types[t].vars).map((t) => <option key={t}>{t}</option>)}
          </select>
        )}
        <select value={scope} onChange={(e) => setScope(e.target.value)} aria-label="State">
          {scopes.map((s) => <option key={s} value={s}>{s ? `state: ${s}` : 'base'}</option>)}
        </select>
      </div>
      <p className="muted">Edit {type}.css here. Changes apply to all {types[type]?.name} nodes {scope ? `when ${scope}` : "by default"}. Other types and lines keep their own styles.</p>
      <PointRules key={selector} vars={visible} change={(k,v) => setVar(type,scope,k,v)} />
      <StyleSource key={'source'+selector} selector={selector} vars={visible} apply={(values) =>
        setVar(type,scope,null,Object.fromEntries(Object.entries(values).filter(([k,v]) => k in own || v !== visible[k])))} />
      <div className="list">
        {keys.map((k) => {
          const v = own[k] ?? base[k] ?? '';
          return (
            <div key={k} className="line">
              <span title={`--${k}`}>{{ fill: "Color", ring: "Outline", alpha: "Opacity", label: "Text color" }[k] ?? k}</span>
              {isColor(v) && <input type="color" aria-label={`Choose ${k} color`} value={v} onChange={(e) => setVar(type, scope, k, e.target.value)} />}
              {k === 'shape'
                ? <ShapeField key={`${type}${scope}`} value={v} onChange={(shape) => setVar(type, scope, k, shape)} />
                : <input type="text" aria-label={k} value={own[k] ?? ''} placeholder={base[k]} onChange={(e) => setVar(type, scope, k, e.target.value)} />}
              {k in own && <button onClick={() => setVar(type, scope, k, null)} aria-label={`Reset ${k}`}>↺</button>}
            </div>
          );
        })}
      </div>
      <div className="form" style={{ marginTop: 12 }}>
        <input placeholder="new variable" aria-label="New variable name" value={key} onChange={(e) => setKey(e.target.value)} />
        <input placeholder="value" aria-label="New variable value" value={val} onChange={(e) => setVal(e.target.value)} />
        <button disabled={!cssKey(key) || !safeValue(val)} onClick={() => { setVar(type, scope, key, val); setKey(''); setVal(''); }}>Add</button>
      </div>

      <details className="cssfile">
        <summary>View and download {type}.css</summary>
        <pre data-testid="css">{css}</pre>
        <button type="button" onClick={download}>Download {type}.css</button>
        {type !== 'general' && <Sure ask="Delete this type?" aria-label="Delete type" onYes={() => { const why = removeType(type); setProblem(why ?? ''); if (!why) setType('character'); }}>Delete type</Sure>}
        {problem && <p className="problem" role="alert">{problem}</p>}
      </details>
      <p className="muted">Any variable you add is read into the node's style (<code>style</code>) for custom renderers. fill, ring, size, shape, alpha, dash, glow and label are drawn by default.</p>
    </div>
  );
}
