// Talks to the server. Never throws: with no server (the single-file demo, or the
// server is down) it just reports { ok: false } and the client keeps working on its own copy.
const BASE = import.meta.env.VITE_API ?? '/api';

// A page opened straight from disk (the single-file demo) has no server behind /api.
export const canReachServer = () => BASE.startsWith('http') || location.protocol !== 'file:';

export async function api(method, path, body) {
  if (!canReachServer()) return { ok: false, status: 0 };
  try {
    const res = await fetch(BASE + path, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: res.status === 204 ? null : await res.json() };
  } catch {
    return { ok: false, status: 0 };
  }
}

// Run fn after `ms` of quiet; a newer call with the same key replaces the pending one.
// Keeps typing in a text box from sending one request per keystroke.
const timers = new Map();
export function later(key, fn, ms = 400) {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(fn, ms));
}

// Drop a pending save. Needed when the thing was deleted meanwhile: a late save would bring it back.
export const cancel = (key) => clearTimeout(timers.get(key));

// Saves run one after another, in the order they were made: a chapter must exist
// on the server before its text is edited or it is moved.
let tail = Promise.resolve();
export function serial(fn) {
  const run = tail.then(fn);
  tail = run.catch(() => {});
  return run;
}
