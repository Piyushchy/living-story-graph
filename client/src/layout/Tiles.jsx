import { useState } from 'react';
import Split from './Split.jsx';
import { useSizes } from './useSizes.js';

// One tile: a title bar (with swap-with-graph and maximise) and its content.
function Tile({ title, maxed, onMax, onSwap, children }) {
  return (
    <section className="tile" aria-label={title}>
      <header className="tilebar">
        <span>{title}</span>
        <span>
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
  const [swapped, setSwapped] = useState({});
  const paneIn = (slot) => swapped[slot] ?? slot;
  const swapWithGraph = (slot) => { // the pane in this slot and the graph change places
    const graphSlot = Object.keys(panes).find((s) => paneIn(s) === 'graph');
    setSwapped({ ...swapped, [slot]: 'graph', [graphSlot]: paneIn(slot) });
  };

  const tile = (slot) => {
    const id = paneIn(slot);
    return <Tile key={slot} title={panes[id].title} maxed={maxed === slot} onMax={() => setMaxed(maxed === slot ? null : slot)} onSwap={id !== 'graph' ? () => swapWithGraph(slot) : null}>{panes[id].node}</Tile>;
  };
  const walk = (n, path) => {
    if (n.id) return tile(n.id);
    const shares = sizes[path] ?? n.children.map((c) => c.size / n.children.reduce((t, x) => t + x.size, 0));
    return (
      <Split key={path} dir={n.dir} sizes={shares} onSizes={(s) => setSizes(path, s)}>
        {n.children.map((c, i) => walk(c, `${path}.${i}`))}
      </Split>
    );
  };
  return maxed ? tile(maxed) : walk(layout, '0');
}
