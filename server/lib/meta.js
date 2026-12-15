/**
 * Довідники системи: категорії, інтереси, приводи, типи стосунків, типи подарунків.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const META_FILE = path.join(__dirname, '..', 'config', 'meta.json');

export const meta = Object.freeze(JSON.parse(readFileSync(META_FILE, 'utf8')));

/** Множина допустимих ключів довідника, напр. keysOf('interests'). */
export function keysOf(group) {
  return new Set((meta[group] || []).map((item) => item.key));
}

/** Назва елемента довідника українською, напр. labelOf('occasions', 'birthday'). */
export function labelOf(group, key) {
  const item = (meta[group] || []).find((entry) => entry.key === key);
  return item ? item.label : key;
}
