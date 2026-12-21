import { useState, useEffect } from 'react';
import Split from './Split.jsx';
import { useSizes } from './useSizes.js';

// One tile: a title bar (with swap-with-graph and maximise) and its content.
function Tile({ title, maxed, onMax, onSwap, pop, remove, children }) {
  return (
    <section className="tile" aria-label={title}>
      <header className="tilebar">
        <span>{title}</span>
        <span>
          {pop && <button onClick={pop} aria-label={'Pop out '+title}>↗ Pop out</button>}
          {remove && <button type="button" className="x" onClick={remove} aria-label={'Close '+title} title="Reopen from Add tile">Close</button>}
          {onSwap && <button type="button" className="x" onClick={onSwap} aria-label={`Swap ${title} with Graph`} title="Swap places with the graph">⇄</button>}
          <button type="button" className="x" onClick={onMax} aria-label={`${maxed ? 'Restore' : 'Maximise'} ${title}`} title={maxed ? 'Restore' : 'Maximise'}>{maxed ? '⤡' : '⤢'}</button>
        </span>
      </header>
      <div className="tilebody">{children}</div>
    </section>
  );
}

// Renders a layout tree (see layout.js). panes: { [id]: { title, node } }.
// A place in the tree is a slot; `swapped` says which pane sits in a slot when it is not its own.
export default function Tiles({ layout, panes }) {
  const [sizes, setSizes] = useSizes();
  const [maxed, setMaxed] = useState(null);
  useEffect(() => setMaxed(null),[Object.keys(panes).length]);
  const [swapped, setSwapped] = useState({});
  const paneIn = (slot) => panes[swapped[slot]] ? swapped[slot] : slot;
  const swapWithGraph = (slot) => { // the pane in this slot and the graph change places
    const graphSlot = Object.keys(panes).find((s) => paneIn(s) === 'graph');
    setSwapped({ ...swapped, [slot]: 'graph', [graphSlot]: paneIn(slot) });
  };

  const tile = (slot) => {
    const id = paneIn(slot);
    const pane=panes[id];
    const leave=action=>action && (()=>{setSwapped({});setMaxed(null);action();});
    return <Tile key={id} pop={leave(pane.pop)} remove={leave(pane.remove)}
      title={pane.title} maxed={maxed===slot} onMax={()=>setMaxed(maxed===slot ? null : slot)}
      onSwap={panes.graph && id!=='graph' ? ()=>swapWithGraph(slot) : null}>{pane.node}</Tile>;;
  };
  const walk = (n, path) => {
    if (n.id) return tile(n.id);
    if(n.stack && n.children.length>1) return <div key={n.children[0].id} className="trackerStack">{n.children.map(c=>tile(c.id))}</div>;
    const shares = sizes[path]?.length===n.children.length ? sizes[path] : n.children.map((c) => c.size / n.children.reduce((t, x) => t + x.size, 0));
    return (
      <Split key={path} dir={n.dir} sizes={shares} onSizes={(s) => setSizes(path, s)}>
        {n.children.map((c, i) => walk(c, `${path}.${i}`))}
      </Split>
    );
  };
  return maxed && panes[maxed] ? tile(maxed) : walk(layout, '0');
}
