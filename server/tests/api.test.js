/**
 * Інтеграційні тести REST API. Сервер запускається на випадковому порту
 * з тимчасовою текою даних, тому реальні дані не змінюються.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { createStore, ensureDataFiles } from '../lib/storage.js';

let server;
let baseUrl;
let dataDir;

async function api(method, url, body) {
  const res = await fetch(baseUrl + url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

before(async () => {
  dataDir = await mkdtemp(path.join(os.tmpdir(), 'gift-ideas-test-'));
  await ensureDataFiles(dataDir);
  const app = createApp({ store: createStore(dataDir), clientDist: path.join(dataDir, 'no-client'), logRequests: false });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(dataDir, { recursive: true, force: true });
});

const newIdea = {
  title: 'Тестовий подарунок', description: 'Опис тестового подарунка для API', category: 'hobby', type: 'thing',
  priceMin: 100, priceMax: 300, ageMin: 10, ageMax: 80, gender: 'any',
  interests: ['art'], occasions: ['birthday'], relationships: ['friend'], popularity: 10, icon: '🧪'
};

describe('API: довідники та каталог', () => {
  test('GET /api/health', async () => {
    const { status, body } = await api('GET', '/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
  });

  test('GET /api/meta повертає довідники', async () => {
    const { body } = await api('GET', '/api/meta');
    assert.equal(body.categories.length, 10);
    assert.equal(body.interests.length, 20);
  });

  test('GET /api/ideas — пагінація', async () => {
    const { body } = await api('GET', '/api/ideas?limit=10&page=2');
    assert.equal(body.items.length, 10);
    assert.equal(body.total, 100);
    assert.equal(body.pages, 10);
    assert.equal(body.page, 2);
  });

  test('GET /api/ideas — фільтри та сортування', async () => {
    const { body } = await api('GET', '/api/ideas?category=kitchen&priceMax=1000&sort=priceAsc&limit=100');
    assert.ok(body.total > 0);
    assert.ok(body.items.every((idea) => idea.category === 'kitchen' && idea.priceMin <= 1000));
    for (let i = 1; i < body.items.length; i++) assert.ok(body.items[i - 1].priceMin <= body.items[i].priceMin);
  });

  test('GET /api/ideas — пошук за текстом', async () => {
    const { body } = await api('GET', `/api/ideas?q=${encodeURIComponent('кава')}`);
    assert.ok(body.items.some((idea) => idea.title.toLowerCase().includes('кав')));
  });

  test('GET /api/ideas/:id повертає схожі ідеї', async () => {
    const { status, body } = await api('GET', '/api/ideas/i001');
    assert.equal(status, 200);
    assert.equal(body.similar.length, 4);
  });

  test('GET /api/ideas/:id — 404 для неіснуючої ідеї', async () => {
    const { status } = await api('GET', '/api/ideas/nope');
    assert.equal(status, 404);
  });

  test('невідомий маршрут API — 404', async () => {
    assert.equal((await api('GET', '/api/unknown')).status, 404);
  });
});

describe('API: керування ідеями (CRUD)', () => {
  let createdId;

  test('POST /api/ideas — помилка валідації', async () => {
    const { status, body } = await api('POST', '/api/ideas', { title: 'x' });
    assert.equal(status, 400);
    assert.ok(body.details.length > 0);
  });

  test('POST /api/ideas — створення', async () => {
    const { status, body } = await api('POST', '/api/ideas', newIdea);
    assert.equal(status, 201);
    assert.ok(body.id);
    createdId = body.id;
    const saved = JSON.parse(await readFile(path.join(dataDir, 'ideas.json'), 'utf8'));
    assert.ok(saved.some((idea) => idea.id === createdId), 'ідея має бути збережена у файлі');
  });

  test('PUT /api/ideas/:id — редагування', async () => {
    const { status, body } = await api('PUT', `/api/ideas/${createdId}`, { ...newIdea, title: 'Оновлена назва' });
    assert.equal(status, 200);
    assert.equal(body.title, 'Оновлена назва');
  });

  test('DELETE /api/ideas/:id — видалення разом з обраним', async () => {
    await api('POST', '/api/favorites', { ideaId: createdId });
    assert.equal((await api('DELETE', `/api/ideas/${createdId}`)).status, 204);
    assert.equal((await api('GET', `/api/ideas/${createdId}`)).status, 404);
    const favorites = (await api('GET', '/api/favorites')).body;
    assert.ok(!favorites.some((fav) => fav.ideaId === createdId));
  });

  test('некоректний JSON — 400', async () => {
    const res = await fetch(`${baseUrl}/api/ideas`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
    assert.equal(res.status, 400);
  });
});

describe('API: генерація та історія', () => {
  let entryId;

  test('POST /api/generate — релевантні результати', async () => {
    const { status, body } = await api('POST', '/api/generate', {
      age: 25, gender: 'male', relationship: 'friend', occasion: 'birthday',
      budgetMin: 500, budgetMax: 2000, interests: ['games', 'tech'], limit: 10
    });
    assert.equal(status, 201);
    assert.equal(body.results.length, 10);
    assert.ok(body.results.every((r) => r.idea.gender !== 'female'));
    assert.ok(body.results[0].score >= body.results[body.results.length - 1].score);
    assert.ok(body.results[0].reasons.length > 0);
    entryId = body.id;
  });

  test('POST /api/generate — «показати ще» не повторює ідеї', async () => {
    const first = (await api('GET', `/api/history/${entryId}`)).body;
    const shown = first.results.map((r) => r.ideaId);
    const { body } = await api('POST', '/api/generate', { ...first.profile, excludeIds: shown });
    assert.ok(body.results.every((r) => !shown.includes(r.ideaId)));
  });

  test('POST /api/generate — помилка валідації', async () => {
    const { status } = await api('POST', '/api/generate', { age: 500 });
    assert.equal(status, 400);
  });

  test('GET /api/history — список генерацій', async () => {
    const { body } = await api('GET', '/api/history');
    assert.ok(body.length >= 2);
    assert.ok(body[0].top.length > 0);
  });

  test('DELETE /api/history — очищення', async () => {
    assert.equal((await api('DELETE', '/api/history')).status, 204);
    assert.equal((await api('GET', '/api/history')).body.length, 0);
  });
});

describe('API: обране та отримувачі', () => {
  test('додавання в обране підвищує популярність', async () => {
    const before = (await api('GET', '/api/ideas/i010')).body.popularity;
    assert.equal((await api('POST', '/api/favorites', { ideaId: 'i010' })).status, 201);
    assert.equal((await api('POST', '/api/favorites', { ideaId: 'i010' })).status, 200, 'повторне додавання не дублює');
    const after = (await api('GET', '/api/ideas/i010')).body.popularity;
    assert.equal(after, before + 1);
    assert.equal((await api('DELETE', '/api/favorites/i010')).status, 204);
  });

  test('CRUD отримувачів і найближчі події', async () => {
    const created = await api('POST', '/api/recipients', { name: 'Тарас', relationship: 'friend', gender: 'male', birthday: '2004-05-10', interests: ['sport'] });
    assert.equal(created.status, 201);
    assert.equal(typeof created.body.age, 'number');

    const invalid = await api('POST', '/api/recipients', { name: '', relationship: 'stranger' });
    assert.equal(invalid.status, 400);

    const updated = await api('PUT', `/api/recipients/${created.body.id}`, { ...created.body, name: 'Тарас Г.' });
    assert.equal(updated.body.name, 'Тарас Г.');

    const upcoming = await api('GET', '/api/recipients/upcoming?days=366');
    assert.ok(upcoming.body.some((event) => event.recipientId === created.body.id));

    assert.equal((await api('DELETE', `/api/recipients/${created.body.id}`)).status, 204);
  });

  test('GET /api/stats', async () => {
    const { body } = await api('GET', '/api/stats');
    assert.equal(body.ideasTotal, 100);
    assert.equal(body.byCategory.reduce((s, c) => s + c.count, 0), 100);
  });
});
