// Events find their line again by searching for its quote (so editing a chapter does not
// break links). That only works if the quote's first occurrence is the one the reader chose.

// A selection text.slice(start, end) -> { start, quote }, trimmed; if the same words occur
// earlier in the chapter, grow the quote to the left (word by word) until it is unique-first.
export function quoteAt(text, start, end) {
  let s = start;
  let e = end;
  while (s < e && /\s/.test(text[s])) s++;
  while (e > s && /\s/.test(text[e - 1])) e--;
  if (s >= e) return null;
  let from = s;
  while (text.indexOf(text.slice(from, e)) < from && from > 0 && s - from < 80) {
    from--;
    while (from > 0 && !/\s/.test(text[from - 1])) from--;
  }
  if (text.indexOf(text.slice(from, e)) !== from) from = s; // could not make it unique: keep what was chosen
  return { start: from, quote: text.slice(from, e) };
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Ids of the entities whose name or an alias appears in `text` (whole words, any case).
// Powers "found in the text" suggestions. Equal names return all candidates: the caller disambiguates.
export function mentionedIn({ text, entities, aliases = [] }) {
  const hit = (name) => name.trim().length > 1 && new RegExp(`(^|[^\\p{L}\\p{N}])${esc(name.trim())}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
  return entities
    .filter((e) => hit(e.name) || aliases.some((a) => a.entity === e.id && hit(a.text)))
    .map((e) => e.id);
}
