import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  WEIGHTS, diceCoefficient, jaccard, interestScore, occasionScore, budgetScore,
  ageScore, relationshipScore, scoreIdea, diversify, recommend, similarIdeas
} from '../services/recommender.js';

const makeIdea = (overrides = {}) => ({
  id: 'x1', title: 'Тест', description: 'Опис тестової ідеї', category: 'gadgets', type: 'thing',
  priceMin: 500, priceMax: 1000, ageMin: 10, ageMax: 60, gender: 'any',
  interests: ['tech'], occasions: ['birthday'], relationships: ['friend'], popularity: 50,
  ...overrides
});

describe('Часткові критерії', () => {
  test('сума вагових коефіцієнтів дорівнює 1', () => {
    const sum = Object.values(WEIGHTS).reduce((s, w) => s + w, 0);
    assert.ok(Math.abs(sum - 1) < 1e-9);
  });

  test('коефіцієнт Дайса', () => {
    assert.equal(diceCoefficient(['a', 'b'], ['a', 'b']), 1);
    assert.equal(diceCoefficient(['a'], ['b']), 0);
    assert.equal(diceCoefficient(['a', 'b', 'c'], ['a']), 0.5);
    assert.equal(diceCoefficient([], ['a']), 0);
  });

  test('коефіцієнт Жаккара', () => {
    assert.equal(jaccard(['a', 'b'], ['b', 'c']), 1 / 3);
    assert.equal(jaccard([], []), 0);
  });

  test('інтереси: нейтральні значення', () => {
    assert.equal(interestScore([], ['tech']), 0.5);
    assert.equal(interestScore(['tech'], []), 0.4);
  });

  test('привід: точний збіг, універсальна ідея, невідповідність', () => {
    assert.equal(occasionScore('birthday', ['birthday']), 1);
    assert.equal(occasionScore('birthday', ['no_reason']), 0.5);
    assert.equal(occasionScore('wedding', ['birthday']), 0);
    assert.equal(occasionScore(undefined, ['birthday']), 0.5);
  });

  test('бюджет: перетин, перевищення, дешевша ідея', () => {
    assert.equal(budgetScore(400, 800, 500, 1000), 1);
    assert.equal(budgetScore(undefined, undefined, 5000, 9000), 1);
    const over = budgetScore(0, 1000, 1200, 2000);
    assert.ok(over < 1 && over > 0.5, `оцінка ${over}`);
    assert.ok(budgetScore(0, 1000, 3000, 4000) < 0.01);
    assert.equal(budgetScore(1000, 2000, 300, 500), 0.6 + 0.4 * 0.5);
  });

  test('вік: усередині діапазону та лінійне спадання', () => {
    assert.equal(ageScore(30, 18, 60), 1);
    assert.equal(ageScore(undefined, 18, 60), 1);
    assert.equal(ageScore(13, 18, 60), 0.5);
    assert.equal(ageScore(80, 18, 60), 0);
  });

  test('стосунки', () => {
    assert.equal(relationshipScore('friend', ['friend']), 1);
    assert.equal(relationshipScore('parent', ['friend']), 0.3);
  });
});

describe('Інтегральна оцінка', () => {
  test('ідеальний збіг дає оцінку близьку до максимуму', () => {
    const idea = makeIdea({ popularity: 100 });
    const { score } = scoreIdea(idea, {
      interests: ['tech'], occasion: 'birthday', budgetMin: 0, budgetMax: 1000, age: 20, relationship: 'friend'
    });
    assert.equal(Math.round(score * 100), 100);
  });

  test('штраф за небажаний тип подарунка', () => {
    const idea = makeIdea();
    const base = scoreIdea(idea, { types: [] }).score;
    const penalized = scoreIdea(idea, { types: ['experience'] }).score;
    assert.ok(Math.abs(penalized - base * 0.8) < 1e-9);
  });
});

describe('Генерація рекомендацій', () => {
  const ideas = [
    makeIdea({ id: 'a', category: 'gadgets', interests: ['tech'], popularity: 90 }),
    makeIdea({ id: 'b', category: 'gadgets', interests: ['tech'], popularity: 80 }),
    makeIdea({ id: 'c', category: 'gadgets', interests: ['tech'], popularity: 70 }),
    makeIdea({ id: 'd', category: 'books', interests: ['tech', 'reading'], popularity: 60 }),
    makeIdea({ id: 'e', category: 'beauty', gender: 'female', interests: ['tech'] }),
    makeIdea({ id: 'f', category: 'games', ageMin: 5, ageMax: 10, interests: ['tech'] }),
    makeIdea({ id: 'g', category: 'kitchen', priceMin: 5000, priceMax: 8000, interests: ['tech'] })
  ];
  const profile = { interests: ['tech'], occasion: 'birthday', budgetMax: 1500, age: 25, gender: 'male', relationship: 'friend' };

  test('результати відсортовані за спаданням оцінки', () => {
    const { results } = recommend(ideas, { ...profile, diversify: false });
    for (let i = 1; i < results.length; i++) {
      assert.ok(results[i - 1].score >= results[i].score);
    }
  });

  test('жорсткі фільтри: стать і вік', () => {
    const ids = recommend(ideas, profile).results.map((r) => r.ideaId);
    assert.ok(!ids.includes('e'), 'жіноча ідея не має потрапити до чоловіка');
    assert.ok(!ids.includes('f'), 'дитяча ідея не має потрапити до дорослого');
  });

  test('суворий бюджет відкидає дорожчі ідеї', () => {
    const ids = recommend(ideas, { ...profile, strictBudget: true }).results.map((r) => r.ideaId);
    assert.ok(!ids.includes('g'));
  });

  test('виключені ідеї не повертаються повторно', () => {
    const ids = recommend(ideas, { ...profile, excludeIds: ['a', 'b'] }).results.map((r) => r.ideaId);
    assert.ok(!ids.includes('a') && !ids.includes('b'));
  });

  test('ліміт кількості результатів', () => {
    assert.equal(recommend(ideas, profile, { limit: 2 }).results.length, 2);
  });

  test('диверсифікація піднімає ідею з іншої категорії', () => {
    const scored = [
      { idea: { category: 'gadgets' }, score: 0.9 },
      { idea: { category: 'gadgets' }, score: 0.85 },
      { idea: { category: 'books' }, score: 0.8 }
    ];
    const picked = diversify(scored, 2);
    assert.deepEqual(picked.map((p) => p.idea.category), ['gadgets', 'books']);
  });

  test('схожі ідеї не містять саму ідею і впорядковані за схожістю', () => {
    const similar = similarIdeas(ideas[0], ideas, 3);
    assert.equal(similar.length, 3);
    assert.ok(similar.every((idea) => idea.id !== 'a'));
    assert.ok(similar[0].similarity >= similar[1].similarity);
  });
});
