import { useState } from 'react';
import { templates } from './templates.js';
import TemplateForm from './TemplateForm.jsx';
import Changes from './Changes.jsx';

export default function Picker(props) {
  const [kind, choose] = useState('');
  const { source } = props;
  return <>
    {kind !== 'Custom' && <div className="evidence"><strong>Ch. {source.at?.[0] ?? source.chapter}</strong>
      <span>{source.quote || 'Select a passage or make a chapter note.'}</span></div>}
    {kind ? <button className="backKind" onClick={() => choose('')}>‹ Templates　/　{kind}</button> :
      <div className="kindsGrid">{Object.entries(templates).map(([title,[symbol,color,caption]]) =>
        <button key={title} style={{'--ink':color}} onClick={() => choose(title)}>
          <i>{symbol}</i><b>{title}</b><small>{caption}</small>
        </button>)}</div>}
    {kind && (kind === 'Custom' ? <Changes {...props} /> : <TemplateForm kind={kind} {...props} />)}
  </>;
}
