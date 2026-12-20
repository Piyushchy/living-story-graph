import { config } from './config.js';
import { openStore } from './store/index.js';
import { seed } from './seed.js';
import { createApp } from './app.js';

const store = await openStore(config);
if (config.seed && (await store.count('entities')) === 0) {
  await seed(store, config.seedDir);
  console.log(`seeded the sample story from ${config.seedDir}`);
}

const server = createApp(store, config).listen(config.port, () =>
  console.log(`lsg on :${config.port} (${config.mongoUrl ? 'mongodb' : 'in-memory store'})`),
);

// stop cleanly on docker stop
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => server.close(async () => { await store.close(); process.exit(0); }));
}
