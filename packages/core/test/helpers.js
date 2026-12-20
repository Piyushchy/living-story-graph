import { readFileSync } from 'node:fs';
const load = (f) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), 'utf8'));

export const types = load('types.json');
export const entities = load('entities.json');
export const aliases = load('aliases.json');
export const rawEvents = load('events.json');
export const chapter1 = readFileSync(new URL('../../../data/chapters/ch1.md', import.meta.url), 'utf8');
