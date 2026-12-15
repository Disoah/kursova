/**
 * Допоміжні засоби для HTTP: помилки з кодом статусу, обробник помилок, логер запитів.
 */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (details) =>
  new HttpError(400, 'Дані не пройшли перевірку', Array.isArray(details) ? details : [details]);

export const notFound = (what = 'Запис') => new HttpError(404, `${what} не знайдено`);

/** Ціле число з рядка запиту в межах [min; max] або значення за замовчуванням. */
export function intParam(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

export function requestLogger(req, res, next) {
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    if (!req.originalUrl.startsWith('/api')) return;
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${ms.toFixed(1)} мс)`);
  });
  next();
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некоректний JSON у тілі запиту' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Занадто великий запит' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Внутрішня помилка сервера' });
}
