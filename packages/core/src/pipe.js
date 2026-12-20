// pipe(f, g, h)(x) === h(g(f(x)))
export const pipe = (...fns) => (x) => fns.reduce((v, f) => f(v), x);
