// Directory entries can change independently of the object they point at.
export function entityId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return 'n-' + Array.from(bytes, x => x.toString(16).padStart(2,'0')).join('');
}
