/**
 * Шар збереження даних у локальних JSON-файлах.
 * Кожна колекція (ідеї, обране, історія, отримувачі) зберігається в окремому файлі.
 * Дані кешуються в пам'яті, а запис на диск виконується послідовно (черга),
 * щоб паралельні запити не пошкодили файл.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const SEED_DIR = path.join(__dirname, '..', 'seed');
export const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data');

/** Файли колекцій та їхній початковий вміст (якщо немає seed-файлу). */
export const COLLECTION_FILES = {
  ideas: 'ideas.json',
  favorites: 'favorites.json',
  history: 'history.json',
  recipients: 'recipients.json'
};

export function resolveDataDir(dataDir) {
  if (dataDir) return path.resolve(dataDir);
  if (process.env.DATA_DIR) return path.resolve(process.env.DATA_DIR);
  return DEFAULT_DATA_DIR;
}

/**
 * Створює теку даних і копіює початкові дані з seed,
 * якщо якогось файлу ще немає (перший запуск).
 */
export async function ensureDataFiles(dataDir, { reset = false } = {}) {
  const dir = resolveDataDir(dataDir);
  await fs.mkdir(dir, { recursive: true });

  for (const file of Object.values(COLLECTION_FILES)) {
    const target = path.join(dir, file);
    const exists = await fileExists(target);
    if (exists && !reset) continue;

    const seedFile = path.join(SEED_DIR, file);
    const content = (await fileExists(seedFile))
      ? await fs.readFile(seedFile, 'utf8')
      : '[]\n';
    await fs.writeFile(target, content, 'utf8');
  }
  return dir;
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/** Колекція записів, що зберігається в одному JSON-файлі. */
export class JsonCollection {
  constructor(filePath) {
    this.filePath = filePath;
    this.cache = null;
    this.loading = null;
    this.writeQueue = Promise.resolve();
  }

  async load() {
    if (this.cache) return this.cache;
    if (!this.loading) {
      this.loading = fs.readFile(this.filePath, 'utf8').then((raw) => {
        const parsed = JSON.parse(raw);
        this.cache = Array.isArray(parsed) ? parsed : [];
        return this.cache;
      });
    }
    return this.loading;
  }

  /** Повертає копію всіх записів (зовнішній код не може змінити кеш). */
  async all() {
    return structuredClone(await this.load());
  }

  async findById(id) {
    const items = await this.load();
    const found = items.find((item) => item.id === id);
    return found ? structuredClone(found) : null;
  }

  /**
   * Змінює колекцію через синхронну функцію mutator(items) і зберігає результат.
   * Повертає те, що повернула mutator.
   */
  async update(mutator) {
    const items = await this.load();
    const result = mutator(items);
    await this.persist();
    return result === undefined ? undefined : structuredClone(result);
  }

  persist() {
    const snapshot = JSON.stringify(this.cache, null, 2);
    this.writeQueue = this.writeQueue
      .catch(() => {})
      .then(() => fs.writeFile(this.filePath, snapshot + '\n', 'utf8'));
    return this.writeQueue;
  }
}

/** Створює набір колекцій для вказаної теки даних. */
export function createStore(dataDir) {
  const dir = resolveDataDir(dataDir);
  const store = {};
  for (const [name, file] of Object.entries(COLLECTION_FILES)) {
    store[name] = new JsonCollection(path.join(dir, file));
  }
  return store;
}
