// A role change replaces the set from this point. Identity never changes.
export const initial = (e) => ({ roles:[e.type], identity:'known', temporary:!!e.flags?.includes('disposable') });
export function rolesAt(entry, status) {
  const base = initial(entry);
  return { roles:status?.roles ?? base.roles, identity:status?.identity ?? base.identity, temporary:status?.temporary ?? base.temporary };
}
export function effective(entry,state) {
  const { roles,temporary } = rolesAt(entry,state.status[entry.id]);
  const flags = (entry.flags ?? []).filter((f) => f !== 'disposable');
  if (temporary) flags.push('disposable');
  return { ...entry, type:roles[0], flags };
}
