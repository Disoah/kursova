/** Посторінкова навігація (каталог, керування ідеями). */
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  const numbers = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) numbers.push(n);
    else if (numbers[numbers.length - 1] !== '…') numbers.push('…');
  }

  return (
    <nav aria-label="Сторінки" className="d-flex justify-content-center mt-4 no-print">
      <ul className="pagination">
        <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
          <button type="button" className="page-link" onClick={() => onChange(page - 1)} aria-label="Попередня">
            ‹
          </button>
        </li>
        {numbers.map((n, index) =>
          n === '…' ? (
            <li key={`gap-${index}`} className="page-item disabled">
              <span className="page-link">…</span>
            </li>
          ) : (
            <li key={n} className={`page-item ${n === page ? 'active' : ''}`}>
              <button type="button" className="page-link" onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}>
                {n}
              </button>
            </li>
          )
        )}
        <li className={`page-item ${page === pages ? 'disabled' : ''}`}>
          <button type="button" className="page-link" onClick={() => onChange(page + 1)} aria-label="Наступна">
            ›
          </button>
        </li>
      </ul>
    </nav>
  );
}
