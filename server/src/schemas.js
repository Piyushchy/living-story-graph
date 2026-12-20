// One validator per collection. Each returns an error message, or null when fine.
// They check shape only; meaning (does this entity exist?) is the story's business.
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isPos = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger) && p[0] >= 1 && p[1] >= 1;
const strList = (v) => v === undefined || (Array.isArray(v) && v.every(isStr));

export const schemas = {
  entities: (d) =>
    (!isStr(d.name) && 'name is required') ||
    (!isStr(d.type) && 'type is required') ||
    (!strList(d.flags) && 'flags must be a list of strings') ||
    null,

  types: (d) =>
    (!isStr(d.name) && 'name is required') ||
    (d.vis !== undefined && !['pin', 'auto'].includes(d.vis) && 'vis must be pin or auto') ||
    (d.vars !== undefined && (typeof d.vars !== 'object' || d.vars === null) && 'vars must be an object') ||
    null,

  aliases: (d) =>
    (!isStr(d.entity) && 'entity is required') ||
    (!isStr(d.text) && 'text is required') ||
    (!isPos(d.from) && 'from must be [chapter, n]') ||
    (d.to !== undefined && !isPos(d.to) && 'to must be [chapter, n]') ||
    null,

  events: (d) =>
    (!isPos(d.at) && 'at must be [chapter, n]') ||
    (!isStr(d.kind) && 'kind is required') ||
    (!strList(d.entities) && 'entities must be a list of ids') ||
    (d.emits !== undefined && !Array.isArray(d.emits) && 'emits must be a list') ||
    null,
};
