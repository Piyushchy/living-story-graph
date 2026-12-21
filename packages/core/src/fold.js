import './kinds/index.js';
import { kind } from './kinds/registry.js';
import { cmp } from './cursor.js';

export const emptyState = () => ({ seen: {}, status: {}, relations: [], parentOf: {}, cloneOf: {}, locatedAt: {}, vis: {}, facts: {} });

// The world as of `cursor`: apply every prepared event at or before it, in order.
// `events` must come out of prepare() so they are already sorted.
export function fold(events, cursor) {
  const s = emptyState();
  for (const e of events) {
    if (cmp(e.at, cursor) > 0) break;
    kind(e.kind)?.apply(s, e);
  }
  return s;
}
