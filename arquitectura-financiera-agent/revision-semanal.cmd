@echo off
rem Lo lanza la tarea AF-Revision-semanal (domingos 18:00, via ejecutar-oculto.vbs).
set "LOG=%~dp0cola\tarea.log"
cd /d "c:\Users\Usuario\OneDrive\Desktop\Claude"
claude -p "/marca-ciclo semana" --permission-mode acceptEdits --allowedTools "Read,Edit,Write,Glob,Grep,Bash(npm run *)" >> "%LOG%" 2>&1
