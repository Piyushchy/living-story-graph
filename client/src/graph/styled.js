import { segments } from './contact.js';
import { pointCount } from './points.js';
import { readStyle } from '../style/readStyle.js';

export const NODE_DEFAULTS = { fill: '#8b8fa3', ring: '#4a4e63', size: '14', shape: 'circle', alpha: '1', glow: '0', dash: '0', label: '#e6e6ea' };
export const EDGE_DEFAULTS = { stroke: '#5a5f78', width: '1.5', dash: '0', label: '#9aa0b8' };

export const nodeClasses = (n) => `t-${n.type} is-${n.status.state ?? 'none'}${n.seen === 'mentioned' ? ' is-mentioned' : ''}${n.disposable ? ' is-disposable' : n.status.identity === 'unknown' ? ' is-unknown' : ''}`;
const customKeys = (vars = {}) => [...new Set(Object.values(vars).flatMap(Object.keys))];
const num = (v, d) => (v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);

// core graph -> a flat list of styled nodes + edges for the canvas engine.
export function styled(graph, types) {
  const clone=readStyle('e-clone', EDGE_DEFAULTS);
  const nodes = graph.nodes.map((n) => {
    const style = readStyle(nodeClasses(n), NODE_DEFAULTS, customKeys(types[n.type]?.vars));
    return { ...n, style, clone, points:pointCount(style,n.facts), r: num(style.size, 14) };
  });
  const edge = (a, b, kind, extra = {}) => ({ a, b, kind, style: readStyle(`e-${kind}`, EDGE_DEFAULTS), ...extra });
  const edges = [
    ...graph.relations.map((r) => edge(r.from, r.to, r.tone, { label:r.label, parts:segments(r.contact),quest:r.quest,parallel:r.parallel })),
    ...graph.links.filter((l) => l.parent).map((l) => edge(l.child, l.parent, l.edge, { hidden:l.hidden,label:l.edge==='clone' && l.hidden.length===0 ? 'Clone of' : '',parts:l.edge==='clone' ? segments({forward:'met'}) : [] })),
    ...graph.located.map((l) => edge(l.from, l.to, 'located', { label: 'at' })),
    ...graph.ties.map((t) => edge(t.from, t.to, 'event')),
  ];
  const dangling = graph.links.filter((l) => !l.parent).map((l) => ({ child: l.child, hidden: l.hidden }));
  return { nodes, edges, dangling, under: graph.under };
}
