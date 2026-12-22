import { readStyle } from '../style/readStyle.js';

export const NODE_DEFAULTS = { fill: '#8b8fa3', ring: '#4a4e63', size: '14', shape: 'circle', alpha: '1', glow: '0', dash: '0', label: '#e6e6ea' };
export const EDGE_DEFAULTS = { stroke: '#5a5f78', width: '1.5', dash: '0', label: '#9aa0b8' };

export const nodeClasses = (n) => `t-${n.type} is-${n.status.state ?? 'none'}${n.seen === 'mentioned' ? ' is-mentioned' : ''}${n.disposable ? ' is-disposable' : ''}`;
const customKeys = (vars = {}) => [...new Set(Object.values(vars).flatMap(Object.keys))];
const num = (v, d) => (v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);

// Same classes, same style: ask the browser once per distinct look, not once per node or edge.
// The cache lives for one call, so a changed stylesheet or type can never be answered from an old one.
function lookups() {
  const seen = new Map();
  return (classes, defaults, extra = []) => {
    const key = `${classes}|${extra}`;
    if (!seen.has(key)) seen.set(key, readStyle(classes, defaults, extra));
    return seen.get(key);
  };
}

// core graph -> a flat list of styled nodes + edges for the canvas engine.
export function styled(graph, types) {
  const look = lookups();
  const nodes = graph.nodes.map((n) => {
    const style = look(nodeClasses(n), NODE_DEFAULTS, customKeys(types[n.type]?.vars));
    return { ...n, style, r: num(style.size, 14) };
  });
  const edge = (a, b, kind, extra = {}) => ({ a, b, kind, style: look(`e-${kind}`, EDGE_DEFAULTS), ...extra });
  const edges = [
    ...graph.relations.map((r) => edge(r.from, r.to, r.tone, { label: r.label })),
    ...graph.links.filter((l) => l.parent).map((l) => edge(l.child, l.parent, l.edge, { hidden: l.hidden })),
    ...graph.located.map((l) => edge(l.from, l.to, 'located', { label: 'at' })),
    ...graph.ties.map((t) => edge(t.from, t.to, 'event')),
  ];
  const dangling = graph.links.filter((l) => !l.parent).map((l) => ({ child: l.child, hidden: l.hidden }));
  return { nodes, edges, dangling, under: graph.under };
}
