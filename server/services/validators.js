/**
 * Валідація та нормалізація вхідних даних API.
 * Кожна функція повертає { value, errors }: value — очищений об'єкт, errors — список помилок.
 */
import { keysOf } from '../lib/meta.js';
import { isValidDateString, toDateOnly } from './calendar.js';

const GENDERS = new Set(['any', 'male', 'female']);

function toNumber(value) {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Перевіряє масив ключів довідника; повертає масив без дублікатів. */
function checkKeys(value, group, field, errors, { required = false, max = Infinity } = {}) {
  if (value === undefined || value === null) value = [];
  if (!Array.isArray(value)) {
    errors.push(`Поле «${field}» має бути масивом`);
    return [];
  }
  const allowed = keysOf(group);
  const unique = [...new Set(value)];
  const invalid = unique.filter((key) => !allowed.has(key));
  if (invalid.length) errors.push(`Невідомі значення в полі «${field}»: ${invalid.join(', ')}`);
  if (required && unique.length === 0) errors.push(`Оберіть хоча б одне значення в полі «${field}»`);
  if (unique.length > max) errors.push(`У полі «${field}» можна обрати не більше ${max} значень`);
  return unique.filter((key) => allowed.has(key));
}

function checkKey(value, group, field, errors, { required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) errors.push(`Поле «${field}» є обов'язковим`);
    return undefined;
  }
  if (!keysOf(group).has(value)) {
    errors.push(`Недопустиме значення поля «${field}»`);
    return undefined;
  }
  return value;
}

function checkRange(minValue, maxValue, fieldMin, fieldMax, errors, { lower = 0, upper = Infinity, required = false, integer = false } = {}) {
  const min = toNumber(minValue);
  const max = toNumber(maxValue);
  for (const [value, field] of [[min, fieldMin], [max, fieldMax]]) {
    if (value === undefined) {
      if (required) errors.push(`Поле «${field}» є обов'язковим`);
      continue;
    }
    if (Number.isNaN(value)) errors.push(`Поле «${field}» має бути числом`);
    else if (value < lower || value > upper) errors.push(`Поле «${field}» має бути в межах ${lower}–${upper}`);
    else if (integer && !Number.isInteger(value)) errors.push(`Поле «${field}» має бути цілим числом`);
  }
  if (Number.isFinite(min) && Number.isFinite(max) && min > max) {
    errors.push(`«${fieldMin}» не може бути більшим за «${fieldMax}»`);
  }
  return [Number.isFinite(min) ? min : undefined, Number.isFinite(max) ? max : undefined];
}

/** Валідація ідеї подарунка (створення та редагування). */
export function validateIdea(body = {}) {
  const errors = [];
  const title = cleanString(body.title);
  const description = cleanString(body.description);

  if (title.length < 3 || title.length > 120) errors.push('Назва має містити від 3 до 120 символів');
  if (description.length < 10 || description.length > 1000) errors.push('Опис має містити від 10 до 1000 символів');

  const category = checkKey(body.category, 'categories', 'Категорія', errors, { required: true });
  const type = checkKey(body.type, 'types', 'Тип подарунка', errors, { required: true });
  const [priceMin, priceMax] = checkRange(body.priceMin, body.priceMax, 'Ціна від', 'Ціна до', errors, { upper: 1_000_000, required: true });
  const [ageMin, ageMax] = checkRange(body.ageMin, body.ageMax, 'Вік від', 'Вік до', errors, { upper: 120, required: true, integer: true });

  const gender = body.gender ?? 'any';
  if (!GENDERS.has(gender)) errors.push('Недопустиме значення статі');

  const interests = checkKeys(body.interests, 'interests', 'Інтереси', errors, { max: 6 });
  const occasions = checkKeys(body.occasions, 'occasions', 'Приводи', errors, { required: true });
  const relationships = checkKeys(body.relationships, 'relationships', 'Кому підходить', errors, { required: true });

  let popularity = toNumber(body.popularity);
  if (popularity === undefined) popularity = 50;
  if (!Number.isFinite(popularity) || popularity < 0 || popularity > 100) {
    errors.push('Популярність має бути числом від 0 до 100');
  }

  const icon = cleanString(body.icon) || '🎁';
  if ([...icon].length > 8) errors.push('Іконка задовга');

  return {
    errors,
    value: {
      title, description, category, type, priceMin, priceMax, ageMin, ageMax,
      gender, interests, occasions, relationships,
      popularity: Math.round(popularity), icon
    }
  };
}

/** Валідація анкети генератора. */
export function validateProfile(body = {}) {
  const errors = [];

  let age = toNumber(body.age);
  if (age !== undefined && (!Number.isInteger(age) || age < 0 || age > 120)) {
    errors.push('Вік має бути цілим числом від 0 до 120');
    age = undefined;
  }

  const gender = body.gender || 'any';
  if (!GENDERS.has(gender)) errors.push('Недопустиме значення статі');

  const relationship = checkKey(body.relationship, 'relationships', 'Кому подарунок', errors);
  const occasion = checkKey(body.occasion, 'occasions', 'Привід', errors);
  const [budgetMin, budgetMax] = checkRange(body.budgetMin, body.budgetMax, 'Бюджет від', 'Бюджет до', errors, { upper: 1_000_000 });
  const interests = checkKeys(body.interests, 'interests', 'Інтереси', errors, { max: 10 });
  const types = checkKeys(body.types, 'types', 'Тип подарунка', errors);

  let excludeIds = body.excludeIds ?? [];
  if (!Array.isArray(excludeIds) || excludeIds.some((id) => typeof id !== 'string')) {
    errors.push('excludeIds має бути масивом рядків');
    excludeIds = [];
  }

  let limit = toNumber(body.limit) ?? 12;
  if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
    errors.push('Кількість результатів має бути від 1 до 30');
    limit = 12;
  }

  const recipientId = typeof body.recipientId === 'string' && body.recipientId ? body.recipientId : undefined;

  return {
    errors,
    value: {
      age, gender, relationship, occasion, budgetMin, budgetMax, interests, types,
      strictBudget: Boolean(body.strictBudget),
      diversify: body.diversify !== false,
      excludeIds, limit, recipientId
    }
  };
}

/** Валідація отримувача подарунків. */
export function validateRecipient(body = {}, today = new Date()) {
  const errors = [];
  const name = cleanString(body.name);
  if (name.length < 1 || name.length > 60) errors.push("Ім'я має містити від 1 до 60 символів");

  const relationship = checkKey(body.relationship, 'relationships', 'Хто це для вас', errors, { required: true });
  const gender = body.gender || 'any';
  if (!GENDERS.has(gender)) errors.push('Недопустиме значення статі');

  let birthday = cleanString(body.birthday) || null;
  if (birthday) {
    if (!isValidDateString(birthday)) {
      errors.push('Дата народження має бути у форматі РРРР-ММ-ДД');
      birthday = null;
    } else if (toDateOnly(birthday) > toDateOnly(today)) {
      errors.push('Дата народження не може бути в майбутньому');
    }
  }

  const interests = checkKeys(body.interests, 'interests', 'Інтереси', errors, { max: 10 });
  const notes = cleanString(body.notes);
  if (notes.length > 500) errors.push('Нотатки — не більше 500 символів');

  return { errors, value: { name, relationship, gender, birthday, interests, notes } };
}
