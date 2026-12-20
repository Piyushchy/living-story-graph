// Variables added in the GUI live in types[type].vars[scope][key].
// scope '' = the type itself, 'dead' = .is-dead. Each becomes one scoped rule,
// so a GUI edit can only ever touch the type (and state) it was made on.
export const cssKey = (s) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

export const varsCss = (types) =>
  Object.entries(types)
    .flatMap(([id, t]) =>
      Object.entries(t.vars ?? {}).map(([scope, vars]) => {
        const body = Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';');
        return body ? `.t-${id}${scope ? `.is-${scope}` : ''}{${body}}` : '';
      }),
    )
    .join('\n');
