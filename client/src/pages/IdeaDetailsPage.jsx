import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import IdeaCard from '../components/IdeaCard.jsx';
import FavoriteButton from '../components/FavoriteButton.jsx';
import TagList from '../components/TagList.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatPrice, genderLabel } from '../utils/format.js';

export default function IdeaDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { label, categoryIcon } = useMeta();
  const { data: idea, loading, error, reload } = useApi(() => api.ideas.get(id), [id]);
  useTitle(idea?.title || 'Ідея');

  if (loading) return <Loader />;
  if (error?.status === 404) {
    return <EmptyState icon="🕵️" title="Ідею не знайдено" text="Можливо, її видалили." action={<Link to="/catalog" className="btn btn-primary">До каталогу</Link>} />;
  }
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const findSimilar = () =>
    navigate('/generator', {
      state: {
        profile: {
          relationship: idea.relationships[0],
          occasion: idea.occasions[0],
          interests: idea.interests,
          gender: idea.gender,
          budgetMin: '',
          budgetMax: Math.round(idea.priceMax * 1.2)
        }
      }
    });

  return (
    <>
      <nav aria-label="breadcrumb" className="mb-3 no-print">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/catalog">Каталог</Link></li>
          <li className="breadcrumb-item"><Link to={`/catalog?category=${idea.category}`}>{label('categories', idea.category)}</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{idea.title}</li>
        </ol>
      </nav>

      <article className="idea-details">
        <div className="idea-details__visual" aria-hidden="true">{idea.icon}</div>
        <div className="idea-details__info">
          <div className="idea-card__meta mb-2">
            {categoryIcon(idea.category)} {label('categories', idea.category)} · {label('types', idea.type)}
          </div>
          <h1 className="h2">{idea.title}</h1>
          <p className="lead">{idea.description}</p>
          <div className="idea-details__price">{formatPrice(idea.priceMin, idea.priceMax)}</div>

          <dl className="details-list">
            <dt>Вік</dt>
            <dd>{idea.ageMin}–{idea.ageMax} років</dd>
            <dt>Для кого</dt>
            <dd>{genderLabel(idea.gender)}</dd>
            <dt>Популярність</dt>
            <dd>
              <div className="progress" role="progressbar" aria-valuenow={idea.popularity} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, maxWidth: 200 }}>
                <div className="progress-bar" style={{ width: `${idea.popularity}%` }} />
              </div>
            </dd>
            <dt>Інтереси</dt>
            <dd><TagList group="interests" keys={idea.interests} /> {idea.interests.length === 0 && 'універсальна ідея'}</dd>
            <dt>Приводи</dt>
            <dd><TagList group="occasions" keys={idea.occasions} /></dd>
            <dt>Кому</dt>
            <dd><TagList group="relationships" keys={idea.relationships} /></dd>
          </dl>

          <div className="d-flex flex-wrap gap-2 no-print">
            <FavoriteButton idea={idea} withText />
            <button type="button" className="btn btn-outline-primary" onClick={findSimilar}>✨ Підібрати схоже в генераторі</button>
            <Link to={`/admin/edit/${idea.id}`} className="btn btn-outline-secondary">✏️ Редагувати</Link>
          </div>
        </div>
      </article>

      {idea.similar.length > 0 && (
        <section className="section">
          <h2 className="section__title mb-3">Схожі ідеї</h2>
          <div className="idea-grid">
            {idea.similar.map((similar) => (
              <IdeaCard key={similar.id} idea={similar} highlightInterests={idea.interests} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
