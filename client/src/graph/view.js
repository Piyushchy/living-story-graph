// screen <-> world, and what is under the pointer. The view is { x, y, k } (pan + zoom).
export const toWorld = (v, w, h, sx, sy) => ({ x: (sx - w / 2 - v.x) / v.k, y: (sy - h / 2 - v.y) / v.k });

// Clickable ⋯ / +n marks win over nodes because they sit on top of them.
export function hit(model, p) {
  const mark = model.marks.find((m) => Math.hypot(m.x - p.x, m.y - p.y) <= m.r);
  if (mark) return { mark };
  const node = [...model.nodes].reverse().find((n) => Math.hypot(n.x - p.x, n.y - p.y) <= n.r + 3);
  return node ? { node } : {};
}
