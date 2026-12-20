// A short random id that works without a secure context (crypto.randomUUID does not).
export const rid = (prefix) => prefix + Math.random().toString(36).slice(2, 10);
