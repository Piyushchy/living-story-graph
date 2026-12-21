// A pick is { id } or { new: { name, type, disposable? } }, plus `how` ('appeared' | 'mentioned').
export const choose = (p) => ({ ...p, how: 'appeared' }); // the default: it is there in the line
