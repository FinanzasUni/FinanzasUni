@echo off
rem Arranca la UI local del agente en http://localhost:8513
cd /d "%~dp0"
if not exist node_modules (
  echo Instalando dependencias...
  call npm install
)
if not exist .env (
  echo Falta el archivo .env: copia .env.example como .env y pon tu ANTHROPIC_API_KEY.
  copy .env.example .env >nul
  notepad .env
)
start "" http://localhost:8513
node server.js
pause
