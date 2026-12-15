/** Пояснення оцінки: внесок кожного критерію в інтегральний показник. */
const FACTORS = [
  { key: 'interests', label: 'Інтереси', weight: 0.35 },
  { key: 'occasion', label: 'Привід', weight: 0.2 },
  { key: 'budget', label: 'Бюджет', weight: 0.2 },
  { key: 'age', label: 'Вік', weight: 0.1 },
  { key: 'relationship', label: 'Стосунки', weight: 0.1 },
  { key: 'popularity', label: 'Популярність', weight: 0.05 }
];

export default function ScoreBreakdown({ factors, typeMatch = true }) {
  return (
    <div className="score-breakdown">
      {FACTORS.map(({ key, label, weight }) => {
        const value = factors?.[key] ?? 0;
        return (
          <div key={key} className="score-breakdown__row">
            <span className="score-breakdown__label">
              {label} <small className="text-body-secondary">×{weight}</small>
            </span>
            <span className="score-breakdown__bar" aria-hidden="true">
              <span style={{ width: `${Math.round(value * 100)}%` }} />
            </span>
            <span className="score-breakdown__value">{Math.round(value * 100)}%</span>
          </div>
        );
      })}
      {!typeMatch && <div className="small text-warning-emphasis mt-1">Тип подарунка не з обраних — оцінку знижено на 20%</div>}
    </div>
  );
}
