import { Link } from 'react-router-dom';
import { useMeta } from '../context/MetaContext.jsx';
import { formatPrice } from '../utils/format.js';
import FavoriteButton from './FavoriteButton.jsx';
import ScoreBadge from './ScoreBadge.jsx';
import TagList from './TagList.jsx';

/**
 * Картка ідеї подарунка — основний компонент, що перевикористовується на сторінках:
 * головна, результати генерації, каталог, обране, деталі ідеї (схожі ідеї).
 * children — додаткові дії внизу картки (залежать від сторінки), extra — додатковий блок під ними.
 */
export default function IdeaCard({ idea, score, reasons = [], highlightInterests = [], children, extra }) {
  const { label, categoryIcon } = useMeta();

  return (
    <article className="idea-card">
      <div className="idea-card__media">
        <span className="idea-card__icon" aria-hidden="true">{idea.icon}</span>
        {score !== undefined && <ScoreBadge score={score} size="sm" />}
        <FavoriteButton idea={idea} className="idea-card__fav" />
      </div>

      <div className="idea-card__body">
        <div className="idea-card__meta">
          {categoryIcon(idea.category)} {label('categories', idea.category)} · {label('types', idea.type)}
        </div>
        <h3 className="idea-card__title">
          <Link to={`/ideas/${idea.id}`} className="stretched-link">
            {idea.title}
          </Link>
        </h3>
        <p className="idea-card__text">{idea.description}</p>

        {reasons.length > 0 && (
          <ul className="idea-card__reasons">
            {reasons.slice(0, 3).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}

        <TagList group="interests" keys={idea.interests} highlight={highlightInterests} max={3} />

        <div className="idea-card__footer">
          <span className="idea-card__price">{formatPrice(idea.priceMin, idea.priceMax)}</span>
          {children && <div className="idea-card__actions">{children}</div>}
        </div>
        {extra && <div className="idea-card__extra">{extra}</div>}
      </div>
    </article>
  );
}
