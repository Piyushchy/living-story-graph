import { fileURLToPath } from 'node:url';

// All settings come from the environment, so Docker only needs env vars.
export const config = {
  port: Number(process.env.PORT ?? 3001),
  mongoUrl: process.env.MONGO_URL ?? '', // empty = in-memory store (data is lost on restart)
  mongoDb: process.env.MONGO_DB ?? 'lsg',
  seedDir: process.env.SEED_DIR ?? fileURLToPath(new URL('../../data', import.meta.url)),
  seed: process.env.SEED !== '0', // fill an empty database with the sample story
  staticDir: process.env.STATIC_DIR ?? '', // serve the built client from here
};
