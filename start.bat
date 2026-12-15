@echo off
chcp 65001 >nul
rem Запуск «Генератора ідей для подарунків» на Windows (подвійний клік).
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не знайдено. Встановіть LTS-версію з https://nodejs.org
  pause
  exit /b 1
)

set MARK=Windows-%PROCESSOR_ARCHITECTURE%
set CURRENT=
if exist node_modules\.os-mark set /p CURRENT=<node_modules\.os-mark
if not "%CURRENT%"=="%MARK%" (
  echo Встановлення пакетів ^(лише перший раз^)...
  if exist node_modules rmdir /s /q node_modules
  if exist client\node_modules rmdir /s /q client\node_modules
  call npm install || (pause & exit /b 1)
  > node_modules\.os-mark echo %MARK%
)

echo Збирання клієнтської частини...
call npm run build || (pause & exit /b 1)

start "" http://localhost:3000
call npm start
