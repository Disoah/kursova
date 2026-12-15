/**
 * Точка входу сервера «Генератор ідей для подарунків».
 * Запуск: npm start  (порт можна змінити змінною середовища PORT).
 */
import { createApp } from './app.js';
import { createStore, ensureDataFiles } from './lib/storage.js';

const PORT = Number(process.env.PORT) || 3000;

const dataDir = await ensureDataFiles();
const app = createApp({ store: createStore(dataDir) });

const server = app.listen(PORT, () => {
  console.log('🎁 Генератор ідей для подарунків запущено');
  console.log(`   Відкрийте у браузері: http://localhost:${PORT}`);
  console.log(`   Дані зберігаються в: ${dataDir}`);
  console.log('   Зупинити сервер: Ctrl + C');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Порт ${PORT} уже зайнятий. Закрийте іншу програму або вкажіть інший порт, напр.: PORT=3001 npm start`);
    process.exit(1);
  }
  throw err;
});
