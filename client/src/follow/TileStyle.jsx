import {useState,useLayoutEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {readStyle} from '../style/readStyle.js';
import {EDGE_DEFAULTS,NODE_DEFAULTS} from '../graph/styled.js';
import base from './card.css?raw';

export function sourceCSS(type,types) {
  const keys=Object.keys(types[type]?.vars?.[''] ?? {});
  const vars=type ? readStyle('t-'+type,NODE_DEFAULTS,keys) : readStyle('e-event',EDGE_DEFAULTS);
  return '.card {\n'+Object.entries(vars).map(([k,v]) => '  --'+k+': '+v+';').join('\n')+'\n}';
}

// Each tile has its own stylesheet and DOM. A selector cannot match a sibling.
export default function TileStyle({pin,patch,children}) {
  const host=useRef(null);
  const [root,mount]=useState(null);
  const [draft,write]=useState(null);
  const [error,warn]=useState('');
  useLayoutEffect(() => {
    const el=host.current;
    mount(el.shadowRoot ?? el.attachShadow({mode:'open'}));
  },[]);
  const css=pin.css ?? base;
  return <>
    <details className="tileCSS">
      <summary>Edit tile CSS</summary>
      <label><input type="checkbox" checked={pin.inherit} onChange={e => patch({inherit:e.target.checked})} /> Include source style</label>
      {pin.inherit && <pre>{pin.source}</pre>}
      <textarea aria-label="Tile CSS" spellCheck={false} rows={9} value={draft ?? css} onChange={e => write(e.target.value)} />
      <button onClick={() => {
        const value=draft ?? css;
        if (/@import|url\s*\(|:host|image-set|@font-face|\\/i.test(value)) return warn('Use local styles for the elements inside this tile.');
        patch({css:value});write(null);warn('');
      }}>Apply to this tile</button>{' '}
      <button onClick={() => {patch({css:null});write(null);warn('');}}>Reset CSS</button>
      {error && <p role="alert">{error}</p>}
    </details>
    <div className="tileScope" ref={host}>
      {root && createPortal(<><style>{(pin.inherit ? pin.source : '')+'\n'+css}</style>{children}</>,root)}
    </div>
  </>;
}
