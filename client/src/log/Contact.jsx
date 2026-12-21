export default function Contact({c,names,update}) {
  const a=names.get(c.from), b=names.get(c.to);
  const set=(forward,reverse) => update({contact:{forward,reverse}});
  const {forward='',reverse=''}=c.contact ?? {};
  return <div className="contact">
    <button type="button" onClick={() => set('mention','')}>Mention only</button>
    <button type="button" onClick={() => set('knows','knows')}>Both know of each other</button>
    <button type="button" onClick={() => set('met','met')}>Both met</button>
    <button type="button" onClick={() => set('','')}>Plain line</button>
    {[[a,b,forward],[b,a,reverse]].map(([from,to,value],i) =>
      <label key={i}>{from}
        <select aria-label={from+' toward '+to} value={value}
          onChange={(e) => i ? set(forward,e.target.value) : set(e.target.value,reverse)}>
          <option value="">No direction</option><option value="mention">Mentioned ···</option>
          <option value="knows">Knows of ···→</option><option value="met">Met ──→</option>
        </select>{to}
      </label>)}
  </div>;
}
