import { mentionedIn, lastMentioned } from './quote.js';
import { fieldOf } from './field.js';

// Guessing what a selected line is about, so the author confirms instead of filling in forms.
// Plain heuristics, English only, deliberately conservative: a wrong guess costs one click to ignore.

const STARTERS = new Set(('a an the he she it they we i you his her its their our my your this that these those there here then when while ' +
  'after before as but and or so if in on at by for from with without into onto of to up down out over under again once now later soon ' +
  'suddenly finally however still just only even also not no yes what who why how where which').split(' '));

const STATUS = [
  [/\b(died|dies|dead|killed|murdered|slain|perished|executed)\b/i, 'dead'],
  [/\b(woke|awoke|awakened|revived|resurrected|came back to life)\b/i, 'alive'],
  [/\b(fainted|collapsed|passed out|knocked out|unconscious)\b/i, 'unconscious'],
];
const TONE = [
  [/\b(attacked|fought|hated|shouted at|yelled at|betrayed|threatened|killed|murdered|struck|hit)\b/i, 'hostile'],
  [/\b(hugged|thanked|helped|befriended|loved|trusted|saved|greeted|embraced|kissed)\b/i, 'friendly'],
];
const PLACE = /\b(in|at|inside|into|to|from|near|outside)\s+(the\s+|a\s+|an\s+)?([a-z][a-z' -]{1,24}?)(?=[.,;:!?]|\s+(?:and|but|while|when|where|with|as|for|then|to)\b|$)/i;

// "In a small room, in the center of a star, in a system of little renown, ..." is a run of "in X," phrases,
// small to large. Needs two or more joined by commas; a lone "in bed" is not a setting.
const IN = /\b(?:in|inside)\s+(?:the\s+|a\s+|an\s+)?([a-z][a-z' -]{1,40}?)(?=[.,;:!?])/gi;

// A new name's type from its last word ("Midnight Inn" is a place), when the story has that type.
const KIND = [
  ['location', /\b(inn|hall|room|city|town|village|kingdom|castle|forest|house|temple|mountain|river|lake|tower|palace|street|market|island|cave|garden|road|bridge)$/i],
  ['organization', /\b(company|guild|sect|clan|order|council|army|church|academy|league|court|union|corporation)$/i],
  ['item', /\b(panel|sword|ring|book|stone|key|potion|card|scroll|pill|amulet|crown|letter|staff|blade|map|box|cup)$/i],
];
const typeFor = (name, types) => KIND.find(([t, re]) => types[t] && re.test(name))?.[0] ?? (types.character ? 'character' : Object.keys(types)[0]);

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function settingOf(quote, entities) {
  const ms = [...quote.matchAll(IN)];
  let best = [];
  for (let i = 0; i < ms.length; i++) {
    const run = [ms[i]];
    while (i + 1 < ms.length && /^,\s*$/.test(quote.slice(run.at(-1).index + run.at(-1)[0].length, ms[i + 1].index))) run.push(ms[++i]);
    if (run.length > best.length) best = run;
  }
  if (best.length < 2) return null;
  return best.map((m) => {
    const name = m[1].trim();
    const k = entities.find((e) => e.name.toLowerCase() === name.toLowerCase());
    // scenery written in lower case ("a small room") is a small presence; a Name is a place of its own
    return k ? { id: k.id } : { name: cap(name), disposable: /^[a-z]/.test(name) };
  });
}

// Capitalised words (or runs of them) that are not common sentence starters and not already known.
function names(quote, known) {
  const out = [];
  const re = /(?<![\p{L}'])\p{Lu}[\p{L}'-]*(?:\s+\p{Lu}[\p{L}'-]*)*/gu;
  for (const m of quote.matchAll(re)) {
    const words = m[0].split(/\s+/).filter((w) => !STARTERS.has(w.toLowerCase()));
    const name = words.join(' ');
    if (name.length > 1 && !known.some((k) => k.toLowerCase() === name.toLowerCase()) && !out.some((o) => o.name === name)) out.push({ name, at: m.index });
  }
  return out;
}

// -> { known: ids already in the story that the line mentions,
//      fresh: [{ name, type }] new names it seems to introduce (in text order),
//      place: { id } | { name } | null, chain: [{ id } | { name, disposable }] | null (a setting, small to large), status: { state, who } | null, relation: { tone, from, to } | null,
//      field: { field, value } | null ("Age: 23"), about: { id } | null (the entity named last in `before`, the text just above the line) }
// `who`, `from`, `to` are { id } or { name } in the order they appear.
export function guess({ quote, entities, aliases = [], types = {}, before = '' }) {
  const field = fieldOf(quote, { entities, aliases });
  if (field) { // "Age: 23" says something about someone; it names no one new
    const about = lastMentioned({ text: before, entities, aliases });
    return { known: [], chain: null, fresh: [], place: null, status: null, relation: null, order: [], field, about: about && { id: about } };
  }
  const knownIds = mentionedIn({ text: quote, entities, aliases });
  const known = knownIds.map((id) => entities.find((e) => e.id === id));
  const isPlace = (e) => e.type === 'location';
  const chain = settingOf(quote, entities);
  const place = (() => {
    if (chain) return chain[0];
    const kp = known.find(isPlace);
    if (kp) return { id: kp.id };
    const m = PLACE.exec(quote);
    const name = m?.[3].trim();
    // "shouted at Mira": a bare capitalised word after at/to/from/near is a person, not a place
    if (m && !m[2] && /^(at|to|from|near)$/i.test(m[1]) && /^\p{Lu}/u.test(name)) return null;
    return name && !STARTERS.has(name.toLowerCase()) && !known.some((e) => e.name.toLowerCase() === name.toLowerCase()) ? { name: cap(name) } : null;
  })();

  const placed = new Set([place, ...(chain ?? [])].filter((p) => p?.name).map((p) => p.name.toLowerCase()));
  const fresh = names(quote, known.map((e) => e.name))
    .filter((n) => !placed.has(n.name.toLowerCase()))
    .map((n) => ({ name: n.name, type: typeFor(n.name, types), at: n.at }));

  // who is in the line, in the order they appear in the text
  const order = [
    ...known.filter((e) => !isPlace(e)).map((e) => ({ ref: { id: e.id }, at: quote.toLowerCase().indexOf(e.name.toLowerCase()) })),
    ...fresh.map((n) => ({ ref: { name: n.name }, at: n.at })),
  ].filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.ref);

  const st = STATUS.map(([re, state]) => [re.exec(quote), state]).find(([m]) => m);
  const status = st && order.length ? { state: st[1], who: order[0] } : null;
  const tn = TONE.map(([re, tone]) => [re.exec(quote), tone]).find(([m]) => m);
  const relation = tn && order.length >= 2 ? { tone: tn[1], from: order[0], to: order[1] } : null;
  return { known: knownIds, chain, fresh: fresh.map(({ name, type }) => ({ name, type })), place, status, relation, order, field: null, about: null };
}
