// Lines written as "Label: value" (status panels, character sheets) are facts, not new characters.
// Plain heuristics, deliberately cautious: a wrong guess costs one click to ignore.

const LABEL = /^\s*(\p{Lu}[\p{L}'-]*(?:\s+[\p{L}'-]+){0,3})\s*[:=]\s*(\S.*?)\s*$/u; // up to 4 words, capitalised
const PRONOUN = /^(he|she|it|they|we|i|you|the|a|an|this|that|then|and|but)$/i; // "He said: ..." is speech, not a label

// "Age: 23" -> { field: 'Age', value: '23' }, else null. A label that is the name of someone the story knows
// ("Mary: Hello") is a speaker, so it is not a field.
export function fieldOf(quote, { entities = [], aliases = [] } = {}) {
  const m = LABEL.exec(quote);
  if (!m || PRONOUN.test(m[1].split(/\s+/)[0])) return null;
  const known = [...entities.map((e) => e.name), ...aliases.map((a) => a.text)];
  if (known.some((n) => n.toLowerCase() === m[1].toLowerCase())) return null;
  return { field: m[1].trim(), value: m[2] };
}

// Is this shaped like a name (a person, a place, a thing)? Not a sentence, not "Label: value".
export const nameLike = (words) => words.length <= 40 && words.trim().split(/\s+/).length <= 4 && !/[:=,;!?]/.test(words);
