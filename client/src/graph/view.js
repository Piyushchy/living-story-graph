// screen <-> world, and what is under the pointer. The view is { x, y, k } (pan + zoom).
export const toWorld = (v, w, h, sx, sy) => ({ x: (sx - w / 2 - v.x) / v.k, y: (sy - h / 2 - v.y) / v.k });

// Is a box (world units) on screen, give or take `margin` for captions and curves?
// Used to skip drawing what cannot be seen.
export const inView = (v, w, h, margin = 120) => {
  const a = toWorld(v, w, h, -margin, -margin), b = toWorld(v, w, h, w + margin, h + margin);
  return (x0, y0, x1, y1) => x1 >= a.x && x0 <= b.x && y1 >= a.y && y0 <= b.y;
};

// Clickable ⋯ / +n marks win over nodes because they sit on top of them.
export function hit(model, p) {
  const mark = model.marks.find((m) => Math.hypot(m.x - p.x, m.y - p.y) <= m.r);
  if (mark) return { mark };
  for (let i = model.nodes.length - 1; i >= 0; i--) { // topmost first, without copying the list
    const n = model.nodes[i];
    if (Math.hypot(n.x - p.x, n.y - p.y) <= n.r + 3) return { node: n };
  }
  return {};
}
