import { cmp } from '@core';

export function questHistory(events) {
  const rows=[];
  for (const event of events) for (const quest of event.quests ?? []) rows.push({...quest,event});
  return rows.sort((a,b) => cmp(a.event.at,b.event.at));
}

export function questsAt(rows,cursor,exclusive=false) {
  const current=new Map();
  for (const row of rows) {
    const order=cmp(row.event.at,cursor);
    if (order>0 || (exclusive && order===0)) break;
    current.set(row.id,row);
  }
  return [...current.values()].sort((a,b) => cmp(b.event.at,a.event.at));
}

// Quest links last for their event. They never replace a persistent relationship.
export function eventLinks(graph,focused,events,ongoing=[]) {
  const contact=new Map();
  for (const e of events) if (e.kind==='relation' && e.contact) contact.set(e.id,e.contact);
  // A contact records both directions. The latest observation wins even
  // when the author starts from the other person on the next occasion.
  const pairs=new Map();
  for (const r of graph.relations) {
    const key=JSON.stringify([r.from,r.to].sort());
    if (contact.has(r.id)) pairs.set(key,r.id);
  }
  const relations=graph.relations.filter(r => !contact.has(r.id) ||
    pairs.get(JSON.stringify([r.from,r.to].sort()))===r.id)
    .map(r => ({...r,contact:contact.get(r.id)}));
  const running=new Map();
  for (const {event} of ongoing) for (const q of event.quests ?? []) running.set(q.id,q);
  for (const q of focused.at(-1)?.quests ?? []) running.set(q.id,q);
  for (const q of running.values()) {
    for (const to of q.people) {
      const existing=relations.find(r => r.quest && r.from===q.issuer && r.to===to);
      const parallel=relations.some(r => (r.from===to && r.to===q.issuer) || (r.to===to && r.from===q.issuer));
      if (existing) existing.label+=' +1';
      else relations.push({from:q.issuer,to,tone:'event',label:q.people.length>1 ? 'Quest' : 'Quest · '+q.status,quest:true,parallel});
    }
  }
  return {...graph,relations};
}
