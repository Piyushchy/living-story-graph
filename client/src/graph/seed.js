// Start connected nodes one hop apart. Only seed new positions, then let
// the force simulation and author take over.
export function seed(nodes,edges) {
  const neighbors = new Map(nodes.map((n) => [n.id,[]]));
  for (const {a,b} of edges) {
    neighbors.get(a)?.push(b);
    neighbors.get(b)?.push(a);
  }
  const placed = new Map();
  let component = 0;
  for (const [id,links] of [...neighbors].sort((a,b) => a[1].length-b[1].length)) {
    if (placed.has(id)) continue;
    const offset = component++ * 2.4;
    const radius = 24 * Math.sqrt(component-1);
    const levels = [[id]];
    placed.set(id,{});
    for (let depth=0;depth<levels.length;depth++) {
      for (const parent of levels[depth]) for (const child of neighbors.get(parent) ?? []) {
        if (placed.has(child)) continue;
        placed.set(child,{});
        (levels[depth+1] ??= []).push(child);
      }
    }
    levels.forEach((level,d) => level.forEach((key,i) => placed.set(key,{
      x:radius*Math.cos(offset)+(d-(levels.length-1)/2)*120,
      y:radius*Math.sin(offset)+(i-(level.length-1)/2)*130+(d%2 ? 30 : -30),
    })));
  }
  return placed;
}
