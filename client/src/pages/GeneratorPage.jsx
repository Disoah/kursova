import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StepIndicator from '../components/StepIndicator.jsx';
import ChipSelect from '../components/ChipSelect.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { formatBudget, genderLabel } from '../utils/format.js';

const STEPS = ['Кому', 'Привід', 'Бюджет', 'Інтереси', 'Підсумок'];

export const OCCASION_ICONS = {
  birthday: '🎂', new_year: '🎄', valentine: '💘', anniversary: '💞', wedding: '💒',
  graduation: '🎓', housewarming: '🏡', march8: '🌷', defenders_day: '💙', no_reason: '✨'
};

const BUDGET_PRESETS = [
  { key: 'p1', label: 'до 500 ₴', min: '', max: 500 },
  { key: 'p2', label: '500–1 500 ₴', min: 500, max: 1500 },
  { key: 'p3', label: '1 500–3 000 ₴', min: 1500, max: 3000 },
  { key: 'p4', label: '3 000–7 000 ₴', min: 3000, max: 7000 },
  { key: 'p5', label: 'понад 7 000 ₴', min: 7000, max: '' },
  { key: 'p0', label: 'Не важливо', min: '', max: '' }
];

const EMPTY_PROFILE = {
  recipientId: '', relationship: '', gender: 'any', age: '', occasion: '',
  budgetMin: '', budgetMax: '', strictBudget: false, interests: [], types: [],
  diversify: true, limit: 12
};

/** Перетворює збережену анкету (з історії) у стан форми. */
function fromSaved(profile) {
  if (!profile) return {};
  return {
    ...profile,
    recipientId: profile.recipientId ?? '',
    relationship: profile.relationship ?? '',
    occasion: profile.occasion ?? '',
    age: profile.age ?? '',
    budgetMin: profile.budgetMin ?? '',
    budgetMax: profile.budgetMax ?? ''
  };
}

function applyRecipient(profile, recipient) {
  return {
    ...profile,
    recipientId: recipient.id,
    relationship: recipient.relationship,
    gender: recipient.gender,
    age: recipient.age ?? '',
    interests: recipient.interests
  };
}

/** Перевірка поточного кроку анкети. Повертає текст помилки або ''. */
export function validateStep(index, p) {
  if (index === 0) {
    if (!p.relationship) return 'Оберіть, кому призначено подарунок';
    const age = Number(p.age);
    if (p.age !== '' && (!Number.isInteger(age) || age < 0 || age > 120)) return 'Вік має бути цілим числом від 0 до 120';
  }
  if (index === 1 && !p.occasion) return 'Оберіть привід';
  if (index === 2) {
    if (Number(p.budgetMin) < 0 || Number(p.budgetMax) < 0) return "Бюджет не може бути від'ємним";
    if (p.budgetMin !== '' && p.budgetMax !== '' && Number(p.budgetMin) > Number(p.budgetMax)) {
      return 'Мінімальний бюджет не може перевищувати максимальний';
    }
  }
  return '';
}

