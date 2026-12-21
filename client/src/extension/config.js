import author from './author.json';

export const config = { ...author };
export function install(data) {
  if (data?.view !== 'author' || typeof data.title !== 'string' || !Array.isArray(data.states) ||
      !data.fields || ![data.states,...Object.values(data.fields)].every((list) =>
        Array.isArray(list) && list.every((v) => typeof v === 'string')) || typeof data.unknownLabel !== 'string')
    throw Error('Expected an author template with title, fields, states and unknownLabel.');
  Object.assign(config, { fields:data.fields, states:data.states, title:data.title, unknownLabel:data.unknownLabel });
}
