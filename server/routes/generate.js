/**
 * Генерація ідей за анкетою та історія генерацій.
 */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { validateProfile } from '../services/validators.js';
import { recommend } from '../services/recommender.js';
import { badRequest, notFound } from '../lib/http.js';

export const HISTORY_LIMIT = 50;

/** Підставляє повні дані ідей у збережений результат (видалені ідеї пропускаються). */
export function populateEntry(entry, ideas) {
  const byId = new Map(ideas.map((idea) => [idea.id, idea]));
  return {
    ...entry,
    results: entry.results
      .filter((result) => byId.has(result.ideaId))
      .map((result) => ({ ...result, idea: byId.get(result.ideaId) }))
  };
}

export function generateRouter(store) {
  const router = Router();

  router.post('/', async (req, res) => {
    const { value: profile, errors } = validateProfile(req.body);
    if (errors.length) throw badRequest(errors);

    let recipient = null;
    if (profile.recipientId) {
      recipient = await store.recipients.findById(profile.recipientId);
      if (!recipient) throw notFound('Отримувача');
    }

    const ideas = await store.ideas.all();
    const { total, results } = recommend(ideas, profile, { limit: profile.limit });

    const { excludeIds, ...savedProfile } = profile;
    const entry = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      profile: savedProfile,
      recipientName: recipient ? recipient.name : null,
      excludedCount: excludeIds.length,
      total,
      results
    };

    await store.history.update((items) => {
      items.unshift(entry);
      if (items.length > HISTORY_LIMIT) items.length = HISTORY_LIMIT;
    });

    res.status(201).json(populateEntry(entry, ideas));
  });

  return router;
}

export function historyRouter(store) {
  const router = Router();

  router.get('/', async (req, res) => {
    const [history, ideas] = await Promise.all([store.history.all(), store.ideas.all()]);
    const byId = new Map(ideas.map((idea) => [idea.id, idea]));
    res.json(
      history.map((entry) => ({
        id: entry.id,
        createdAt: entry.createdAt,
        profile: entry.profile,
        recipientName: entry.recipientName,
        total: entry.total,
        count: entry.results.length,
        top: entry.results
          .filter((result) => byId.has(result.ideaId))
          .slice(0, 3)
          .map((result) => ({ id: result.ideaId, title: byId.get(result.ideaId).title, icon: byId.get(result.ideaId).icon, score: result.score }))
      }))
    );
  });

  router.get('/:id', async (req, res) => {
    const entry = await store.history.findById(req.params.id);
    if (!entry) throw notFound('Запис історії');
    res.json(populateEntry(entry, await store.ideas.all()));
  });

  router.delete('/:id', async (req, res) => {
    const removed = await store.history.update((items) => {
      const index = items.findIndex((item) => item.id === req.params.id);
      if (index === -1) return false;
      items.splice(index, 1);
      return true;
    });
    if (!removed) throw notFound('Запис історії');
    res.status(204).end();
  });

  router.delete('/', async (req, res) => {
    await store.history.update((items) => {
      items.length = 0;
    });
    res.status(204).end();
  });

  return router;
}
