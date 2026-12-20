// Split pasted markdown into chapters. A chapter starts at a heading ("# Title", "## Title")
// or at a line like "Chapter 12: The Inn" / "Prologue". The heading becomes the title and is
// not repeated in the text. With no headings the whole paste is one chapter.
const HEADING = /^#{1,3}\s+(.+?)\s*#*\s*$/;
const CHAPTER = /^(chapter|prologue|epilogue|interlude)\b.{0,70}$/i;

const titleOf = (line) => HEADING.exec(line)?.[1] ?? (CHAPTER.test(line.trim()) ? line.trim() : null);

// The heading a chapter's text opens with, if it opens with one ("# The Inn", "Chapter 12: Rain").
// Only the first non-empty line is looked at, so this is cheap enough to run on every chapter.
export function headingOf(text) {
  const first = text.slice(0, 300).split('\n').find((l) => l.trim());
  return first ? titleOf(first) : null;
}

// What to call a chapter in lists: its title, unless that is still the placeholder "Chapter N"
// and the text opens with a heading of its own.
export const chapterLabel = (c) => (/^Chapter \d+$/.test(c.title) ? headingOf(c.text) : null) ?? c.title;

export function splitNovel(src) {
  const parts = [{ title: null, lines: [] }];
  for (const line of src.replace(/\r\n?/g, '\n').split('\n')) {
    const title = titleOf(line);
    if (title) parts.push({ title, lines: [] });
    else parts[parts.length - 1].lines.push(line);
  }
  return parts
    .map((p) => ({ title: p.title, text: p.lines.join('\n').replace(/^\n+/, '').trimEnd() }))
    .filter((p) => p.text !== '') // a heading with nothing under it (a part title) is dropped
    .map((p, i) => ({ title: p.title ?? `Chapter ${i + 1}`, text: p.text }));
}
