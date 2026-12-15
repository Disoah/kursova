import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ageFromBirthday, daysUntil, isValidDateString, upcomingEvents } from '../services/calendar.js';

const TODAY = new Date(2026, 11, 15); // 15 грудня 2026

describe('Календар подій', () => {
  test('перевірка формату дати', () => {
    assert.equal(isValidDateString('2000-02-29'), true);
    assert.equal(isValidDateString('2001-02-29'), false);
    assert.equal(isValidDateString('15.12.2026'), false);
  });

  test('днів до дати в цьому і наступному році', () => {
    assert.equal(daysUntil(12, 25, TODAY).days, 10);
    assert.equal(daysUntil(12, 15, TODAY).days, 0);
    assert.equal(daysUntil(1, 1, TODAY).days, 17);
  });

  test('вік за датою народження', () => {
    assert.equal(ageFromBirthday('2006-12-15', TODAY), 20);
    assert.equal(ageFromBirthday('2006-12-16', TODAY), 19);
  });

  test('найближчі події відсортовані та обмежені горизонтом', () => {
    const recipients = [
      { id: 'r1', name: 'Оля', birthday: '2005-12-20' },
      { id: 'r2', name: 'Іван', birthday: '1990-06-01' }
    ];
    const events = upcomingEvents(recipients, TODAY, 30);
    assert.equal(events[0].title, 'День народження: Оля');
    assert.equal(events[0].turnsAge, 21);
    assert.ok(events.every((e) => e.daysLeft <= 30));
    assert.ok(!events.some((e) => e.recipientId === 'r2'));
    for (let i = 1; i < events.length; i++) assert.ok(events[i - 1].daysLeft <= events[i].daysLeft);
  });
});
