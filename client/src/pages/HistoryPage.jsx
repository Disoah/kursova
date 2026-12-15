import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import TagList from '../components/TagList.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatBudget, formatDateTime } from '../utils/format.js';
import { OCCASION_ICONS } from './GeneratorPage.jsx';

export default function HistoryPage() {
  useTitle('Історія');
  const { label } = useMeta();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi(() => api.history.list(), []);
  const [confirmClear, setConfirmClear] = useState(false);

  async function removeEntry(id) {
    try {
      await api.history.remove(id);
      setData((list) => list.filter((entry) => entry.id !== id));
    } catch (err) {
      toast.show(err.message, 'danger');
    }
  }

  async function clearAll() {
    try {
      await api.history.clear();
      setData([]);
      setConfirmClear(false);
      toast.show('Історію очищено', 'secondary');
    } catch (err) {
      toast.show(err.message, 'danger');
    }
  }

  return (
    <>
      <PageHeader
        icon="🕘"
        title="Історія підборів"
        subtitle="Попередні запити до генератора — можна повернутися до будь-якої добірки"
        actions={data?.length > 0 && <button type="button" className="btn btn-outline-danger" onClick={() => setConfirmClear(true)}>Очистити історію</button>}
      />

      {loading && <Loader />}
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {data?.length === 0 && (
        <EmptyState icon="🕘" title="Історія порожня" text="Тут з'являтимуться ваші запити до генератора." action={<Link to="/generator" className="btn btn-primary">Перейти до генератора</Link>} />
      )}

      <div className="vstack gap-3">
        {data?.map((entry) => (
          <article key={entry.id} className="history-card">
            <div className="history-card__main">
              <div className="small text-body-secondary">{formatDateTime(entry.createdAt)}</div>
              <h2 className="h6 my-1">
                {OCCASION_ICONS[entry.profile.occasion]} {label('occasions', entry.profile.occasion)} — {entry.recipientName ? `${entry.recipientName}, ` : ''}
                {label('relationships', entry.profile.relationship).toLowerCase()}
              </h2>
              <div className="small mb-2">
                Бюджет: {formatBudget(entry.profile.budgetMin, entry.profile.budgetMax)} · знайдено {entry.total}, показано {entry.count}
              </div>
              <TagList group="interests" keys={entry.profile.interests || []} max={5} />
            </div>
            <div className="history-card__top" aria-label="Найкращі ідеї">
              {entry.top.map((idea) => (
                <Link key={idea.id} to={`/ideas/${idea.id}`} className="history-card__idea" title={`${idea.title} — ${idea.score}%`}>
                  <span aria-hidden="true">{idea.icon}</span>
                  <small>{idea.score}%</small>
                </Link>
              ))}
            </div>
            <div className="history-card__actions">
              <Link to={`/results/${entry.id}`} className="btn btn-sm btn-primary">Відкрити</Link>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => removeEntry(entry.id)}>Видалити</button>
            </div>
          </article>
        ))}
      </div>

      <ConfirmDialog
        show={confirmClear}
        title="Очистити історію"
        text="Усі збережені добірки буде видалено. Продовжити?"
        confirmText="Очистити"
        onConfirm={clearAll}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}
