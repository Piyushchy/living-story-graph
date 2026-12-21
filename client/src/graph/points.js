import { cssKey } from '../style/varsCss.js';

// Resolve against the folded story, so rewinding also rewinds the icon.
export function pointCount(style, facts = {}) {
  const field = style['points-field']?.trim().toLowerCase();
  if (!field) return 0;
  const value = facts[field]?.value;
  if (value == null) return 0;
  const count = Number(style['points-for-'+cssKey(String(value))]);
  return Number.isInteger(count) && count > 0 && count <= 24 ? count : 0;
}

export function drawPoints(ctx,n,r) {
  if (!n.points) return;
  const radius = Math.min(r/4,Math.max(1,Number(n.style['points-size']) || 3));
  ctx.fillStyle = n.style['points-color'] || n.style.label;
  const step = Math.min(0.48,2*Math.PI/n.points);
  for (let i=0;i<n.points;i++) {
    const angle = (i-(n.points-1)/2)*step;
    ctx.beginPath();
    ctx.arc(n.x+Math.sin(angle)*(r+13),n.y-Math.cos(angle)*(r+13),radius,0,Math.PI*2);
    ctx.fill();
  }
}
