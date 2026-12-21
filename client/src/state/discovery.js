import { addLink, withEmit, newId } from '@core';

// Keep the selection as one anchor, even when it reveals several things at once.
export function discovery({ story, chapterText, draft }) {
  const result = addLink({ story, chapterText, draft });
  if (!draft.facts) return result;
  const entity = result.event.entities[0];
  const event = draft.facts.reduce((ev, fact) => withEmit(ev, { kind: 'fact', entity, ...fact }), result.event);
  const aliases = draft.displayAs ? [{
    id: newId(story.aliases, 'a'), entity, text: draft.displayAs, from: event.at,
  }] : [];
  const update = (part) => ({
    ...part,
    events: part.events.map((e) => e.id === event.id ? event : e),
    aliases: [...part.aliases, ...aliases],
  });
  return { story: update(result.story), put: update(result.put), event };
}
