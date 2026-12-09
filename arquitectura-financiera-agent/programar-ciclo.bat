@echo off
rem Registra las tareas del Programador de Windows (PowerShell Register-ScheduledTask). Ejecutar UNA vez.
rem   AF-Ciclo            : cada hora de 08:00 a 22:00 (npm run ciclo), con StartWhenAvailable, sin ventana.
rem   AF-Revision-semanal : domingos 18:00, claude -p "/marca-ciclo semana" (solo si `claude` esta en el PATH).
rem Para quitarlas: programar-ciclo.bat quitar
rem (programar-cada-2-dias.bat esta OBSOLETO: este lo sustituye y elimina AF-Generar/AF-Publicar si existen.)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0programar-ciclo.ps1" %*
pause
