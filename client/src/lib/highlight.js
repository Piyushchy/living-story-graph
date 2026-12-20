// Split chapter text into plain and marked segments. Events store a short quote rather
// than offsets, so edits to the chapter do not break the links: the quote is searched again.
export function highlight(text, items) {
  const spans = items
    .map(({ quote, ...rest }) => ({ ...rest, start: text.indexOf(quote), len: quote.length }))
    .filter((s) => s.start >= 0)
    .sort((a, b) => a.start - b.start || Number(!!b.current) - Number(!!a.current));
  const out = [];
  let at = 0;
  for (const s of spans) {
    if (s.start < at) continue;
    if (s.start > at) out.push({ text: text.slice(at, s.start) });
    const { start, len, ...rest } = s; // whatever else the caller attached (at, current...) comes back on the segment
    out.push({ text: text.slice(start, start + len), mark: true, ...rest });
    at = s.start + s.len;
  }
  out.push({ text: text.slice(at) });
  return out;
}
