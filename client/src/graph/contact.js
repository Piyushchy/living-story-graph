// A direction describes what the person at the tail knows about the other.
export function segments({forward,reverse}={}) {
  if (!forward && !reverse) return [];
  const both = forward && reverse;
  const parts = [];
  const add = (start,end,kind) => parts.push({start,end,dotted:kind !== 'met',arrow:kind !== 'mention'});
  if (forward) add(both ? .5 : 0,1,forward);
  if (reverse) add(both ? .5 : 1,0,reverse);
  return parts;
}

export function drawContact(ctx,s,t,parts,progress) {
  const dx=t.x-s.x, dy=t.y-s.y;
  const length=Math.hypot(dx,dy);
  if (length <= s.r+t.r+10) return;
  ctx.save();
  ctx.translate(s.x,s.y);
  ctx.rotate(Math.atan2(dy,dx));
  ctx.fillStyle=ctx.strokeStyle;
  ctx.lineCap='round';
  for (const {start,end,dotted,arrow} of parts) {
    const direction=end===1 ? 1 : -1;
    const from=start===.5 ? length/2 : start===0 ? s.r+2 : length-t.r-2;
    const to=end===1 ? length-t.r-4 : s.r+4;
    const tip=from+(to-from)*progress;
    ctx.setLineDash(dotted ? [1,5] : []);
    ctx.beginPath();
    ctx.moveTo(from,0);
    ctx.lineTo(tip,0);
    ctx.stroke();
    if (arrow && progress>.1) {
      ctx.beginPath();
      ctx.moveTo(tip,0);
      ctx.lineTo(tip-direction*10,-5);
      ctx.lineTo(tip-direction*10,5);
      ctx.fill();
    }
  }
  ctx.restore();
}
