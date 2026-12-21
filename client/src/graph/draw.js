import { curve, drawQuest } from './questLine.js';
import { drawContact } from './contact.js';
import { drawPoints } from './points.js';
import { shapePath } from './shapes.js';

const num = (v, d) => (v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);
export const ease = (t) => 1 - (1 - t) ** 3; // ease-out cubic

// A small clickable bubble: "⋯2" / "+3" open things, "−" closes them. Its place is
// recorded so the engine can hit-test it. `action` tells the engine what a click means.
function mark(ctx, model, x, y, text, ids, action = 'expand', alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#2b2b38';
  ctx.fill();
  ctx.strokeStyle = action === 'collapse' ? '#e0a040' : '#8b7bff';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([]);
  ctx.stroke();
  ctx.fillStyle = '#e8e8ee';
  ctx.font = '600 11px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  if (alpha > 0.6) model.marks.push({ x, y, r: 11, ids, action });
}

// k = 0..1 visibility from the enter/leave animation; e.fade = dimming from focus.
function drawEdge(ctx, model, e, k, active) {
  const { source: s, target: t, style: st } = e;
  const dash = num(st.dash, 0);
  ctx.globalAlpha = (e.fade ?? 1) * k;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  const progress = e.life ** 2 * (3 - 2 * e.life);
  ctx.lineTo(s.x + (t.x-s.x)*progress, s.y + (t.y-s.y)*progress);
  ctx.setLineDash(dash ? [dash, dash] : []);
  ctx.strokeStyle = st.stroke;
  if (s.current && t.current) {
    ctx.shadowBlur = 9;
    ctx.shadowColor = st.stroke;
  }
  ctx.lineWidth = num(st.width, 1.5) * (s.current && t.current ? 1.8 : 1);
  if (e.quest && e.parallel) drawQuest(ctx,s,t,progress);
  else if (e.quest) drawContact(ctx,s,t,[{start:0,end:1,arrow:true}],progress);
  else if (e.parts?.length) drawContact(ctx,s,t,e.parts,progress);
  else ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  if (progress < 0.85) return;
  const [mx,my] = e.quest && e.parallel ? curve(s,t,.5) : [(s.x+t.x)/2,(s.y+t.y)/2];
  if (e.hidden?.length) return mark(ctx, model, mx, my, `⋯${e.hidden.length}`, e.hidden, 'expand', k);
  // labels only when they will not clutter: few highlighted nodes, or the line is hovered/selected
  const touched = active.has(s.id) || active.has(t.id);
  if (e.label && k > 0.9 && (e.quest || touched || (!model.quest && model.nodes.length <= 8) || (model.focusCount <= 6 && s.current && t.current && !model.quest))) {
    ctx.globalAlpha = Math.max(ctx.globalAlpha,0.78*k);
    ctx.fillStyle = st.label;
    ctx.font = '11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = model.background;
    ctx.lineWidth = 4;
    ctx.strokeText(e.label,mx,my-3);
    ctx.fillText(e.label, mx, my - 3);
  }
}

// k scales and fades the node in or out; n.dim fades it when it is not in focus.
function drawNode(ctx, n, k, selected, background) {
  const st = n.style;
  const r = n.r * (0.55 + 0.45 * k);
  ctx.globalAlpha = num(st.alpha, 1) * (n.dim ?? 1) * k;
  if (n.continuing) {
    ctx.beginPath();
    ctx.arc(n.x,n.y,r+7,0,Math.PI*2);
    ctx.setLineDash([3,4]);
    ctx.strokeStyle='#79e4c7';
    ctx.lineWidth=1.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (n.current) {
    ctx.beginPath();
    ctx.arc(n.x, n.y, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.shadowColor = st.fill;
  ctx.shadowBlur = num(st.glow, 0) + (n.current ? 16 : 0);
  shapePath(ctx, st.shape, n.x, n.y, r);
  ctx.fillStyle = st.fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = st.ring;
  ctx.lineWidth = 3;
  const dash = String(st.dash).split(/[\s,]+/).map(Number).filter((d) => d > 0);
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
  drawPoints(ctx,n,r);
  if (n.status.roles?.length > 1) {
    ctx.beginPath();
    ctx.arc(n.x,n.y,r+4,0,Math.PI*2);
    ctx.strokeStyle = '#b299ff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (n.disposable || n.status.identity === 'unknown') {
    ctx.fillStyle = '#11131c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 14px system-ui';
    ctx.fillText(n.disposable ? '◇' : '?', n.x,n.y);
  }
  if (n.id === selected) {
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(n.x, n.y, r + 12, 0, Math.PI * 2);
    ctx.strokeStyle = '#8b7bff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = st.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = n.current ? 'bold 12px system-ui' : '11px system-ui';
  ctx.strokeStyle = background;
  ctx.lineWidth = 3;
  ctx.strokeText(n.name, n.x, n.y + r + 6);
  ctx.fillText(n.name, n.x, n.y + r + 6);
  if (n.lineage) {
    ctx.fillStyle=n.clone.label;
    ctx.font='600 10px system-ui';
    ctx.strokeText(n.lineage,n.x,n.y+r+21);
    ctx.fillText(n.lineage,n.x,n.y+r+21);
  }
  if (n.hint) { // same-named things: the second line says which one this is
    ctx.globalAlpha *= 0.7;
    ctx.font = '9.5px system-ui';
    ctx.fillText(n.hint, n.x, n.y + r + (n.lineage ? 34 : 19));
  }
}

export function draw(ctx, w, h, view, model, hover, selected) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2 + view.x, h / 2 + view.y);
  ctx.scale(view.k, view.k);
  model.marks = [];
  const active = new Set([hover, selected].filter(Boolean));

  const out = model.leaving; // things that just left: fade them out instead of popping
  if (out) {
    out.links.forEach((e) => drawEdge(ctx, model, e, 1 - out.t, new Set()));
    out.nodes.forEach((n) => drawNode(ctx, n, 1 - out.t, null,model.background));
  }
  model.links.forEach((e) => drawEdge(ctx, model, e, ease(Math.min(e.source.life, e.target.life, e.life)), active));
  model.nodes.forEach((n) => drawNode(ctx, n, ease(n.life), selected,model.background));

  // marks go last so they sit on top of everything
  model.nodes.forEach((n) => {
    const a = ease(n.life);
    if (n.under?.length) mark(ctx, model, n.x + n.r + 4, n.y - n.r - 4, `+${n.under.length}`, n.under, 'expand', a);
    if (n.loose) mark(ctx, model, n.x - n.r - 4, n.y - n.r - 4, '−', [n.id], 'collapse', a);
  });
  model.dangling.forEach(({ node, hidden }) =>
    mark(ctx, model, node.x, node.y - node.r - 18, `⋯${hidden.length}`, hidden, 'expand', ease(node.life)));
  ctx.restore();
}
