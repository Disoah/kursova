import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import IdeaCard from '../components/IdeaCard.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { daysLabel, formatShortDate } from '../utils/format.js';

const STEPS = [
  { icon: '📝', title: 'Розкажіть про людину', text: 'Вік, ким вона вам є, привід, бюджет та інтереси — анкета займає менше хвилини.' },
  { icon: '⚙️', title: 'Алгоритм оцінює ідеї', text: 'Кожна ідея з бази отримує бал відповідності за шістьма зваженими критеріями.' },
  { icon: '🎁', title: 'Отримайте добірку', text: 'Найкращі варіанти з поясненням «чому саме це», які можна зберегти в обране.' }
];

export default function HomePage() {
  useTitle('');
  const { meta } = useMeta();
  const popular = useApi(() => api.ideas.list({ sort: 'popular', limit: 8 }), []);
  const upcoming = useApi(() => api.recipients.upcoming(45), []);

  return (
    <>
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">Персональні рекомендації подарунків</span>
          <h1 className="hero__title">
            Не знаєте, що подарувати? <span className="text-gradient">Підберемо за хвилину.</span>
          </h1>
          <p className="hero__text">
            Відповідайте на кілька запитань — і генератор запропонує ідеї, які найкраще пасують
            до інтересів людини, приводу та вашого бюджету.
          </p>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/generator" className="btn btn-primary btn-lg px-4">Підібрати подарунок</Link>
            <Link to="/catalog" className="btn btn-outline-primary btn-lg px-4">Переглянути каталог</Link>
          </div>
        </div>
        <div className="hero__art" aria-hidden="true">
          {['🎧', '📚', '🎲', '☕', '🪴', '🎨', '💍', '🎈', '📸'].map((icon, index) => (
            <span key={icon} className="hero__bubble" style={{ '--i': index }}>{icon}</span>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="steps-grid">
          {STEPS.map((step, index) => (
            <div key={step.title} className="step-card">
              <span className="step-card__number">{index + 1}</span>
              <span className="step-card__icon" aria-hidden="true">{step.icon}</span>
              <h2 className="h6 mb-1">{step.title}</h2>
              <p className="small text-body-secondary mb-0">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">📅 Найближчі події</h2>
          <Link to="/recipients" className="small">Усі отримувачі →</Link>
        </div>
        {upcoming.loading && <Loader />}
        {upcoming.error && <ErrorMessage error={upcoming.error} onRetry={upcoming.reload} />}
        {upcoming.data && (
          <div className="events-grid">
            {upcoming.data.slice(0, 6).map((event) => {
              const params = new URLSearchParams({ occasion: event.occasion });
              if (event.recipientId) params.set('recipient', event.recipientId);
              return (
                <div key={`${event.title}-${event.date}`} className={`event-card event-card--${event.kind}`}>
                  <div>
                    <div className="event-card__when">{daysLabel(event.daysLeft)} · {formatShortDate(event.date)}</div>
                    <div className="event-card__title">{event.title}</div>
                    {event.turnsAge && <div className="small text-body-secondary">Виповнюється {event.turnsAge}</div>}
                  </div>
                  <Link to={`/generator?${params}`} className="btn btn-sm btn-outline-primary">Підібрати</Link>
                </div>
              );
            })}
            {upcoming.data.length === 0 && <p className="text-body-secondary">Найближчим часом подій немає.</p>}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">🔥 Популярні ідеї</h2>
          <Link to="/catalog?sort=popular" className="small">Увесь каталог →</Link>
        </div>
        {popular.loading && <Loader />}
        {popular.error && <ErrorMessage error={popular.error} onRetry={popular.reload} />}
        {popular.data && (
          <div className="idea-grid">
            {popular.data.items.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <h2 className="section__title mb-3">🗂️ Категорії</h2>
        <div className="category-grid">
          {meta.categories.map((category) => (
            <Link key={category.key} to={`/catalog?category=${category.key}`} className="category-tile">
              <span className="category-tile__icon" aria-hidden="true">{category.icon}</span>
              <span>{category.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
