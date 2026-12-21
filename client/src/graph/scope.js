// Filter the canvas projection only. The underlying story and playback are unchanged.
export function scopeGraph(graph, scene, hidden, vis, facts = {}) {
  const nodes = graph.nodes.filter((n) => !hidden.has(n.id) &&
    (!scene || n.focused || n.loose || vis[n.id] === 'pin'));
  const visible = new Set(nodes.map((n) => n.id));
  const allowed = (id) => !hidden.has(id);
  const edge = ({ from, to }) => visible.has(from) && visible.has(to);
  return {
    ...graph, nodes:nodes.map((n) => ({...n,facts:facts[n.id]})),
    links: graph.links.filter((l) => visible.has(l.child))
      .map((l) => ({ ...l, parent: visible.has(l.parent) ? l.parent : null, hidden:l.hidden.filter(allowed) }))
      .filter((l) => l.parent || l.hidden.length),
    under: Object.fromEntries(Object.entries(graph.under).map(([id, ids]) => [id,ids.filter(allowed)])),
    relations:graph.relations.filter(edge), located:graph.located.filter(edge), ties:graph.ties.filter(edge),
  };
}
