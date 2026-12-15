import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import IdeaCard from '../components/IdeaCard.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate, formatMoney, formatPrice, plural } from '../utils/format.js';

/** Нотатка до обраної ідеї (наприклад, «подарувати мамі на ДН»). */
function NoteEditor({ favorite, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(favorite.note || '');
  const toast = useToast();

  async function save() {
    try {
      await api.favorites.updateNote(favorite.ideaId, note);
      onSaved(note.trim());
      setEditing(false);
      toast.show('Нотатку збережено');
    } catch (error) {
      toast.show(error.message, 'danger');
    }
  }

  if (!editing) {
    return (
      <div className="small d-flex justify-content-between gap-2">
        <span className={favorite.note ? '' : 'text-body-secondary'}>📝 {favorite.note || 'Без нотатки'}</span>
        <button type="button" className="btn btn-link btn-sm p-0 no-print" onClick={() => setEditing(true)}>Змінити</button>
      </div>
    );
  }
  return (
    <div className="d-flex gap-2">
      <input className="form-control form-control-sm" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Для кого, коли…" autoFocus />
      <button type="button" className="btn btn-sm btn-primary" onClick={save}>OK</button>
    </div>
  );
}

export default function FavoritesPage() {
  useTitle('Обране');
  const { data, loading, error, reload, setData } = useApi(() => api.favorites.list(), []);
  const { toggle, isFavorite, loaded } = useFavorites();
  const toast = useToast();

  if (loading) return <Loader />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  // Після зняття «серця» картка зникає зі списку.
  const favorites = loaded ? data.filter((fav) => isFavorite(fav.ideaId)) : data;
  const minTotal = favorites.reduce((sum, fav) => sum + fav.idea.priceMin, 0);
  const maxTotal = favorites.reduce((sum, fav) => sum + fav.idea.priceMax, 0);

  async function copyList() {
    const text = favorites
      .map((fav, i) => `${i + 1}. ${fav.idea.title} — ${formatPrice(fav.idea.priceMin, fav.idea.priceMax)}${fav.note ? ` (${fav.note})` : ''}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(`Мій список ідей подарунків:\n${text}`);
      toast.show('Список скопійовано в буфер обміну');
    } catch {
      toast.show('Не вдалося скопіювати список', 'danger');
    }
  }

  return (
    <>
      <PageHeader
        icon="♥"
        title="Обране"
        subtitle={favorites.length ? `${favorites.length} ${plural(favorites.length, ['ідея', 'ідеї', 'ідей'])} · орієнтовно ${formatMoney(minTotal)} – ${formatMoney(maxTotal)} разом` : 'Зберігайте ідеї, що сподобалися'}
        actions={
          favorites.length > 0 && (
            <>
              <button type="button" className="btn btn-outline-secondary" onClick={copyList}>📋 Копіювати список</button>
              <button type="button" className="btn btn-outline-secondary" onClick={() => window.print()}>🖨️ Друк</button>
            </>
          )
        }
      />

      <div className="print-only mb-3">Список обраних ідей подарунків станом на {formatDate(new Date().toISOString())}</div>

      {favorites.length === 0 ? (
        <EmptyState
          icon="💝"
          title="Тут поки порожньо"
          text="Натискайте ♡ на картках ідей, щоб зберегти їх тут."
          action={<Link to="/generator" className="btn btn-primary">Підібрати подарунок</Link>}
        />
      ) : (
        <div className="idea-grid">
          {favorites.map((fav) => (
            <IdeaCard
              key={fav.id}
              idea={fav.idea}
              extra={
                <NoteEditor
                  favorite={fav}
                  onSaved={(note) => setData((list) => list.map((item) => (item.id === fav.id ? { ...item, note } : item)))}
                />
              }
            >
              <button type="button" className="btn btn-link btn-sm p-0 text-danger" onClick={() => toggle(fav.idea)}>
                Прибрати
              </button>
            </IdeaCard>
          ))}
        </div>
      )}
    </>
  );
}
