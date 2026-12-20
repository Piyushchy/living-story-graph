import { memoryStore } from './memory.js';

// MONGO_URL set -> MongoDB, otherwise in memory. The driver is only loaded when needed.
export async function openStore({ mongoUrl, mongoDb }) {
  if (!mongoUrl) return memoryStore();
  const { mongoStore } = await import('./mongo.js');
  return mongoStore(mongoUrl, mongoDb);
}
