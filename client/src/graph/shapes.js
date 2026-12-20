import { shapePoints } from '@core';

// Node outlines come from core's shapePoints (a name or a spec like star(5), see lsg-style(5)).
// Not a shape -> a circle, so a typo in a type's CSS never makes a node vanish.
const cache = new Map();
const outline = (spec) => {
  if (!cache.has(spec)) cache.set(spec, shapePoints(spec) ?? null);
  return cache.get(spec);
};

export function shapePath(ctx, spec, x, y, r) {
  ctx.beginPath();
  const pts = outline(spec);
  if (!pts) return ctx.arc(x, y, r, 0, Math.PI * 2);
  pts.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](x + r * px, y + r * py));
  ctx.closePath();
}
