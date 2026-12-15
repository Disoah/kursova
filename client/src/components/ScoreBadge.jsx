/** Кругова діаграма відповідності ідеї анкеті (0–100 %). */
export default function ScoreBadge({ score, size = 'md' }) {
  const level = score >= 75 ? 'high' : score >= 55 ? 'mid' : 'low';
  return (
    <div
      className={`score-badge score-badge--${level} score-badge--${size}`}
      style={{ '--score': score }}
      title={`Відповідність анкеті: ${score}%`}
      aria-label={`Відповідність ${score} відсотків`}
    >
      <span>{score}%</span>
    </div>
  );
}
