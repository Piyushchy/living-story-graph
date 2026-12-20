import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const json = async (dir, file) => JSON.parse(await readFile(join(dir, file), 'utf8'));

// Fill an empty store from the fixture files (data/*.json and data/chapters/chN.md).
export async function seed(store, dir) {
  const types = await json(dir, 'types.json');
  for (const [id, t] of Object.entries(types)) await store.put('types', { id, ...t });
  for (const e of await json(dir, 'entities.json')) await store.put('entities', e);
  for (const [i, a] of (await json(dir, 'aliases.json')).entries()) await store.put('aliases', { id: `a${i + 1}`, ...a });
  for (const e of await json(dir, 'events.json')) await store.put('events', e);

  const files = (await readdir(join(dir, 'chapters'))).filter((f) => /^ch\d+\.md$/.test(f));
  files.sort((a, b) => parseInt(a.slice(2), 10) - parseInt(b.slice(2), 10));
  for (const [i, f] of files.entries()) {
    const text = await readFile(join(dir, 'chapters', f), 'utf8');
    await store.put('chapters', { id: `c-${i + 1}`, no: i + 1, title: `Chapter ${i + 1}`, text });
  }
}
