/** Горизонтальна стовпчикова діаграма на CSS (статистика). */
export default function StatBars({ items, emptyText = 'Немає даних' }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  if (!items.length) return <p className="text-body-secondary small mb-0">{emptyText}</p>;

  return (
    <ul className="stat-bars">
      {items.map((item) => (
        <li key={item.key} className="stat-bars__row">
          <span className="stat-bars__label">{item.label}</span>
          <span className="stat-bars__track" aria-hidden="true">
            <span className="stat-bars__fill" style={{ width: `${(item.count / max) * 100}%` }} />
          </span>
          <span className="stat-bars__value">{item.count}</span>
        </li>
      ))}
    </ul>
  );
}
