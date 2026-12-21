// Older stories also put the choice on a child event.
export function presenceOf(event,id) {
  return event?.how?.[id] ?? event?.emits?.find((c) => c.kind === 'seen' && c.entity === id)?.how ?? 'appeared';
}

// A chapter choice lives on its earliest linked passage, keyed by entity ID.
export function firstLinks(events, chapter) {
  const first = new Map();
  for (const event of events) {
    if (event.at[0] !== chapter) continue;
    for (const id of event.entities ?? []) {
      if (!first.has(id) || first.get(id).at[1] > event.at[1]) first.set(id,event);
    }
  }
  return first;
}

// Move the choice with its owner after insertion, removal or deletion.
export function reconcile(previous, story, chapter, ids, choices = {}) {
  const before = firstLinks(previous.events,chapter);
  const after = firstLinks(story.events,chapter);
  const changed = new Map();
  const events = story.events.map((event) => {
    if (event.at[0] !== chapter) return event;
    const how = { ...event.how };
    for (const id of Object.keys(how)) if (ids.has(id) && after.get(id) !== event) delete how[id];
    for (const id of event.entities ?? []) {
      if (ids.has(id) && after.get(id) === event)
        how[id] = choices[id] ?? presenceOf(before.get(id),id);
    }
    if (JSON.stringify(event.how ?? {}) === JSON.stringify(how)) return event;
    const next = { ...event, how };
    changed.set(event.id,next);
    return next;
  });
  return { story:{ ...story,events }, changed };
}
