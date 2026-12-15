const numberFormat = new Intl.NumberFormat('uk-UA');

export const formatMoney = (value) => `${numberFormat.format(Math.round(value))} ₴`;

export function formatPrice(min, max) {
  if (min === max) return formatMoney(min);
  return `${numberFormat.format(min)}–${numberFormat.format(max)} ₴`;
}

export function formatBudget(min, max) {
  if (!min && !max) return 'Будь-який';
  if (min && max) return formatPrice(min, max);
  if (max) return `до ${formatMoney(max)}`;
  return `від ${formatMoney(min)}`;
}

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });

export const formatShortDate = (iso) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Українська множина: plural(5, ['день', 'дні', 'днів']) → 'днів'. */
export function plural(n, [one, few, many]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function daysLabel(days) {
  if (days === 0) return 'сьогодні';
  if (days === 1) return 'завтра';
  return `через ${days} ${plural(days, ['день', 'дні', 'днів'])}`;
}

export const yearsLabel = (n) => `${n} ${plural(n, ['рік', 'роки', 'років'])}`;

export function genderLabel(gender) {
  return { male: 'Чоловік', female: 'Жінка' }[gender] || 'Будь-хто';
}
