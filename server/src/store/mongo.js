import { MongoClient } from 'mongodb';

// Same interface as memory.js. Documents are stored with _id = id, plus a _seq that keeps
// first-insert order; both are stripped on the way out.
const strip = ({ _id, _seq, ...doc }) => doc;

export async function mongoStore(url, dbName) {
  const client = await MongoClient.connect(url);
  const db = client.db(dbName);
  let n = 0;
  const seq = () => Date.now() * 1000 + (n++ % 1000);
  return {
    async all(c) { return (await db.collection(c).find().sort({ _seq: 1 }).toArray()).map(strip); },
    async get(c, id) { const d = await db.collection(c).findOne({ _id: id }); return d ? strip(d) : null; },
    async put(c, doc) {
      const old = await db.collection(c).findOne({ _id: doc.id }, { projection: { _seq: 1 } });
      await db.collection(c).replaceOne({ _id: doc.id }, { ...doc, _seq: old?._seq ?? seq() }, { upsert: true });
      return doc;
    },
    async del(c, id) { return (await db.collection(c).deleteOne({ _id: id })).deletedCount > 0; },
    async count(c) { return db.collection(c).countDocuments(); },
    async close() { await client.close(); },
  };
}
