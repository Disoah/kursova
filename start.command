#!/bin/bash
# Запуск «Генератора ідей для подарунків» на macOS / Linux.
# Подвійний клік у Finder (або в Терміналі: bash start.command)

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js не знайдено. Встановіть LTS-версію з https://nodejs.org і запустіть файл ще раз."
  read -r -p "Натисніть Enter, щоб закрити..."
  exit 1
fi

# Якщо пакети встановлювались на іншій ОС (напр., папку скопіювали з Windows) — перевстановлюємо.
MARK="$(uname -s)-$(uname -m)"
if [ ! -f node_modules/.os-mark ] || [ "$(cat node_modules/.os-mark)" != "$MARK" ]; then
  echo "Встановлення пакетів (лише перший раз)..."
  rm -rf node_modules client/node_modules
  npm install || { read -r -p "Помилка встановлення. Enter — закрити"; exit 1; }
  echo "$MARK" > node_modules/.os-mark
fi

echo "Збирання клієнтської частини..."
npm run build || { read -r -p "Помилка збирання. Enter — закрити"; exit 1; }

(sleep 2 && open "http://localhost:3000") >/dev/null 2>&1 &
npm start
