/**
 * Скидання даних до початкового стану: npm run seed
 * Перезаписує ideas.json, favorites.json, history.json, recipients.json вмістом із server/seed.
 */
import { ensureDataFiles } from '../lib/storage.js';

const dir = await ensureDataFiles(undefined, { reset: true });
console.log(`Дані відновлено до початкового стану: ${dir}`);
