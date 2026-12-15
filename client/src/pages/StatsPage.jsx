import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import PageHeader from '../components/PageHeader.jsx';
import StatBars from '../components/StatBars.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { formatMoney } from '../utils/format.js';

export default function StatsPage() {
  useTitle('Статистика');
  const { data, loading, error, reload } = useApi(() => api.stats(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const tiles = [
    { label: 'Ідей у базі', value: data.ideasTotal, icon: '💡' },
    { label: 'Генерацій', value: data.generations, icon: '✨' },
    { label: 'В обраному', value: data.favoritesTotal, icon: '♥' },
    { label: 'Середня ціна ідеї', value: formatMoney(data.averagePrice), icon: '💰' },
    { label: 'Середній бюджет запиту', value: data.averageBudget ? formatMoney(data.averageBudget) : '—', icon: '🎯' }
  ];

  return (
    <>
      <PageHeader
        icon="📊"
        title="Статистика"
        subtitle="Склад бази ідей та аналітика запитів користувачів"
        actions={<button type="button" className="btn btn-outline-secondary" onClick={() => window.print()}>🖨️ Друк звіту</button>}
      />

      <div className="stat-tiles">
        {tiles.map((tile) => (
          <div key={tile.label} className="stat-tile">
            <span className="stat-tile__icon" aria-hidden="true">{tile.icon}</span>
            <span className="stat-tile__value">{tile.value}</span>
            <span className="stat-tile__label">{tile.label}</span>
          </div>
        ))}
      </div>

      <div className="stats-grid">
        <section className="panel">
          <h2 className="h6">Ідеї за категоріями</h2>
          <StatBars items={data.byCategory} />
        </section>
        <section className="panel">
          <h2 className="h6">Ідеї за типом подарунка</h2>
          <StatBars items={data.byType} />
        </section>
        <section className="panel">
          <h2 className="h6">Найпопулярніші інтереси в запитах</h2>
          <StatBars items={data.topInterests} emptyText="Ще не було жодного запиту до генератора" />
        </section>
        <section className="panel">
          <h2 className="h6">Найчастіші приводи</h2>
          <StatBars items={data.topOccasions} emptyText="Ще не було жодного запиту до генератора" />
        </section>
        <section className="panel stats-grid__wide">
          <h2 className="h6">Топ-5 ідей за популярністю</h2>
          <ol className="top-list">
            {data.topIdeas.map((idea) => (
              <li key={idea.id}>
                <span aria-hidden="true">{idea.icon}</span>
                <Link to={`/ideas/${idea.id}`}>{idea.title}</Link>
                <span className="ms-auto badge text-bg-light">{idea.popularity}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
