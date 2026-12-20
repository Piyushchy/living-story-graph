import { isPrimary } from './cursor.js';

// A link remembers its line by the words (`quote`), found again with indexOf. These two
// functions keep that working while the author types, and answer "which line is the caret in?".

// The span of old text that an edit replaced: [from, oldEnd) became [from, newEnd).
function edited(oldText, newText) {
  const max = Math.min(oldText.length, newText.length);
  let from = 0;
  while (from < max && oldText[from] === newText[from]) from++;
  let tail = 0;
  while (tail < max - from && oldText[oldText.length - 1 - tail] === newText[newText.length - 1 - tail]) tail++;
  return { from, oldEnd: oldText.length - tail, newEnd: newText.length - tail };
}

// Quotes of a chapter's events after its text changed from oldText to newText.
//   edit outside a quote            -> unchanged
//   edit inside a quote             -> the quote takes the edit (typing in a linked line keeps it linked)
//   edit cuts into one end          -> the part that survived
//   edit replaces exactly the quote -> the new words (rewriting a linked sentence keeps it linked)
//   edit swallows the quote and more -> unchanged (the link stays, its mark is gone until the words return)
// Returns only the events that changed (new objects); the input is not touched.
export function reanchor(events, chapter, oldText, newText) {
  if (oldText === newText) return [];
  const { from, oldEnd, newEnd } = edited(oldText, newText);
  const out = [];
  for (const e of events) {
    if (!isPrimary(e) || !e.quote || e.at?.[0] !== chapter) continue;
    const qs = oldText.indexOf(e.quote);
    if (qs < 0) continue;
    const qe = qs + e.quote.length;
    const insertion = from === oldEnd;
    let quote = null;
    if (oldEnd <= qs || from >= qe || (insertion && (from <= qs || from >= qe))) continue; // outside (or touching an end)
    if (from >= qs && oldEnd <= qe) quote = newText.slice(qs, qe + (newEnd - oldEnd)); // inside
    else if (from < qs && oldEnd < qe) quote = newText.slice(newEnd, newEnd + (qe - oldEnd)).trim(); // cut the front
    else if (from > qs && oldEnd >= qe) quote = newText.slice(qs, from).trim(); // cut the back
    if (quote && quote.trim() && quote !== e.quote) out.push({ ...e, quote });
  }
  return out;
}

// The linked line the selection (start..end, equal for a caret) is in or touches: the smallest
// quote that contains the caret, or the one a selection overlaps most. null if none.
export function lineAt(events, chapter, text, start, end) {
  let best = null;
  for (const e of events) {
    if (!isPrimary(e) || !e.quote || e.at?.[0] !== chapter) continue;
    const qs = text.indexOf(e.quote);
    if (qs < 0) continue;
    const qe = qs + e.quote.length;
    const overlap = Math.min(end, qe) - Math.max(start, qs);
    const hit = start === end ? start >= qs && start <= qe : overlap > 0;
    if (!hit) continue;
    const score = start === end ? qe - qs : -overlap; // caret: smallest quote wins; selection: biggest overlap
    if (!best || score < best.score) best = { event: e, score };
  }
  return best?.event ?? null;
}
