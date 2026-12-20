import { useState } from 'react';
import Split from './Split.jsx';
import { useSizes } from './useSizes.js';

// One tile: a title bar (with maximise) and its content.
function Tile({ title, maxed, onMax, children }) {
  return (
    <section className="tile" aria-label={title}>
      <header className="tilebar">
        <span>{title}</span>
        <button type="button" className="x" onClick={onMax} aria-label={`${maxed ? 'Restore' : 'Maximise'} ${title}`} title={maxed ? 'Restore' : 'Maximise'}>{maxed ? '⤡' : '⤢'}</button>
      </header>
      <div className="tilebody">{children}</div>
    </section>
  );
}

// Renders a layout tree (see layout.js). panes: { [id]: { title, node } }.
export default function Tiles({ layout, panes }) {
  const [sizes, setSizes] = useSizes();
  const [maxed, setMaxed] = useState(null);

  const tile = (id) => <Tile key={id} title={panes[id].title} maxed={maxed === id} onMax={() => setMaxed(maxed === id ? null : id)}>{panes[id].node}</Tile>;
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
