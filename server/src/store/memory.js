// A store is: all(col), get(col,id), put(col,doc), del(col,id), count(col), close().
// Documents have a string `id`. `all` returns them in the order they were first stored,
// which matters (it is the story order used for "#1, #2" labels).
const copy = (x) => structuredClone(x);

export function memoryStore() {
  const cols = new Map();
  const col = (name) => cols.get(name) ?? cols.set(name, new Map()).get(name);
  return {
    async all(c) { return [...col(c).values()].map(copy); },
    async get(c, id) { const d = col(c).get(id); return d ? copy(d) : null; },
    async put(c, doc) { col(c).set(doc.id, copy(doc)); return doc; }, // Map keeps the first-insert position
    async del(c, id) { return col(c).delete(id); },
    async count(c) { return col(c).size; },
    async close() {},
  };
}
