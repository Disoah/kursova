import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMeta } from '../context/MetaContext.jsx';
import ChipSelect from './ChipSelect.jsx';
import ErrorMessage from './ErrorMessage.jsx';

export const EMPTY_IDEA = {
  icon: '🎁', title: '', description: '', category: '', type: 'thing',
  priceMin: '', priceMax: '', ageMin: 14, ageMax: 99, gender: 'any', popularity: 50,
  interests: [], occasions: [], relationships: []
};

/** Клієнтська перевірка форми (дублює серверну, щоб показати помилки одразу). */
export function validateIdeaForm(form) {
  const errors = {};
  if (form.title.trim().length < 3) errors.title = 'Мінімум 3 символи';
  if (form.description.trim().length < 10) errors.description = 'Мінімум 10 символів';
  if (!form.category) errors.category = 'Оберіть категорію';
  const pMin = Number(form.priceMin);
  const pMax = Number(form.priceMax);
  if (form.priceMin === '' || pMin < 0) errors.priceMin = 'Вкажіть ціну';
  if (form.priceMax === '' || pMax < 0) errors.priceMax = 'Вкажіть ціну';
  if (!errors.priceMin && !errors.priceMax && pMin > pMax) errors.priceMax = 'Має бути не менше «Ціна від»';
  const aMin = Number(form.ageMin);
  const aMax = Number(form.ageMax);
  if (!Number.isInteger(aMin) || aMin < 0 || aMin > 120) errors.ageMin = 'Від 0 до 120';
  if (!Number.isInteger(aMax) || aMax < 0 || aMax > 120) errors.ageMax = 'Від 0 до 120';
  if (!errors.ageMin && !errors.ageMax && aMin > aMax) errors.ageMax = 'Має бути не менше «Вік від»';
  if (form.occasions.length === 0) errors.occasions = 'Оберіть хоча б один привід';
  if (form.relationships.length === 0) errors.relationships = 'Оберіть хоча б одного отримувача';
  return errors;
}

export default function IdeaForm({ initial = EMPTY_IDEA, onSubmit, submitting, serverError, submitText = 'Зберегти' }) {
  const { meta } = useMeta();
  const [form, setForm] = useState({ ...EMPTY_IDEA, ...initial });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);

  const set = (field) => (eventOrValue) => {
    const value = eventOrValue?.target ? eventOrValue.target.value : eventOrValue;
    const next = { ...form, [field]: value };
    setForm(next);
    if (touched) setErrors(validateIdeaForm(next));
  };

  function handleSubmit(event) {
    event.preventDefault();
    setTouched(true);
    const found = validateIdeaForm(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    const fields = Object.fromEntries(Object.keys(EMPTY_IDEA).map((key) => [key, form[key]]));
    onSubmit({
      ...fields,
      title: form.title.trim(),
      description: form.description.trim(),
      priceMin: Number(form.priceMin),
      priceMax: Number(form.priceMax),
      ageMin: Number(form.ageMin),
      ageMax: Number(form.ageMax),
      popularity: Number(form.popularity)
    });
  }

  const invalid = (field) => (errors[field] ? 'is-invalid' : '');
  const feedback = (field) => errors[field] && <div className="invalid-feedback d-block">{errors[field]}</div>;

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      {serverError && <ErrorMessage error={serverError} />}

      <div className="form-grid">
        <div className="form-grid__icon">
          <label className="form-label" htmlFor="idea-icon">Іконка</label>
          <input id="idea-icon" className="form-control text-center fs-4" value={form.icon} onChange={set('icon')} maxLength={8} />
        </div>
        <div className="form-grid__wide">
          <label className="form-label" htmlFor="idea-title">Назва *</label>
          <input id="idea-title" className={`form-control ${invalid('title')}`} value={form.title} onChange={set('title')} maxLength={120} />
          {feedback('title')}
        </div>

        <div className="form-grid__full">
          <label className="form-label" htmlFor="idea-description">Опис *</label>
          <textarea id="idea-description" rows={3} className={`form-control ${invalid('description')}`} value={form.description} onChange={set('description')} maxLength={1000} />
          {feedback('description')}
        </div>

        <div>
          <label className="form-label" htmlFor="idea-category">Категорія *</label>
          <select id="idea-category" className={`form-select ${invalid('category')}`} value={form.category} onChange={set('category')}>
            <option value="">— оберіть —</option>
            {meta.categories.map((c) => (
              <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
            ))}
          </select>
          {feedback('category')}
        </div>
        <div>
          <label className="form-label" htmlFor="idea-type">Тип подарунка</label>
          <select id="idea-type" className="form-select" value={form.type} onChange={set('type')}>
            {meta.types.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label" htmlFor="idea-gender">Для кого</label>
          <select id="idea-gender" className="form-select" value={form.gender} onChange={set('gender')}>
            {meta.genders.map((g) => (
              <option key={g.key} value={g.key}>{g.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label" htmlFor="idea-price-min">Ціна від, ₴ *</label>
          <input id="idea-price-min" type="number" min={0} className={`form-control ${invalid('priceMin')}`} value={form.priceMin} onChange={set('priceMin')} />
          {feedback('priceMin')}
        </div>
        <div>
          <label className="form-label" htmlFor="idea-price-max">Ціна до, ₴ *</label>
          <input id="idea-price-max" type="number" min={0} className={`form-control ${invalid('priceMax')}`} value={form.priceMax} onChange={set('priceMax')} />
          {feedback('priceMax')}
        </div>
        <div>
          <label className="form-label" htmlFor="idea-popularity">Популярність: {form.popularity}</label>
          <input id="idea-popularity" type="range" min={0} max={100} className="form-range" value={form.popularity} onChange={set('popularity')} />
        </div>

        <div>
          <label className="form-label" htmlFor="idea-age-min">Вік від *</label>
          <input id="idea-age-min" type="number" min={0} max={120} className={`form-control ${invalid('ageMin')}`} value={form.ageMin} onChange={set('ageMin')} />
          {feedback('ageMin')}
        </div>
        <div>
          <label className="form-label" htmlFor="idea-age-max">Вік до *</label>
          <input id="idea-age-max" type="number" min={0} max={120} className={`form-control ${invalid('ageMax')}`} value={form.ageMax} onChange={set('ageMax')} />
          {feedback('ageMax')}
        </div>

        <div className="form-grid__full">
          <span className="form-label d-block">Інтереси (до 6)</span>
          <ChipSelect label="Інтереси" options={meta.interests} value={form.interests} onChange={set('interests')} multiple max={6} />
        </div>
        <div className="form-grid__full">
          <span className="form-label d-block">Приводи *</span>
          <ChipSelect label="Приводи" options={meta.occasions} value={form.occasions} onChange={set('occasions')} multiple />
          {feedback('occasions')}
        </div>
        <div className="form-grid__full">
          <span className="form-label d-block">Кому підходить *</span>
          <ChipSelect label="Кому підходить" options={meta.relationships} value={form.relationships} onChange={set('relationships')} multiple />
          {feedback('relationships')}
        </div>
      </div>

      <div className="d-flex gap-2 justify-content-end mt-4">
        <Link to="/admin" className="btn btn-outline-secondary">Скасувати</Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Збереження…' : submitText}
        </button>
      </div>
    </form>
  );
}
