// Offset the temporary arrow so an existing relationship remains legible.
export function curve(s,t,k) {
  const x=t.x-s.x,y=t.y-s.y;
  const bow=-4*k*(1-k)*Math.min(.48,48/(Math.hypot(x,y)||1));
  return [s.x+x*k-y*bow,s.y+y*k+x*bow];
}
export function drawQuest(ctx,s,t,progress) {
  ctx.save();
  ctx.setLineDash([]);
  ctx.lineWidth=2.4;
  ctx.beginPath();
  const end=progress*(1-Math.min(.3,(t.r+6)/(Math.hypot(t.x-s.x,t.y-s.y)*1.8||1)));
  for(let i=0;i<=30;i++) ctx.lineTo(...curve(s,t,end*i/30));
  ctx.stroke();
  const [x,y]=curve(s,t,end), [a,b]=curve(s,t,end-.03);
  ctx.translate(x,y);
  ctx.rotate(Math.atan2(y-b,x-a));
  ctx.fillStyle=ctx.strokeStyle;
  ctx.beginPath();
  ctx.moveTo(0,0); ctx.lineTo(-10,5); ctx.lineTo(-10,-5); ctx.fill();
  ctx.restore();
}
