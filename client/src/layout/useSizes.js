import { useState } from 'react';

// Split sizes the user dragged, remembered per split (by its path in the layout tree).
// Browser storage may be unavailable: then sizes simply are not remembered.
const KEY = 'lsg.layout.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* not remembered */ } };

export function useSizes() {
  const [sizes, set] = useState(read);
  // sizes === null puts a split back to its default
  const setSizes = (path, s) => set((all) => {
    const { [path]: _old, ...rest } = all;
    const next = s ? { ...rest, [path]: s } : rest;
    write(next);
    return next;
  });
  return [sizes, setSizes];
}
