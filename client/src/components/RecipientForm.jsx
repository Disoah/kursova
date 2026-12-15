import { useState } from 'react';
import { useMeta } from '../context/MetaContext.jsx';
import ChipSelect from './ChipSelect.jsx';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY = { name: '', relationship: '', gender: 'any', birthday: '', interests: [], notes: '' };

/** Форма додавання / редагування отримувача подарунків. */
export default function RecipientForm({ initial, onSubmit, onCancel, submitting, serverError }) {
  const { meta } = useMeta();
  const [form, setForm] = useState({ ...EMPTY, ...initial, birthday: initial?.birthday || '' });
  const [errors, setErrors] = useState({});
  const today = new Date().toISOString().slice(0, 10);

  const set = (field) => (eventOrValue) => {
    const value = eventOrValue?.target ? eventOrValue.target.value : eventOrValue;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Вкажіть ім'я";
    if (!form.relationship) found.relationship = 'Оберіть, ким вам є ця людина';
    if (form.birthday && form.birthday > today) found.birthday = 'Дата не може бути в майбутньому';
    setErrors(found);
    if (Object.keys(found).length) return;
    onSubmit({ ...form, name: form.name.trim(), notes: form.notes.trim(), birthday: form.birthday || null });
  }

  return (
    <form onSubmit={handleSubmit} noValidate id="recipient-form">
      {serverError && <ErrorMessage error={serverError} />}
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label" htmlFor="recipient-name">Ім'я *</label>
          <input id="recipient-name" className={`form-control ${errors.name ? 'is-invalid' : ''}`} value={form.name} onChange={set('name')} maxLength={60} autoFocus />
          {errors.name && <div className="invalid-feedback">{errors.name}</div>}
        </div>
        <div className="col-md-3">
          <label className="form-label" htmlFor="recipient-gender">Стать</label>
          <select id="recipient-gender" className="form-select" value={form.gender} onChange={set('gender')}>
            {meta.genders.map((g) => (
              <option key={g.key} value={g.key}>{g.label}</option>
            ))}
          </select>
        </div>
        <div className="col-md-3">
          <label className="form-label" htmlFor="recipient-birthday">Дата народження</label>
          <input id="recipient-birthday" type="date" max={today} className={`form-control ${errors.birthday ? 'is-invalid' : ''}`} value={form.birthday} onChange={set('birthday')} />
          {errors.birthday && <div className="invalid-feedback">{errors.birthday}</div>}
        </div>
        <div className="col-12">
          <span className="form-label d-block">Хто це для вас *</span>
          <ChipSelect label="Стосунки" options={meta.relationships} value={form.relationship} onChange={set('relationship')} allowEmpty={false} />
          {errors.relationship && <div className="invalid-feedback d-block">{errors.relationship}</div>}
        </div>
        <div className="col-12">
          <span className="form-label d-block">Інтереси</span>
          <ChipSelect label="Інтереси" options={meta.interests} value={form.interests} onChange={set('interests')} multiple max={10} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="recipient-notes">Нотатки</label>
          <textarea id="recipient-notes" rows={2} className="form-control" value={form.notes} onChange={set('notes')} maxLength={500} placeholder="Що любить, розміри, що вже дарували…" />
        </div>
      </div>
      <div className="d-flex gap-2 justify-content-end mt-4">
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Скасувати</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Збереження…' : 'Зберегти'}
        </button>
      </div>
    </form>
  );
}
