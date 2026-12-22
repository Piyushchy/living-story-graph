import { shapePath } from './shapes.js';
import { inView } from './view.js';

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
  ctx.lineTo(t.x, t.y);
  ctx.setLineDash(dash ? [dash, dash] : []);
  ctx.strokeStyle = st.stroke;
  ctx.lineWidth = num(st.width, 1.5);
  ctx.stroke();
  ctx.setLineDash([]);
  const mx = (s.x + t.x) / 2;
  const my = (s.y + t.y) / 2;
  if (e.hidden?.length) return mark(ctx, model, mx, my, `⋯${e.hidden.length}`, e.hidden, 'expand', k);
  // labels only when they will not clutter: few highlighted nodes, or the line is hovered/selected
  const touched = active.has(s.id) || active.has(t.id);
  if (e.label && k > 0.9 && (touched || (model.focusCount <= 6 && s.focused && t.focused))) {
    ctx.fillStyle = st.label;
    ctx.font = '10px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(e.label, mx, my - 3);
  }
}

// k scales and fades the node in or out; n.dim fades it when it is not in focus.
function drawNode(ctx, n, k, selected) {
  const st = n.style;
  const r = n.r * (0.55 + 0.45 * k);
  ctx.globalAlpha = num(st.alpha, 1) * (n.dim ?? 1) * k;
  if (n.focused) {
    ctx.beginPath();
    ctx.arc(n.x, n.y, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.shadowColor = st.fill;
  ctx.shadowBlur = num(st.glow, 0);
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
  ctx.font = '11px system-ui';
  ctx.fillText(n.name, n.x, n.y + r + 6);
  if (n.hint) { // same-named things: the second line says which one this is
    ctx.globalAlpha *= 0.7;
    ctx.font = '9.5px system-ui';
    ctx.fillText(n.hint, n.x, n.y + r + 19);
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
    out.nodes.forEach((n) => drawNode(ctx, n, 1 - out.t, null));
  }
  const seen = inView(view, w, h); // what is off screen is not drawn
  const onScreen = (n) => seen(n.x - n.r, n.y - n.r, n.x + n.r, n.y + n.r);
  model.links.forEach((e) => {
    const { source: s, target: t } = e;
    if (seen(Math.min(s.x, t.x), Math.min(s.y, t.y), Math.max(s.x, t.x), Math.max(s.y, t.y)))
      drawEdge(ctx, model, e, ease(Math.min(s.life, t.life, e.life)), active);
  });
  model.nodes.forEach((n) => onScreen(n) && drawNode(ctx, n, ease(n.life), selected));

  // marks go last so they sit on top of everything
  model.nodes.filter(onScreen).forEach((n) => {
    const a = ease(n.life);
    if (n.under?.length) mark(ctx, model, n.x + n.r + 4, n.y - n.r - 4, `+${n.under.length}`, n.under, 'expand', a);
    if (n.loose) mark(ctx, model, n.x - n.r - 4, n.y - n.r - 4, '−', [n.id], 'collapse', a);
  });
  model.dangling.filter(({ node }) => onScreen(node)).forEach(({ node, hidden }) =>
    mark(ctx, model, node.x, node.y - node.r - 18, `⋯${hidden.length}`, hidden, 'expand', ease(node.life)));
  ctx.restore();
}
