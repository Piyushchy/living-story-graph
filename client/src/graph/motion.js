// Motion rules in one place. All durations are in seconds; everything snaps when the
// user prefers reduced motion.
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ENTER = 0.55; // a new node/line scales and fades in
export const LEAVE = 0.2; // a removed one fades out
const SMOOTH = 12; // dimming / un-dimming speed (higher = snappier)

const DIM = 0.66; // alpha of a node outside the focus
const FADE = 0.62; // alpha of a line outside the focus

export const dimTarget = (model, n, active) => (!model.hasFocus || n.current || active.has(n.id) ? 1 : DIM);
export const fadeTarget = (model, l, active) =>
  !model.hasFocus || (l.source.current && l.target.current) || active.has(l.source.id) || active.has(l.target.id) ? 1 : l.source.current || l.target.current ? 0.88 : FADE;

// Move `cur` toward `target` exponentially. Returns [next, stillMoving].
export const toward = (cur, target, dt, snap) => {
  if (snap || Math.abs(target - cur) < 0.005) return [target, false];
  return [cur + (target - cur) * (1 - Math.exp(-dt * SMOOTH)), true];
};

// Advance one frame of animation for everything in `model`. Returns true while anything is still moving.
export function step(model, dt, active, snap) {
  let moving = false;
  const grow = (o) => {
    if (o.life >= 1) return;
    o.life = snap ? 1 : Math.min(1, o.life + dt / ENTER);
    moving = true;
  };
  for (const n of model.nodes) {
    grow(n);
    let m;
    [n.dim, m] = toward(n.dim, dimTarget(model, n, active), dt, snap);
    moving ||= m;
  }
  for (const l of model.links) {
    grow(l);
    let m;
    [l.fade, m] = toward(l.fade, fadeTarget(model, l, active), dt, snap);
    moving ||= m;
  }
  const out = model.leaving;
  if (out) {
    out.t = snap ? 1 : Math.min(1, out.t + dt / LEAVE);
    if (out.t >= 1) model.leaving = null;
    else moving = true;
  }
  return moving;
}
