import { seed } from './seed.js';
import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from 'd3-force';
import { draw } from './draw.js';
import { toWorld, hit } from './view.js';
import { step, reduced, dimTarget, fadeTarget } from './motion.js';

const keyOf = (l) => `${l.a}|${l.b}|${l.kind}`;

// Canvas graph engine. No React in here: React hands it a model and gets clicks back.
// Node positions live in the simulation, never in React state.
export function createEngine(canvas, getHandlers) {
  const ctx = canvas.getContext('2d');
  const view = { x: 0, y: 0, k: 1.08 };
  const model = { background:getComputedStyle(canvas).getPropertyValue('--bg').trim(), nodes: [], links: [], dangling: [], marks: [], leaving: null, hasFocus: false, focusCount: 0 };
  let w = 0, h = 0, dpr = 1, hover = null, selected = null, drag = null, raf = 0, last = 0;
  canvas.lsg = { model, view }; // read-only peek for browser tests

  const render = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, w, h, view, model, hover, selected);
  };
  const sim = forceSimulation(model.nodes)
    .force('link', forceLink([]).id((d) => d.id).distance(133).strength(0.45))
    .force('charge', forceManyBody().strength(-300))
    .force('collide', forceCollide().radius((d) => d.r + (d.family ? 42 : 30)))
    .force('x', forceX().strength(0.025))
    .force('y', forceY().strength(0.095))
    .on('tick', () => {
      // Leave space for captions and the expansion button until the author pans or zooms.
      if (w > 250 && h > 180 && !view.x && !view.y && !drag) {
        const x = (w / 2 - 90) / view.k;
        const y = (h / 2 - 78) / view.k;
        for (const node of model.nodes) {
          node.x = Math.max(-x, Math.min(x, node.x));
          node.y = Math.max(-y, Math.min(y, node.y));
        }
      }
      render();
    });

  // animation loop: runs only while something is still moving
  const active = () => {
    const ids=new Set([hover,selected].filter(Boolean));
    const family=model.nodes.find(n => n.id===selected)?.family;
    if (family) for (const n of model.nodes) if (n.family===family) ids.add(n.id);
    return ids;
  };
  function loop(now) {
    const moving = step(model, Math.max(0, Math.min(0.05, (now - last) / 1000)), active(), reduced());
    render();
    raf = moving ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  function setModel(g) {
    const snap = reduced();
    const old = new Map(model.nodes.map((n) => [n.id, n]));
    const oldLinks = model.links;
    const start = old.size ? null : seed(g.nodes,g.edges);
    const partner = new Map();
    for (const {a,b} of g.edges) {
      if (old.has(a)) partner.set(b,old.get(a));
      if (old.has(b)) partner.set(a,old.get(b));
    }
    const nodes = g.nodes.map((n) => {
      const prev = old.get(n.id) ?? (() => {
        if (start) return {...start.get(n.id),life:snap ? 1 : 0};
        const near = partner.get(n.id); // a new node starts next to a neighbour and grows out of it
        return { x: (near?.x ?? 0) + (Math.random() - 0.5) * 80, y: (near?.y ?? 0) + (Math.random() - 0.5) * 80, life: snap ? 1 : 0 };
      })();
      return Object.assign(prev, n, { under: g.under[n.id] });
    });
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const before = new Map(oldLinks.map((l) => [keyOf(l), l]));
    model.nodes = nodes;
    model.links = g.edges.filter((e) => byId.has(e.a) && byId.has(e.b)).map((e) => {
      const p = before.get(keyOf(e));
      return { ...e, source: e.a, target: e.b, life: p ? p.life : snap ? 1 : 0, fade: p?.fade };
    });
    model.dangling = g.dangling.map((d) => ({ node: byId.get(d.child), hidden: d.hidden })).filter((d) => d.node);
    model.focusCount = nodes.filter((n) => n.current).length;
    model.quest = model.links.some(l => l.quest);
    model.hasFocus = model.focusCount > 0;

    // what disappeared fades out where it was, instead of vanishing
    const gone = [...old.values()].filter((n) => !byId.has(n.id));
    model.leaving = null;
    if (!snap && gone.length) {
      const ghosts = new Map(gone.map((n) => [n.id, { ...n, focused: false, current:false, loose: false, under: [], dim: 1 }]));
      const pick = (id) => ghosts.get(id) ?? byId.get(id);
      model.leaving = {
        t: 0,
        nodes: [...ghosts.values()],
        links: oldLinks.filter((l) => ghosts.has(l.a) || ghosts.has(l.b)).map((l) => ({ ...l, source: pick(l.a), target: pick(l.b) })),
      };
    }

    sim.nodes(nodes);
    sim.force('link').links(model.links); // resolves link ends to node objects
    // new things start at their dimming level, so they fade in without a flash
    const act = active();
    nodes.forEach((n) => { n.dim ??= dimTarget(model, n, act); });
    model.links.forEach((l) => { l.fade ??= fadeTarget(model, l, act); });
    sim.alpha(0.7).restart();
    kick();
  }

  const point = (ev) => {
    const r = canvas.getBoundingClientRect();
    return { sx: ev.clientX - r.left, sy: ev.clientY - r.top };
  };
  const world = (ev) => {
    const { sx, sy } = point(ev);
    return toWorld(view, w, h, sx, sy);
  };

  canvas.onpointerdown = (ev) => {
    const found = hit(model, world(ev));
    drag = { ...found, ...point(ev), moved: false, v0: { ...view } };
    if (found.node) { found.node.fx = found.node.x; found.node.fy = found.node.y; sim.alphaTarget(0.3).restart(); }
    canvas.setPointerCapture(ev.pointerId);
  };
  canvas.onpointermove = (ev) => {
    if (!drag) {
      const f = hit(model, world(ev));
      const id = f.node?.id ?? null;
      canvas.style.cursor = f.mark || f.node ? 'pointer' : 'grab';
      if (id !== hover) { hover = id; kick(); }
      return;
    }
    const { sx, sy } = point(ev);
    if (Math.hypot(sx - drag.sx, sy - drag.sy) > 3) drag.moved = true;
    if (drag.node && drag.moved) {
      const p = world(ev);
      drag.node.fx = p.x;
      drag.node.fy = p.y;
    } else if (!drag.node && !drag.mark) {
      view.x = drag.v0.x + sx - drag.sx;
      view.y = drag.v0.y + sy - drag.sy;
      render();
    }
  };
  canvas.onpointerup = () => {
    const d = drag;
    drag = null;
    if (!d) return;
    if (d.node) { d.node.fx = null; d.node.fy = null; sim.alphaTarget(0); }
    if (d.moved) return;
    if (d.mark) getHandlers()[d.mark.action === 'collapse' ? 'onCollapse' : 'onExpand']?.(d.mark.ids);
    else getHandlers().onSelect?.(d.node?.id ?? null);
  };
  canvas.onwheel = (ev) => {
    ev.preventDefault();
    const { sx, sy } = point(ev);
    const p = toWorld(view, w, h, sx, sy);
    view.k = Math.min(3, Math.max(0.3, view.k * Math.exp(-ev.deltaY * 0.001)));
    view.x = sx - w / 2 - p.x * view.k;
    view.y = sy - h / 2 - p.y * view.k;
    render();
  };

  const ro = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    sim.alpha(0.35).restart();
    render();
  });
  ro.observe(canvas);

  return {
    setModel,
    setSelected: (id) => { selected = id; kick(); },
    destroy: () => { sim.stop(); cancelAnimationFrame(raf); ro.disconnect(); },
  };
}
