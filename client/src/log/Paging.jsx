export default function Paging({ count, start, size, move }) {
  if (count <= size) return null;
  const total = Math.ceil(count/size), page = 1+Math.floor(start/size);
  return <div className="paging">
    <button disabled={!start} onClick={() => move(start-size)}>‹</button>
    <form key={page} onSubmit={(e) => { e.preventDefault(); move((+e.target.elements.page.value-1)*size); }}>
      <input name="page" type="number" aria-label="Results page" min="1" max={total} defaultValue={page} required /> / {total}
    </form>
    <button disabled={page === total} onClick={() => move(start+size)}>›</button>
  </div>;
}
