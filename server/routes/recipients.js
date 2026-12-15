/**
 * Отримувачі подарунків (люди, яким користувач регулярно дарує подарунки) та календар подій.
 */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { validateRecipient } from '../services/validators.js';
import { ageFromBirthday, daysUntil, upcomingEvents } from '../services/calendar.js';
import { badRequest, intParam, notFound } from '../lib/http.js';

/** Додає обчислювані поля: вік і кількість днів до дня народження. */
export function withComputed(recipient, today = new Date()) {
  if (!recipient.birthday) return { ...recipient, age: null, daysToBirthday: null };
  const [, month, day] = recipient.birthday.split('-').map(Number);
  return {
    ...recipient,
    age: ageFromBirthday(recipient.birthday, today),
    daysToBirthday: daysUntil(month, day, today).days
  };
}

export function recipientsRouter(store) {
  const router = Router();

  router.get('/', async (req, res) => {
    const recipients = await store.recipients.all();
    res.json(recipients.map((r) => withComputed(r)).sort((a, b) => a.name.localeCompare(b.name, 'uk')));
  });

  router.get('/upcoming', async (req, res) => {
    const days = intParam(req.query.days, 60, 1, 366);
    res.json(upcomingEvents(await store.recipients.all(), new Date(), days));
  });

  router.get('/:id', async (req, res) => {
    const recipient = await store.recipients.findById(req.params.id);
    if (!recipient) throw notFound('Отримувача');
    res.json(withComputed(recipient));
  });

  router.post('/', async (req, res) => {
    const { value, errors } = validateRecipient(req.body);
    if (errors.length) throw badRequest(errors);
    const recipient = { id: `r-${randomUUID().slice(0, 8)}`, ...value, createdAt: new Date().toISOString() };
    await store.recipients.update((items) => {
      items.push(recipient);
    });
    res.status(201).json(withComputed(recipient));
  });

  router.put('/:id', async (req, res) => {
    const { value, errors } = validateRecipient(req.body);
    if (errors.length) throw badRequest(errors);
    const updated = await store.recipients.update((items) => {
      const index = items.findIndex((item) => item.id === req.params.id);
      if (index === -1) return null;
      items[index] = { ...items[index], ...value, updatedAt: new Date().toISOString() };
      return items[index];
    });
    if (!updated) throw notFound('Отримувача');
    res.json(withComputed(updated));
  });

  router.delete('/:id', async (req, res) => {
    const removed = await store.recipients.update((items) => {
      const index = items.findIndex((item) => item.id === req.params.id);
      if (index === -1) return false;
      items.splice(index, 1);
      return true;
    });
    if (!removed) throw notFound('Отримувача');
    res.status(204).end();
  });

  return router;
}
