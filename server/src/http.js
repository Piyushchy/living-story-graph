// Small shared HTTP helpers.
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const bad = (msg) => new HttpError(400, msg);

// Express 4 does not catch rejected promises; this does.
export const route = (fn) => (req, res, next) => fn(req, res, next).catch(next);

export const notFound = (_req, res) => res.status(404).json({ error: 'no such route' });

// eslint-disable-next-line no-unused-vars
export const errors = (err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'too large' });
  console.error(err);
  return res.status(500).json({ error: 'server error' });
};
