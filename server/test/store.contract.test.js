import test from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../src/store/memory.js';

// Every store must behave the same. This runs against the in-memory store always,
// and against real MongoDB too when MONGO_URL is set:
//   MONGO_URL=mongodb://localhost:27017 npm test
const makers = { memory: async () => memoryStore() };
if (process.env.MONGO_URL) {
  const { mongoStore } = await import('../src/store/mongo.js');
  makers.mongo = () => mongoStore(process.env.MONGO_URL, `lsg_test_${process.pid}`);
}

for (const [name, make] of Object.entries(makers)) {
  test(`store contract: ${name}`, async (t) => {
    const s = await make();
    const col = `c${Date.now()}`;
    t.after(async () => { for (const d of await s.all(col)) await s.del(col, d.id); await s.close(); });

    await t.test('put then get returns the document, without internal fields', async () => {
      await s.put(col, { id: 'a', n: 1, list: [1, 2] });
      assert.deepEqual(await s.get(col, 'a'), { id: 'a', n: 1, list: [1, 2] });
    });
    await t.test('get of a missing id is null', async () => assert.equal(await s.get(col, 'zzz'), null));
    await t.test('put on an existing id replaces it, and keeps its place in the order', async () => {
      await s.put(col, { id: 'b', n: 2 });
      await s.put(col, { id: 'c', n: 3 });
      await s.put(col, { id: 'a', replaced: true });
      assert.deepEqual((await s.all(col)).map((d) => d.id), ['a', 'b', 'c']);
      assert.deepEqual(await s.get(col, 'a'), { id: 'a', replaced: true });
    });
    await t.test('count and del', async () => {
      assert.equal(await s.count(col), 3);
      assert.equal(await s.del(col, 'b'), true);
      assert.equal(await s.del(col, 'b'), false);
      assert.equal(await s.count(col), 2);
    });
    await t.test('stored documents are copies', async () => {
      const doc = { id: 'k', inner: { x: 1 } };
      await s.put(col, doc);
      doc.inner.x = 99;
      assert.equal((await s.get(col, 'k')).inner.x, 1);
    });
  });
}
