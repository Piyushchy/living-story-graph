// CSS -> canvas bridge. Put the class names on a hidden probe element, then read the
// custom properties it resolves to. Because variables are scoped by class, two types
// can use the same variable name without affecting each other.
let probe;

export function readStyle(classes, defaults, extra = []) {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.display = 'none'; // custom properties still resolve on display:none
    document.body.appendChild(probe);
  }
  probe.className = classes;
  const cs = getComputedStyle(probe);
  const out = {};
  for (const key of [...Object.keys(defaults), ...extra]) {
    out[key] = cs.getPropertyValue(`--${key}`).trim() || defaults[key] || '';
  }
  return out;
}
