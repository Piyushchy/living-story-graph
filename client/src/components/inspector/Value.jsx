// A fact's value: a web address opens in a new tab, anything else is plain text (kept as written).
export default function Value({ value }) {
  return /^https?:\/\/\S+$/i.test(value)
    ? <a href={value} target="_blank" rel="noopener noreferrer" className="weblink">{value.replace(/^https?:\/\/(www\.)?/i, '')}</a>
    : <span className="said">{value}</span>;
}
