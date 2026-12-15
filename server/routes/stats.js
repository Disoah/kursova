/**
 * Статистика системи: розподіл ідей за категоріями й типами, популярні запити.
 */
import { Router } from 'express';
import { meta } from '../lib/meta.js';

/** Підрахунок частот значень; повертає відсортований масив { key, label, count }. */
export function countBy(values, group) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return (meta[group] || [])
    .map((item) => ({ key: item.key, label: item.label, count: counts.get(item.key) || 0 }))
    .sort((a, b) => b.count - a.count);
}

export function computeStats(ideas, history, favorites) {
  const prices = ideas.map((idea) => (idea.priceMin + idea.priceMax) / 2);
  const budgets = history
    .map((entry) => entry.profile.budgetMax)
    .filter((value) => Number.isFinite(value) && value > 0);
  const favoriteCounts = new Map();
  for (const fav of favorites) favoriteCounts.set(fav.ideaId, (favoriteCounts.get(fav.ideaId) || 0) + 1);

  return {
    ideasTotal: ideas.length,
    generations: history.length,
    favoritesTotal: favorites.length,
    averagePrice: prices.length ? Math.round(prices.reduce((s, p) => s + p, 0) / prices.length) : 0,
    averageBudget: budgets.length ? Math.round(budgets.reduce((s, b) => s + b, 0) / budgets.length) : null,
    byCategory: countBy(ideas.map((idea) => idea.category), 'categories'),
    byType: countBy(ideas.map((idea) => idea.type), 'types'),
    topInterests: countBy(history.flatMap((entry) => entry.profile.interests || []), 'interests').filter((x) => x.count > 0).slice(0, 8),
    topOccasions: countBy(history.map((entry) => entry.profile.occasion).filter(Boolean), 'occasions').filter((x) => x.count > 0).slice(0, 6),
    topIdeas: [...ideas]
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 5)
      .map((idea) => ({ id: idea.id, title: idea.title, icon: idea.icon, popularity: idea.popularity }))
  };
}

export function statsRouter(store) {
  const router = Router();
  router.get('/', async (req, res) => {
    const [ideas, history, favorites] = await Promise.all([
      store.ideas.all(),
      store.history.all(),
      store.favorites.all()
    ]);
    res.json(computeStats(ideas, history, favorites));
  });
  return router;
}
