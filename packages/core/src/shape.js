// Node outlines, as data. A shape is a name or a small function-like spec, so a type can say it
// in its own CSS (`--shape: star(5)`) with nothing to register anywhere:
//
//   circle                          the default
//   square diamond hex triangle pentagon octagon star cross
//   ngon(N)  ngon(N, ROTATION°)     a regular polygon, 3..24 sides
//   star(N)  star(N, INNER)         N points, INNER = inner radius (0.2..0.9, default 0.5)
//   poly(x y, x y, ...)             any outline, corners in -1..1 (y grows downwards), 3..64 corners
//
// shapePoints(spec) -> [[x, y], ...] in unit space (scale by the node radius), null for a circle,
// undefined when the spec is not a shape. Pure: no canvas needed.
const TAU = Math.PI * 2;
const rad = (d) => (d * Math.PI) / 180;
const ngon = (n, rot) => Array.from({ length: n }, (_, i) => [Math.cos(rot + (i * TAU) / n), Math.sin(rot + (i * TAU) / n)]);
const star = (n, inner, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inner : 1;
  const a = rot + (i * Math.PI) / n;
  return [r * Math.cos(a), r * Math.sin(a)];
});
const CROSS = [[-0.35, -1], [0.35, -1], [0.35, -0.35], [1, -0.35], [1, 0.35], [0.35, 0.35], [0.35, 1], [-0.35, 1], [-0.35, 0.35], [-1, 0.35], [-1, -0.35], [-0.35, -0.35]];

const NAMED = {
  circle: () => null,
  square: () => ngon(4, Math.PI / 4),
  diamond: () => ngon(4, 0),
  hex: () => ngon(6, 0),
  triangle: () => ngon(3, -Math.PI / 2),
  pentagon: () => ngon(5, -Math.PI / 2),
  octagon: () => ngon(8, Math.PI / 8),
  star: () => star(5, 0.5),
  cross: () => CROSS,
};

const num = (s) => (s !== undefined && s.trim() !== '' && Number.isFinite(Number(s)) ? Number(s) : NaN);
const between = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;

export function shapePoints(spec) {
  const s = String(spec ?? '').trim().toLowerCase();
  if (s === '') return null;
  if (s in NAMED) return NAMED[s]();
  const m = /^(ngon|star|poly)\((.*)\)$/.exec(s);
  if (!m) return undefined;
  const args = m[2].split(',').map((a) => a.trim());
  if (m[1] === 'ngon') {
    const n = num(args[0]);
    const rot = args[1] === undefined ? -90 : num(args[1].replace('°', '').replace('deg', ''));
    return args.length <= 2 && Number.isInteger(n) && between(n, 3, 24) && Number.isFinite(rot) ? ngon(n, rad(rot)) : undefined;
  }
  if (m[1] === 'star') {
    const n = num(args[0]);
    const inner = args[1] === undefined ? 0.5 : num(args[1]);
    return args.length <= 2 && Number.isInteger(n) && between(n, 3, 24) && between(inner, 0.2, 0.9) ? star(n, inner) : undefined;
  }
  const pts = args.map((a) => a.split(/\s+/).map(num));
  const ok = pts.length >= 3 && pts.length <= 64 && pts.every((p) => p.length === 2 && p.every((v) => between(v, -2, 2)));
  return ok ? pts : undefined;
}
