import { useEffect, useRef } from 'react';
import { createEngine } from '../graph/engine.js';
import { styled } from '../graph/styled.js';

// Thin React wrapper around the canvas engine. Styles are read in the effect,
// after the commit, so GUI-added CSS variables are already in the document.
export default function GraphCanvas({ graph, types, css, selected, onSelect, onExpand, onCollapse }) {
  const canvas = useRef(null);
  const engine = useRef(null);
  const handlers = useRef({});
  handlers.current = { onSelect, onExpand, onCollapse };

  useEffect(() => {
    engine.current = createEngine(canvas.current, () => handlers.current);
    return () => engine.current.destroy();
  }, []);
  useEffect(() => engine.current.setModel(styled(graph, types)), [graph, types, css]);
  useEffect(() => engine.current.setSelected(selected), [selected]);

  return <canvas ref={canvas} className="graph" />;
}
