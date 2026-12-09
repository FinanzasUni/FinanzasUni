@echo off
rem Lo lanza la tarea AF-Ciclo (via ejecutar-oculto.vbs, sin ventana). Un ciclo: token, publicar, generar, metricas.
cd /d "%~dp0"
call npm run ciclo >> cola\tarea.log 2>&1
