@echo off
rem Lo lanza la tarea AF-Revision-semanal (domingos 18:00, via ejecutar-oculto.vbs).
rem Busca claude en el PATH y, si no, el de la extension de VS Code mas reciente (su carpeta cambia con cada actualizacion).
setlocal
set "LOG=%~dp0cola\tarea.log"
set "CLAUDE_EXE="
for /f "delims=" %%i in ('where claude 2^>nul') do if not defined CLAUDE_EXE set "CLAUDE_EXE=%%i"
if not defined CLAUDE_EXE for /f "delims=" %%d in ('dir /b /ad /o-n "%USERPROFILE%\.vscode\extensions\anthropic.claude-code-*" 2^>nul') do if not defined CLAUDE_EXE if exist "%USERPROFILE%\.vscode\extensions\%%d\resources\native-binary\claude.exe" set "CLAUDE_EXE=%USERPROFILE%\.vscode\extensions\%%d\resources\native-binary\claude.exe"
if not defined CLAUDE_EXE (echo %date% %time% revision semanal: no encuentro claude >> "%LOG%" & exit /b 1)
cd /d "c:\Users\Usuario\OneDrive\Desktop\Claude"
echo %date% %time% revision semanal con "%CLAUDE_EXE%" >> "%LOG%"
"%CLAUDE_EXE%" -p "/marca-ciclo semana" --permission-mode acceptEdits --allowedTools "Read,Edit,Write,Glob,Grep,Bash(npm run *)" >> "%LOG%" 2>&1
