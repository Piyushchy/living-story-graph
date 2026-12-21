// Variables added in the GUI live in types[type].vars[scope][key].
// scope '' = the type itself, 'dead' = .is-dead. Each becomes one scoped rule,
// so a GUI edit can only ever touch the type (and state) it was made on.
export const cssKey = (s) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

export const safeValue = (v) => /^[\w#.,% ›+()-]+$/.test(v) && !/url\s*\(/i.test(v);
const token = (s) => /^[a-z0-9_-]+$/i.test(s);

export const varsCss = (types) =>
  Object.entries(types).filter(([type]) => token(type))
    .flatMap(([id, t]) =>
      Object.entries(t.vars ?? {}).filter(([scope]) => !scope || token(scope)).map(([scope, vars]) => {
        const body = Object.entries(vars).filter(([k, v]) => token(k) && safeValue(v)).map(([k, v]) => `--${k}:${v}`).join(';');
        return body ? `.t-${id}${scope ? `.is-${scope}` : ''}{${body}}` : '';
      }),
    )
    .join('\n');
