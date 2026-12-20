// Fields of a type, including everything it extends (character -> general).
export function fieldsOf(types, id, depth = 0) {
  const t = types[id];
  if (!t || depth > 8) return [];
  return [...fieldsOf(types, t.extends, depth + 1), ...(t.fields ?? [])];
}
