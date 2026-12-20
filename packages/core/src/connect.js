// Everything that joins two things in a line is one idea: from --pipe--> to.
//
//   in                  "Tom in the kitchen", "the kitchen in the house": from is at / inside to
//   friendly neutral hostile     "Tom -> Mira": how from feels towards to
//
// A pipe is data ({ from, pipe, to, label? }); `pipeEmit` turns it into the emit the story stores,
// `pipeOf` turns an emit back. Pipes that say "in" end to end are a chain: man in room in star in
// system. `chains` threads them, so a scene like that is made, shown and cut link by link.
export const PIPES = ['in', 'friendly', 'neutral', 'hostile'];
const TONES = new Set(['friendly', 'neutral', 'hostile']);

// typeOf(from) tells a place going inside a bigger place (parent) from a thing standing in one (located).
export function pipeEmit({ from, pipe, to, label }, typeOf) {
  if (pipe === 'in') return typeOf(from) === 'location' ? { kind: 'parent', child: from, parent: to } : { kind: 'located', entity: from, place: to };
  if (TONES.has(pipe)) return { kind: 'relation', from, to, tone: pipe, ...(label && { label }) };
  throw new RangeError(`unknown pipe: ${pipe}`);
}

export function pipeOf(emit) {
  if (emit.kind === 'parent') return { from: emit.child, pipe: 'in', to: emit.parent };
  if (emit.kind === 'located') return { from: emit.entity, pipe: 'in', to: emit.place };
  if (emit.kind === 'relation') return { from: emit.from, pipe: emit.tone ?? 'neutral', to: emit.to, ...(emit.label && { label: emit.label }) };
  return null;
}

// The "in" pipes among a line's emits, each remembering which emit it came from (`i`).
export const inPipes = (emits = []) => emits.flatMap((x, i) => { const p = x.kind === 'parent' || x.kind === 'located' ? pipeOf(x) : null; return p ? [{ ...p, i }] : []; });

// Thread "in" pipes into paths: [[tom->room, room->star, star->system], ...]. A path starts at a
// thing nothing is inside of... or rather, nothing points at, and follows one "in" at a time.
export function chains(pipes) {
  const next = new Map(pipes.map((p) => [p.from, p]));
  const pointed = new Set(pipes.map((p) => p.to));
  return pipes.filter((p) => !pointed.has(p.from)).map((first) => {
    const path = [first];
    const seen = new Set([first.from]);
    for (let p = next.get(first.to); p && !seen.has(p.from); p = next.get(p.to)) { path.push(p); seen.add(p.from); }
    return path;
  });
}
