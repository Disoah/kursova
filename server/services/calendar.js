/**
 * Календар подій: дні народження отримувачів і загальні свята.
 * Усі розрахунки ведуться в датах без часу (UTC), щоб уникнути зсувів через часові пояси.
 */

export const HOLIDAYS = Object.freeze([
  { month: 1, day: 1, title: 'Новий рік', occasion: 'new_year' },
  { month: 2, day: 14, title: 'День закоханих', occasion: 'valentine' },
  { month: 3, day: 8, title: 'Міжнародний жіночий день', occasion: 'march8' },
  { month: 10, day: 1, title: 'День захисників і захисниць України', occasion: 'defenders_day' },
  { month: 12, day: 6, title: 'День святого Миколая', occasion: 'new_year' },
  { month: 12, day: 25, title: 'Різдво', occasion: 'new_year' }
]);

const DAY_MS = 24 * 60 * 60 * 1000;

/** Перетворює Date або рядок YYYY-MM-DD на «чисту» дату (UTC-північ). */
export function toDateOnly(value = new Date()) {
  if (typeof value === 'string') {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
}

export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Кількість днів до найближчого настання дати (місяць, день), 0 — сьогодні. */
export function daysUntil(month, day, today = new Date()) {
  const base = toDateOnly(today);
  let next = new Date(Date.UTC(base.getUTCFullYear(), month - 1, day));
  if (next < base) next = new Date(Date.UTC(base.getUTCFullYear() + 1, month - 1, day));
  return { days: Math.round((next - base) / DAY_MS), date: next };
}

/** Повний вік за датою народження. */
export function ageFromBirthday(birthday, today = new Date()) {
  if (!isValidDateString(birthday)) return null;
  const birth = toDateOnly(birthday);
  const now = toDateOnly(today);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const hadBirthday =
    now.getUTCMonth() > birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() >= birth.getUTCDate());
  if (!hadBirthday) age--;
  return age;
}

const iso = (date) => date.toISOString().slice(0, 10);

/**
 * Найближчі події в межах горизонту (днів): дні народження отримувачів + свята.
 * Відсортовані за кількістю днів до події.
 */
export function upcomingEvents(recipients, today = new Date(), horizonDays = 60) {
  const events = [];

  for (const recipient of recipients) {
    if (!isValidDateString(recipient.birthday)) continue;
    const [, month, day] = recipient.birthday.split('-').map(Number);
    const { days, date } = daysUntil(month, day, today);
    if (days > horizonDays) continue;
    const currentAge = ageFromBirthday(recipient.birthday, today);
    events.push({
      kind: 'birthday',
      title: `День народження: ${recipient.name}`,
      date: iso(date),
      daysLeft: days,
      occasion: 'birthday',
      recipientId: recipient.id,
      turnsAge: days === 0 ? currentAge : currentAge + 1
    });
  }

  for (const holiday of HOLIDAYS) {
    const { days, date } = daysUntil(holiday.month, holiday.day, today);
    if (days > horizonDays) continue;
    events.push({
      kind: 'holiday',
      title: holiday.title,
      date: iso(date),
      daysLeft: days,
      occasion: holiday.occasion
    });
  }

  return events.sort((a, b) => a.daysLeft - b.daysLeft || a.title.localeCompare(b.title, 'uk'));
}
