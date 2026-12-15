/**
 * Алгоритм підбору ідей подарунків.
 *
 * Для кожної ідеї i обчислюється інтегральна оцінка відповідності анкеті:
 *
 *   S(i) = k(i) · Σ w_j · f_j(i),   Σ w_j = 1,  w_j ≥ 0,  f_j(i) ∈ [0; 1]
 *
 * де f_j — часткові критерії (інтереси, привід, бюджет, вік, стосунки, популярність),
 *    w_j — вагові коефіцієнти критеріїв,
 *    k(i) — коефіцієнт відповідності бажаному типу подарунка (1 або TYPE_PENALTY).
 *
 * Далі ідеї, що не проходять жорсткі обмеження (стать, вік, суворий бюджет, виключення),
 * відкидаються, решта сортуються за S(i) та диверсифікуються за категоріями.
 */
import { labelOf } from '../lib/meta.js';

export const WEIGHTS = Object.freeze({
  interests: 0.35,
  occasion: 0.2,
  budget: 0.2,
  age: 0.1,
  relationship: 0.1,
  popularity: 0.05
});

export const TYPE_PENALTY = 0.8; // штраф, якщо тип подарунка не з обраних
export const BUDGET_K = 3; // крутизна спадання оцінки при перевищенні бюджету
export const AGE_TOLERANCE = 10; // на скільки років можна вийти за віковий діапазон
// Поріг релевантності. Без жодного збігу за інтересами та приводом оцінка не перевищує
// w_budget + w_age + w_relationship + w_popularity = 0.45, тому такі ідеї відсіюються.
export const MIN_SCORE = 0.45;
export const DIVERSITY_LAMBDA = 0.85; // коефіцієнт диверсифікації за категоріями
export const DEFAULT_LIMIT = 12;

/** Коефіцієнт Соренсена–Дайса для двох множин: 2|A∩B| / (|A| + |B|). */
export function diceCoefficient(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const x of setA) if (setB.has(x)) intersection++;
  return (2 * intersection) / (setA.size + setB.size);
}

/** Коефіцієнт Жаккара: |A∩B| / |A∪B|. */
export function jaccard(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const x of setA) if (setB.has(x)) intersection++;
  return intersection / (setA.size + setB.size - intersection);
}

/** f1: відповідність інтересам отримувача. */
export function interestScore(userInterests = [], ideaInterests = []) {
  if (userInterests.length === 0) return 0.5; // інтереси не вказані — нейтрально
  if (ideaInterests.length === 0) return 0.4; // універсальна ідея
  return diceCoefficient(userInterests, ideaInterests);
}

/** f2: відповідність приводу. */
export function occasionScore(occasion, ideaOccasions = []) {
  if (!occasion) return 0.5;
  if (ideaOccasions.includes(occasion)) return 1;
  if (occasion === 'no_reason' || ideaOccasions.includes('no_reason')) return 0.5;
  return 0;
}

/**
 * f3: відповідність бюджету [min; max] ціновому діапазону ідеї [pMin; pMax].
 *  - діапазони перетинаються → 1;
 *  - ідея дорожча → exp(-K · (pMin − max) / max);
 *  - ідея дешевша → 0.6 + 0.4 · pMax / min.
 */
export function budgetScore(budgetMin, budgetMax, priceMin, priceMax) {
  const hasMin = Number.isFinite(budgetMin) && budgetMin > 0;
  const hasMax = Number.isFinite(budgetMax) && budgetMax > 0;
  if (!hasMin && !hasMax) return 1;
  const min = hasMin ? budgetMin : 0;
  const max = hasMax ? budgetMax : Infinity;

  if (priceMin <= max && priceMax >= min) return 1;
  if (priceMin > max) return Math.exp((-BUDGET_K * (priceMin - max)) / max);
  return 0.6 + 0.4 * (priceMax / min);
}

/** f4: відповідність віку. Лінійно спадає за межами діапазону. */
export function ageScore(age, ageMin, ageMax) {
  if (!Number.isFinite(age)) return 1;
  if (age >= ageMin && age <= ageMax) return 1;
  const distance = age < ageMin ? ageMin - age : age - ageMax;
  return Math.max(0, 1 - distance / AGE_TOLERANCE);
}

/** f5: відповідність типу стосунків. */
export function relationshipScore(relationship, ideaRelationships = []) {
  if (!relationship) return 0.5;
  return ideaRelationships.includes(relationship) ? 1 : 0.3;
}

/** f6: популярність ідеї (0..100 → 0..1). */
export function popularityScore(popularity = 0) {
  return Math.min(Math.max(popularity, 0), 100) / 100;
}

export function genderAllowed(gender, ideaGender) {
  return !gender || gender === 'any' || ideaGender === 'any' || gender === ideaGender;
}

