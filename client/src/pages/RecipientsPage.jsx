import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import TagList from '../components/TagList.jsx';
import RecipientForm from '../components/RecipientForm.jsx';
import Modal, { ConfirmDialog } from '../components/Modal.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { daysLabel, formatShortDate, genderLabel, yearsLabel } from '../utils/format.js';

export default function RecipientsPage() {
  useTitle('Отримувачі');
  const { label } = useMeta();
  const toast = useToast();
  const recipients = useApi(() => api.recipients.list(), []);
  const upcoming = useApi(() => api.recipients.upcoming(60), []);

  const [editing, setEditing] = useState(null); // null — закрито, {} — новий, {...} — редагування
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  function openForm(recipient = {}) {
    setServerError(null);
    setEditing(recipient);
  }

  async function handleSave(form) {
    setSaving(true);
    setServerError(null);
    try {
      if (editing.id) {
        await api.recipients.update(editing.id, form);
        toast.show(`Дані «${form.name}» оновлено`);
      } else {
        await api.recipients.create(form);
        toast.show(`«${form.name}» додано до отримувачів`);
      }
      setEditing(null);
      recipients.reload();
      upcoming.reload();
    } catch (error) {
      setServerError(error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await api.recipients.remove(toDelete.id);
      toast.show(`«${toDelete.name}» видалено`, 'secondary');
      setToDelete(null);
      recipients.reload();
      upcoming.reload();
    } catch (error) {
      toast.show(error.message, 'danger');
    }
  }

  return (
    <>
      <PageHeader
        icon="👥"
        title="Отримувачі подарунків"
        subtitle="Люди, яким ви регулярно даруєте подарунки, і найближчі події"
        actions={<button type="button" className="btn btn-primary" onClick={() => openForm()}>+ Додати отримувача</button>}
      />

      <div className="recipients-layout">
        <section>
          {recipients.loading && <Loader />}
          {recipients.error && <ErrorMessage error={recipients.error} onRetry={recipients.reload} />}
          {recipients.data?.length === 0 && (
            <EmptyState icon="👤" title="Ще немає отримувачів" text="Додайте близьких, щоб швидко підбирати їм подарунки й не пропускати дні народження." action={<button type="button" className="btn btn-primary" onClick={() => openForm()}>Додати першого</button>} />
          )}
          <div className="recipient-grid">
            {recipients.data?.map((r) => (
              <article key={r.id} className="recipient-card">
                <div className="recipient-card__head">
                  <span className="recipient-card__avatar" aria-hidden="true">{r.name.slice(0, 1).toUpperCase()}</span>
                  <div>
                    <h2 className="h6 mb-0">{r.name}</h2>
                    <div className="small text-body-secondary">
                      {label('relationships', r.relationship)} · {genderLabel(r.gender)}
                      {r.age !== null && ` · ${yearsLabel(r.age)}`}
                    </div>
                  </div>
                </div>
                {r.daysToBirthday !== null && (
                  <div className={`recipient-card__birthday ${r.daysToBirthday <= 14 ? 'recipient-card__birthday--soon' : ''}`}>
                    🎂 День народження {daysLabel(r.daysToBirthday)}
                  </div>
                )}
                <TagList group="interests" keys={r.interests} />
                {r.notes && <p className="small text-body-secondary mb-0">📝 {r.notes}</p>}
                <div className="recipient-card__actions">
                  <Link to={`/generator?recipient=${r.id}${r.daysToBirthday !== null && r.daysToBirthday <= 30 ? '&occasion=birthday' : ''}`} className="btn btn-sm btn-primary">
                    Підібрати подарунок
                  </Link>
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openForm(r)}>Редагувати</button>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(r)}>Видалити</button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="upcoming-panel">
          <h2 className="h6 mb-3">📅 Найближчі 60 днів</h2>
          {upcoming.loading && <Loader />}
          {upcoming.data?.length === 0 && <p className="small text-body-secondary">Подій немає.</p>}
          <ul className="timeline">
            {upcoming.data?.map((event) => (
              <li key={`${event.title}-${event.date}`} className={`timeline__item timeline__item--${event.kind}`}>
                <span className="timeline__date">{formatShortDate(event.date)}</span>
                <span className="timeline__title">{event.title}</span>
                <span className="timeline__days">{daysLabel(event.daysLeft)}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <Modal show={editing !== null} title={editing?.id ? 'Редагування отримувача' : 'Новий отримувач'} onClose={() => setEditing(null)} size="lg">
        {editing !== null && (
          <RecipientForm initial={editing} onSubmit={handleSave} onCancel={() => setEditing(null)} submitting={saving} serverError={serverError} />
        )}
      </Modal>

      <ConfirmDialog
        show={toDelete !== null}
        text={`Видалити «${toDelete?.name}» зі списку отримувачів? Цю дію не можна скасувати.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
