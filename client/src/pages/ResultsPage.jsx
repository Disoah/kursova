import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import IdeaCard from '../components/IdeaCard.jsx';
import ScoreBreakdown from '../components/ScoreBreakdown.jsx';
import TagList from '../components/TagList.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatBudget, formatDateTime, genderLabel } from '../utils/format.js';
import { OCCASION_ICONS } from './GeneratorPage.jsx';

// recommended — порядок, сформований алгоритмом (з урахуванням диверсифікації категорій).
const SORTS = {
  recommended: null,
  score: (a, b) => b.score - a.score,
  priceAsc: (a, b) => a.idea.priceMin - b.idea.priceMin,
  priceDesc: (a, b) => b.idea.priceMax - a.idea.priceMax
};

export default function ResultsPage() {
  useTitle('Результати підбору');
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { label } = useMeta();
  const { data: entry, loading, error, reload } = useApi(() => api.history.get(id), [id]);

  const [hidden, setHidden] = useState([]);
  const [openBreakdown, setOpenBreakdown] = useState(null);
  const [sort, setSort] = useState('recommended');
  const [loadingMore, setLoadingMore] = useState(false);
  const previouslyShown = location.state?.excluded || [];

  useEffect(() => {
    setHidden([]);
    setOpenBreakdown(null);
    setSort('recommended');
  }, [id]);

  if (loading) return <Loader text="Завантаження результатів…" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const profile = entry.profile;
  const visible = entry.results.filter((r) => !hidden.includes(r.ideaId));
  if (SORTS[sort]) visible.sort(SORTS[sort]);

  async function showMore() {
    setLoadingMore(true);
    const excluded = [...new Set([...previouslyShown, ...entry.results.map((r) => r.ideaId), ...hidden])];
    try {
      const next = await api.generate({ ...profile, excludeIds: excluded });
      navigate(`/results/${next.id}`, { state: { excluded } });
    } catch (err) {
      toast.show(err.message, 'danger');
    } finally {
      setLoadingMore(false);
    }
  }

  const editProfile = () => navigate('/generator', { state: { profile } });

  return (
    <>
      <PageHeader
        icon="🎁"
        title="Ваша добірка подарунків"
        subtitle={`Створено ${formatDateTime(entry.createdAt)} · знайдено ${entry.total} відповідних ідей`}
        actions={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={editProfile}>✏️ Змінити анкету</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => window.print()}>🖨️ Друк</button>
          </>
        }
      />

      <section className="profile-summary">
        <div><span>Кому</span>{entry.recipientName ? `${entry.recipientName} · ` : ''}{label('relationships', profile.relationship)}</div>
        <div><span>Стать / вік</span>{genderLabel(profile.gender)}{profile.age !== undefined && profile.age !== null ? `, ${profile.age} р.` : ''}</div>
        <div><span>Привід</span>{OCCASION_ICONS[profile.occasion]} {label('occasions', profile.occasion)}</div>
        <div><span>Бюджет</span>{formatBudget(profile.budgetMin, profile.budgetMax)}{profile.strictBudget ? ' (суворо)' : ''}</div>
        {profile.interests?.length > 0 && (
          <div className="profile-summary__wide">
            <span>Інтереси</span>
            <TagList group="interests" keys={profile.interests} />
          </div>
        )}
      </section>

      {entry.results.length === 0 ? (
        <EmptyState
          icon="🤔"
          title="Не вдалося знайти відповідні ідеї"
          text="Спробуйте розширити бюджет, вимкнути суворий бюджет або змінити інтереси."
          action={<button type="button" className="btn btn-primary" onClick={editProfile}>Змінити анкету</button>}
        />
      ) : (
        <>
          <div className="results-toolbar no-print">
            <span className="text-body-secondary">
              Показано {visible.length} з {entry.total}
              {hidden.length > 0 && ` · приховано ${hidden.length}`}
            </span>
            <div className="d-flex align-items-center gap-2">
              <label htmlFor="results-sort" className="small text-body-secondary">Сортувати:</label>
              <select id="results-sort" className="form-select form-select-sm w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="recommended">За рекомендацією</option>
                <option value="score">За відповідністю</option>
                <option value="priceAsc">Спочатку дешевші</option>
                <option value="priceDesc">Спочатку дорожчі</option>
              </select>
            </div>
          </div>

          <div className="idea-grid">
            {visible.map((result) => (
              <IdeaCard
                key={result.ideaId}
                idea={result.idea}
                score={result.score}
                reasons={result.reasons}
                highlightInterests={profile.interests}
                extra={openBreakdown === result.ideaId && <ScoreBreakdown factors={result.factors} typeMatch={result.typeMatch} />}
              >
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0"
                  onClick={() => setOpenBreakdown(openBreakdown === result.ideaId ? null : result.ideaId)}
                  aria-expanded={openBreakdown === result.ideaId}
                >
                  Чому?
                </button>
                <button type="button" className="btn btn-link btn-sm p-0 text-body-secondary" onClick={() => setHidden([...hidden, result.ideaId])}>
                  Не підходить
                </button>
              </IdeaCard>
            ))}
          </div>

          <div className="d-flex flex-wrap justify-content-center gap-2 mt-4 no-print">
            {entry.total > entry.results.length && (
              <button type="button" className="btn btn-primary" onClick={showMore} disabled={loadingMore}>
                {loadingMore ? 'Шукаємо…' : '🔄 Показати інші ідеї'}
              </button>
            )}
            <Link to="/favorites" className="btn btn-outline-primary">♥ Перейти в обране</Link>
          </div>
        </>
      )}
    </>
  );
}
