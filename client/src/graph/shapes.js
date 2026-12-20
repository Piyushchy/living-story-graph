// Node outlines. circle is the default; the rest are regular polygons [sides, rotation].
const POLY = { square: [4, Math.PI / 4], diamond: [4, 0], hex: [6, 0], triangle: [3, -Math.PI / 2] };

export function shapePath(ctx, shape, x, y, r) {
  ctx.beginPath();
  const poly = POLY[shape];
  if (!poly) return ctx.arc(x, y, r, 0, Math.PI * 2);
  const [sides, rot] = poly;
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * 2 * Math.PI) / sides;
    ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath();
}
