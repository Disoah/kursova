/**
 * Обрані ідеї користувача.
 */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { badRequest, notFound } from '../lib/http.js';

export function favoritesRouter(store) {
  const router = Router();

  router.get('/', async (req, res) => {
    const [favorites, ideas] = await Promise.all([store.favorites.all(), store.ideas.all()]);
    const byId = new Map(ideas.map((idea) => [idea.id, idea]));
    res.json(
      favorites
        .filter((fav) => byId.has(fav.ideaId))
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
        .map((fav) => ({ ...fav, idea: byId.get(fav.ideaId) }))
    );
  });

  router.post('/', async (req, res) => {
    const ideaId = req.body?.ideaId;
    if (typeof ideaId !== 'string' || !ideaId) throw badRequest('Не вказано ideaId');
    const note = typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 300) : '';

    const idea = await store.ideas.findById(ideaId);
    if (!idea) throw notFound('Ідею');

    const existing = (await store.favorites.all()).find((fav) => fav.ideaId === ideaId);
    if (existing) return res.json({ ...existing, idea });

    const favorite = { id: randomUUID(), ideaId, note, addedAt: new Date().toISOString() };
    await store.favorites.update((items) => {
      items.push(favorite);
    });
    // Додавання в обране підвищує популярність ідеї (максимум 100).
    await store.ideas.update((items) => {
      const target = items.find((item) => item.id === ideaId);
      if (target) target.popularity = Math.min(100, target.popularity + 1);
    });
    res.status(201).json({ ...favorite, idea });
  });

  router.patch('/:ideaId', async (req, res) => {
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 300) : '';
    const updated = await store.favorites.update((items) => {
      const target = items.find((fav) => fav.ideaId === req.params.ideaId);
      if (!target) return null;
      target.note = note;
      return target;
    });
    if (!updated) throw notFound('Обрану ідею');
    res.json(updated);
  });

  router.delete('/:ideaId', async (req, res) => {
    const removed = await store.favorites.update((items) => {
      const index = items.findIndex((fav) => fav.ideaId === req.params.ideaId);
      if (index === -1) return false;
      items.splice(index, 1);
      return true;
    });
    if (!removed) throw notFound('Обрану ідею');
    res.status(204).end();
  });

  return router;
}
