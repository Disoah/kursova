/**
 * REST API ідей подарунків: перегляд каталогу з фільтрами, деталі, створення, редагування, видалення.
 */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { validateIdea } from '../services/validators.js';
import { similarIdeas } from '../services/recommender.js';
import { badRequest, intParam, notFound } from '../lib/http.js';

const SORTERS = {
  popular: (a, b) => b.popularity - a.popularity,
  priceAsc: (a, b) => a.priceMin - b.priceMin || a.priceMax - b.priceMax,
  priceDesc: (a, b) => b.priceMax - a.priceMax || b.priceMin - a.priceMin,
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
  title: (a, b) => a.title.localeCompare(b.title, 'uk')
};

/** Фільтрація каталогу за параметрами рядка запиту. */
export function filterIdeas(items, query) {
  const { q, category, type, interest, occasion, relationship, gender } = query;
  const priceMin = Number(query.priceMin);
  const priceMax = Number(query.priceMax);
  let result = items;

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    result = result.filter((idea) => `${idea.title} ${idea.description}`.toLowerCase().includes(needle));
  }
  if (category) result = result.filter((idea) => idea.category === category);
  if (type) result = result.filter((idea) => idea.type === type);
  if (interest) result = result.filter((idea) => idea.interests.includes(interest));
  if (occasion) result = result.filter((idea) => idea.occasions.includes(occasion));
  if (relationship) result = result.filter((idea) => idea.relationships.includes(relationship));
  if (gender && gender !== 'any') result = result.filter((idea) => idea.gender === 'any' || idea.gender === gender);
  if (query.priceMin && Number.isFinite(priceMin)) result = result.filter((idea) => idea.priceMax >= priceMin);
  if (query.priceMax && Number.isFinite(priceMax)) result = result.filter((idea) => idea.priceMin <= priceMax);
  return result;
}

export function ideasRouter(store) {
  const router = Router();

  router.get('/', async (req, res) => {
    const page = intParam(req.query.page, 1, 1, 100000);
    const limit = intParam(req.query.limit, 12, 1, 100);
    const sorter = SORTERS[req.query.sort] || SORTERS.popular;

    const items = filterIdeas(await store.ideas.all(), req.query).sort(sorter);
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;

    res.json({ items: items.slice(start, start + limit), total, page, pages, limit });
  });

  router.get('/:id', async (req, res) => {
    const ideas = await store.ideas.all();
    const idea = ideas.find((item) => item.id === req.params.id);
    if (!idea) throw notFound('Ідею');
    res.json({ ...idea, similar: similarIdeas(idea, ideas, 4) });
  });

  router.post('/', async (req, res) => {
    const { value, errors } = validateIdea(req.body);
    if (errors.length) throw badRequest(errors);
    const idea = { id: `i-${randomUUID().slice(0, 8)}`, ...value, createdAt: new Date().toISOString() };
    await store.ideas.update((items) => {
      items.push(idea);
    });
    res.status(201).json(idea);
  });

  router.put('/:id', async (req, res) => {
    const { value, errors } = validateIdea(req.body);
    if (errors.length) throw badRequest(errors);
    const updated = await store.ideas.update((items) => {
      const index = items.findIndex((item) => item.id === req.params.id);
      if (index === -1) return null;
      items[index] = { ...items[index], ...value, updatedAt: new Date().toISOString() };
      return items[index];
    });
    if (!updated) throw notFound('Ідею');
    res.json(updated);
  });

  router.delete('/:id', async (req, res) => {
    const removed = await store.ideas.update((items) => {
      const index = items.findIndex((item) => item.id === req.params.id);
      if (index === -1) return false;
      items.splice(index, 1);
      return true;
    });
    if (!removed) throw notFound('Ідею');
    // Видаляємо ідею і з обраного, щоб не залишалося «висячих» посилань.
    await store.favorites.update((items) => {
      for (let i = items.length - 1; i >= 0; i--) {
        if (items[i].ideaId === req.params.id) items.splice(i, 1);
      }
    });
    res.status(204).end();
  });

  return router;
}
