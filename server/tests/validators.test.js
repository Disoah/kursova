import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateIdea, validateProfile, validateRecipient } from '../services/validators.js';

const validIdea = {
  title: 'Нова ідея', description: 'Достатньо довгий опис ідеї', category: 'books', type: 'thing',
  priceMin: 100, priceMax: 200, ageMin: 10, ageMax: 50, gender: 'any',
  interests: ['reading'], occasions: ['birthday'], relationships: ['friend']
};

describe('Валідація', () => {
  test('коректна ідея проходить перевірку', () => {
    const { errors, value } = validateIdea(validIdea);
    assert.deepEqual(errors, []);
    assert.equal(value.popularity, 50);
    assert.equal(value.icon, '🎁');
  });

  test('ідея з помилками повертає список помилок', () => {
    const { errors } = validateIdea({ ...validIdea, title: 'А', priceMin: 500, priceMax: 100, category: 'unknown', occasions: [] });
    assert.ok(errors.length >= 4, errors.join('; '));
  });

  test('анкета: значення за замовчуванням і нормалізація', () => {
    const { errors, value } = validateProfile({ age: '25', budgetMax: '1000', interests: ['tech', 'tech'] });
    assert.deepEqual(errors, []);
    assert.equal(value.age, 25);
    assert.equal(value.budgetMax, 1000);
    assert.deepEqual(value.interests, ['tech']);
    assert.equal(value.limit, 12);
    assert.equal(value.diversify, true);
  });

  test('анкета: невалідні значення', () => {
    const { errors } = validateProfile({ age: -3, budgetMin: 2000, budgetMax: 100, occasion: 'xmas', limit: 100 });
    assert.ok(errors.length >= 4, errors.join('; '));
  });

  test('отримувач: дата народження в майбутньому', () => {
    const { errors } = validateRecipient({ name: 'Тест', relationship: 'friend', birthday: '2999-01-01' });
    assert.equal(errors.length, 1);
  });
});