export default function GeneratorPage() {
  useTitle('Генератор');
  const { meta, label } = useMeta();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const recipients = useApi(() => api.recipients.list(), []);

  const [profile, setProfile] = useState(() => ({ ...EMPTY_PROFILE, ...fromSaved(location.state?.profile) }));
  const [step, setStep] = useState(location.state?.profile ? STEPS.length - 1 : 0);
  const [stepError, setStepError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const prefilled = useRef(false);

  // Попереднє заповнення з посилання: /generator?recipient=r001&occasion=birthday
  useEffect(() => {
    if (prefilled.current) return;
    const recipientId = searchParams.get('recipient');
    const occasion = searchParams.get('occasion');
    if (recipientId && !recipients.data && !recipients.error) return; // чекаємо на список отримувачів
    prefilled.current = true;
    if (!recipientId && !occasion) return;
    setProfile((prev) => {
      let next = { ...prev };
      if (occasion && meta.occasions.some((o) => o.key === occasion)) next.occasion = occasion;
      const recipient = recipients.data?.find((r) => r.id === recipientId);
      if (recipient) next = applyRecipient(next, recipient);
      return next;
    });
  }, [recipients.data, recipients.error, searchParams, meta.occasions]);

  const update = (patch) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    setStepError('');
  };

  function goTo(index) {
    if (index > step) {
      for (let i = step; i < index; i++) {
        const error = validateStep(i, profile);
        if (error) {
          setStep(i);
          setStepError(error);
          return;
        }
      }
    }
    setStepError('');
    setStep(index);
  }

  async function handleGenerate() {
    for (let i = 0; i < STEPS.length - 1; i++) {
      const error = validateStep(i, profile);
      if (error) {
        setStep(i);
        setStepError(error);
        return;
      }
    }
    setSubmitting(true);
    setServerError(null);
    try {
      const toNum = (value) => (value === '' || value === null ? undefined : Number(value));
      const entry = await api.generate({
        ...profile,
        age: toNum(profile.age),
        budgetMin: toNum(profile.budgetMin),
        budgetMax: toNum(profile.budgetMax),
        recipientId: profile.recipientId || undefined,
        limit: Number(profile.limit)
      });
      navigate(`/results/${entry.id}`);
    } catch (error) {
      setServerError(error);
      setSubmitting(false);
    }
  }

  const activePreset = BUDGET_PRESETS.find(
    (p) => String(p.min) === String(profile.budgetMin) && String(p.max) === String(profile.budgetMax)
  )?.key;
  const occasionOptions = meta.occasions.map((o) => ({ ...o, icon: OCCASION_ICONS[o.key] }));
  const selectedRecipient = recipients.data?.find((r) => r.id === profile.recipientId);

  return (
    <div className="generator">
      <PageHeader icon="✨" title="Генератор ідей" subtitle="Заповніть коротку анкету — ми підберемо найвідповідніші подарунки" />

      <div className="generator__card">
        <StepIndicator steps={STEPS} current={step} onStepClick={goTo} />

        <div className="generator__body">
          {step === 0 && (
            <div className="vstack gap-4">
              {recipients.data?.length > 0 && (
                <div>
                  <label className="form-label fw-semibold" htmlFor="saved-recipient">Обрати зі збережених отримувачів</label>
                  <select
                    id="saved-recipient"
                    className="form-select"
                    value={profile.recipientId}
                    onChange={(e) => {
                      const recipient = recipients.data.find((r) => r.id === e.target.value);
                      update(recipient ? applyRecipient(profile, recipient) : { recipientId: '' });
                    }}
                  >
                    <option value="">— не обрано —</option>
                    {recipients.data.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({label('relationships', r.relationship).toLowerCase()})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <span className="form-label fw-semibold d-block">Кому ви обираєте подарунок? *</span>
                <ChipSelect label="Кому" options={meta.relationships} value={profile.relationship} onChange={(v) => update({ relationship: v })} allowEmpty={false} />
              </div>
              <div className="row g-3">
                <div className="col-sm-7">
                  <span className="form-label fw-semibold d-block">Стать</span>
                  <ChipSelect label="Стать" options={meta.genders} value={profile.gender} onChange={(v) => update({ gender: v })} allowEmpty={false} />
                </div>
                <div className="col-sm-5">
                  <label className="form-label fw-semibold" htmlFor="age">Вік (років)</label>
                  <input id="age" type="number" min={0} max={120} className="form-control" placeholder="Напр., 25" value={profile.age} onChange={(e) => update({ age: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <span className="form-label fw-semibold d-block">Який привід? *</span>
              <ChipSelect label="Привід" options={occasionOptions} value={profile.occasion} onChange={(v) => update({ occasion: v })} allowEmpty={false} />
            </div>
          )}

          {step === 2 && (
            <div className="vstack gap-4">
              <div>
                <span className="form-label fw-semibold d-block">Скільки ви готові витратити?</span>
                <ChipSelect
                  label="Бюджет"
                  options={BUDGET_PRESETS}
                  value={activePreset || ''}
                  allowEmpty={false}
                  onChange={(key) => {
                    const preset = BUDGET_PRESETS.find((p) => p.key === key);
                    update({ budgetMin: preset.min, budgetMax: preset.max });
                  }}
                />
              </div>
              <div className="row g-3">
                <div className="col-sm-6">
                  <label className="form-label" htmlFor="budget-min">Від, ₴</label>
                  <input id="budget-min" type="number" min={0} className="form-control" value={profile.budgetMin} onChange={(e) => update({ budgetMin: e.target.value })} />
                </div>
                <div className="col-sm-6">
                  <label className="form-label" htmlFor="budget-max">До, ₴</label>
                  <input id="budget-max" type="number" min={0} className="form-control" value={profile.budgetMax} onChange={(e) => update({ budgetMax: e.target.value })} />
                </div>
              </div>
              <div className="form-check form-switch">
                <input id="strict-budget" type="checkbox" className="form-check-input" checked={profile.strictBudget} onChange={(e) => update({ strictBudget: e.target.checked })} />
                <label className="form-check-label" htmlFor="strict-budget">Суворий бюджет — не показувати дорожчі ідеї</label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="vstack gap-4">
              <div>
                <span className="form-label fw-semibold d-block">Чим захоплюється людина? <small className="text-body-secondary fw-normal">(до 10)</small></span>
                <ChipSelect label="Інтереси" options={meta.interests} value={profile.interests} onChange={(v) => update({ interests: v })} multiple max={10} />
                {profile.interests.length === 0 && <div className="form-text">Порада: оберіть 2–5 інтересів — так результати будуть точнішими.</div>}
              </div>
              <div>
                <span className="form-label fw-semibold d-block">Бажаний тип подарунка <small className="text-body-secondary fw-normal">(необов'язково)</small></span>
                <ChipSelect label="Тип подарунка" options={meta.types} value={profile.types} onChange={(v) => update({ types: v })} multiple />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="vstack gap-3">
              <dl className="summary-list">
                <dt>Кому</dt>
                <dd>
                  {selectedRecipient ? `${selectedRecipient.name}, ` : ''}
                  {label('relationships', profile.relationship)} · {genderLabel(profile.gender)}
                  {profile.age !== '' && ` · ${profile.age} р.`}
                </dd>
                <dt>Привід</dt>
                <dd>{OCCASION_ICONS[profile.occasion]} {label('occasions', profile.occasion)}</dd>
                <dt>Бюджет</dt>
                <dd>{formatBudget(Number(profile.budgetMin) || 0, Number(profile.budgetMax) || 0)}{profile.strictBudget && ' (суворо)'}</dd>
                <dt>Інтереси</dt>
                <dd>{profile.interests.length ? profile.interests.map((k) => label('interests', k)).join(', ') : 'не вказано'}</dd>
                <dt>Тип</dt>
                <dd>{profile.types.length ? profile.types.map((k) => label('types', k)).join(', ') : 'будь-який'}</dd>
              </dl>
              <div className="row g-3 align-items-center">
                <div className="col-sm-6">
                  <div className="form-check form-switch">
                    <input id="diversify" type="checkbox" className="form-check-input" checked={profile.diversify} onChange={(e) => update({ diversify: e.target.checked })} />
                    <label className="form-check-label" htmlFor="diversify">Різноманітні категорії в результатах</label>
                  </div>
                </div>
                <div className="col-sm-6 d-flex align-items-center gap-2">
                  <label className="form-label mb-0" htmlFor="limit">Кількість ідей:</label>
                  <select id="limit" className="form-select form-select-sm w-auto" value={profile.limit} onChange={(e) => update({ limit: Number(e.target.value) })}>
                    {[6, 9, 12, 18, 24].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>
              {serverError && <ErrorMessage error={serverError} />}
            </div>
          )}

          {stepError && <div className="alert alert-warning mt-3 mb-0 py-2">{stepError}</div>}
        </div>

        <div className="generator__nav">
          <button type="button" className="btn btn-outline-secondary" onClick={() => goTo(step - 1)} disabled={step === 0}>
            ← Назад
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn btn-primary px-4" onClick={() => goTo(step + 1)}>
              Далі →
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-lg px-4" onClick={handleGenerate} disabled={submitting}>
              {submitting ? 'Підбираємо…' : '🎁 Згенерувати ідеї'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