/** Обчислює всі часткові критерії та інтегральну оцінку S(i). */
export function scoreIdea(idea, profile) {
  const factors = {
    interests: interestScore(profile.interests, idea.interests),
    occasion: occasionScore(profile.occasion, idea.occasions),
    budget: budgetScore(profile.budgetMin, profile.budgetMax, idea.priceMin, idea.priceMax),
    age: ageScore(profile.age, idea.ageMin, idea.ageMax),
    relationship: relationshipScore(profile.relationship, idea.relationships),
    popularity: popularityScore(idea.popularity)
  };

  let weighted = 0;
  for (const [key, weight] of Object.entries(WEIGHTS)) {
    weighted += weight * factors[key];
  }

  const typeMatch = !profile.types || profile.types.length === 0 || profile.types.includes(idea.type);
  const k = typeMatch ? 1 : TYPE_PENALTY;

  return { score: k * weighted, factors, typeMatch };
}

/** Жорсткі обмеження: ідея відкидається, якщо не проходить хоча б одне. */
export function isEligible(idea, profile, factors) {
  if (!genderAllowed(profile.gender, idea.gender)) return false;
  if (factors.age === 0) return false;
  if (profile.excludeIds && profile.excludeIds.includes(idea.id)) return false;
  if (profile.strictBudget && Number.isFinite(profile.budgetMax) && profile.budgetMax > 0 && idea.priceMin > profile.budgetMax) {
    return false;
  }
  return true;
}

/**
 * Жадібна диверсифікація: на кожному кроці обирається ідея з максимальною
 * скоригованою оцінкою S(i) · λ^n(c), де n(c) — кількість уже обраних ідей тієї ж категорії.
 */
export function diversify(scored, limit, lambda = DIVERSITY_LAMBDA) {
  const pool = [...scored];
  const picked = [];
  const perCategory = new Map();

  while (picked.length < limit && pool.length > 0) {
    let bestIndex = 0;
    let bestValue = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const used = perCategory.get(pool[i].idea.category) || 0;
      const value = pool[i].score * lambda ** used;
      if (value > bestValue) {
        bestValue = value;
        bestIndex = i;
      }
    }
    const [chosen] = pool.splice(bestIndex, 1);
    perCategory.set(chosen.idea.category, (perCategory.get(chosen.idea.category) || 0) + 1);
    picked.push(chosen);
  }
  return picked;
}

/** Текстові пояснення, чому ідею запропоновано. */
export function buildReasons(idea, profile, factors) {
  const reasons = [];
  const common = (profile.interests || []).filter((key) => idea.interests.includes(key));
  if (common.length > 0) {
    reasons.push(`Збігається з інтересами: ${common.map((key) => labelOf('interests', key)).join(', ')}`);
  }
  if (profile.occasion && factors.occasion === 1) {
    reasons.push(`Підходить для приводу «${labelOf('occasions', profile.occasion)}»`);
  }
  if (factors.budget === 1 && (profile.budgetMax || profile.budgetMin)) {
    reasons.push('Вкладається в бюджет');
  } else if (factors.budget < 1 && profile.budgetMax && idea.priceMin > profile.budgetMax) {
    reasons.push('Трохи перевищує бюджет');
  }
  if (profile.relationship && factors.relationship === 1) {
    reasons.push(`Доречно для: ${labelOf('relationships', profile.relationship).toLowerCase()}`);
  }
  if (idea.popularity >= 70) {
    reasons.push('Популярний вибір');
  }
  return reasons;
}

const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * Основна функція генерації рекомендацій.
 * @param {Array} ideas — база ідей
 * @param {Object} profile — нормалізована анкета
 * @returns {{ total: number, results: Array }}
 */
export function recommend(ideas, profile, { limit = DEFAULT_LIMIT } = {}) {
  const scored = [];

  for (const idea of ideas) {
    const { score, factors, typeMatch } = scoreIdea(idea, profile);
    if (!isEligible(idea, profile, factors)) continue;
    if (score < MIN_SCORE) continue;
    scored.push({ idea, score, factors, typeMatch });
  }

  scored.sort((a, b) => b.score - a.score || b.idea.popularity - a.idea.popularity);

  const selected = profile.diversify === false
    ? scored.slice(0, limit)
    : diversify(scored, limit);

  return {
    total: scored.length,
    results: selected.map(({ idea, score, factors, typeMatch }) => ({
      ideaId: idea.id,
      score: Math.round(score * 100),
      factors: Object.fromEntries(Object.entries(factors).map(([key, value]) => [key, round(value)])),
      typeMatch,
      reasons: buildReasons(idea, profile, factors)
    }))
  };
}

/**
 * Схожі ідеї: sim(a, b) = 0.6 · J(інтереси) + 0.25 · [та сама категорія] + 0.15 · J(приводи).
 */
export function similarIdeas(target, ideas, count = 4) {
  return ideas
    .filter((idea) => idea.id !== target.id)
    .map((idea) => ({
      idea,
      similarity:
        0.6 * jaccard(target.interests, idea.interests) +
        0.25 * (target.category === idea.category ? 1 : 0) +
        0.15 * jaccard(target.occasions, idea.occasions)
    }))
    .filter((entry) => entry.similarity > 0)
    .sort((a, b) => b.similarity - a.similarity || b.idea.popularity - a.idea.popularity)
    .slice(0, count)
    .map((entry) => ({ ...entry.idea, similarity: round(entry.similarity) }));
}
