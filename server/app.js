/**
 * Налаштування Express-застосунку: маршрути API, роздача зібраного клієнта, обробка помилок.
 */
import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { meta } from './lib/meta.js';
import { errorHandler, requestLogger } from './lib/http.js';
import { ideasRouter } from './routes/ideas.js';
import { generateRouter, historyRouter } from './routes/generate.js';
import { favoritesRouter } from './routes/favorites.js';
import { recipientsRouter } from './routes/recipients.js';
import { statsRouter } from './routes/stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');

export function createApp({ store, clientDist = CLIENT_DIST, logRequests = true } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  if (logRequests) app.use(requestLogger);

  // --- API ---
  app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
  app.get('/api/meta', (req, res) => res.json(meta));
  app.use('/api/ideas', ideasRouter(store));
  app.use('/api/generate', generateRouter(store));
  app.use('/api/history', historyRouter(store));
  app.use('/api/favorites', favoritesRouter(store));
  app.use('/api/recipients', recipientsRouter(store));
  app.use('/api/stats', statsRouter(store));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут API не знайдено' }));

  // --- Клієнтська частина (SPA) ---
  const indexHtml = path.join(clientDist, 'index.html');
  if (existsSync(indexHtml)) {
    app.use(express.static(clientDist));
    // Усі інші GET-запити віддають index.html — маршрутизацію виконує React Router.
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(indexHtml) : next()));
  } else {
    app.get('/', (req, res) =>
      res
        .type('html')
        .send('<meta charset="utf-8"><h2>Клієнтську частину ще не зібрано</h2><p>Виконайте <code>npm run build</code> і перезапустіть сервер.</p>')
    );
  }

  app.use(errorHandler);
  return app;
}
