// Endpoints follow their document when chapters move or passages are inserted.
export function durations(events,chapters) {
  const ends=new Map();
  const spans=events.filter(e => e.until);
  for(const e of spans) if(e.until.event) ends.set(e.until.event,null);
  if(ends.size) for(const e of events) if(ends.has(e.id)) ends.set(e.id,e.at);
  const numbers=new Map(chapters.map(c => [c.id,c.no]));
  return spans.map(event => {
    const {until,at}=event;
    const chapter=numbers.get(until.chapter);
    const end=until.open ? [Infinity,0] : chapter ? [chapter,Infinity] : ends.get(until.event);
    const valid=end && order(end,at)>=0;
    const title=!valid ? 'Choose a new end' : until.open ? 'Open end' :
      chapter ? 'Through chapter '+chapter : 'Through '+end.join('.');
    return {event,end,valid:!!valid,title};
  });
}

const order=(a,b) => a[0]-b[0] || a[1]-b[1];
export function phase(span,cursor) {
  if (!span.valid) return 'Check end';
  if (order(cursor,span.event.at)<0) return 'Ahead';
  if (order(cursor,span.end)>0) return 'Ended';
  return 'Ongoing';
}
