@echo off
rem OBSOLETO: lo sustituye programar-ciclo.bat (tarea unica AF-Ciclo). No ejecutar los dos.
rem Crea dos tareas del Programador de tareas de Windows (ejecutar UNA vez, con doble clic):
rem   AF-Generar : cada 2 dias a las 08:00 -> npm run generar (pieza nueva en la cola, verificada)
rem   AF-Publicar: cada hora de 09:00 a 22:00 -> npm run publicar (pre-aviso, veto y publicacion; como maximo 1 pieza al dia)
rem Para quitarlas: programar-cada-2-dias.bat quitar
setlocal
set "DIR=%~dp0"
if "%DIR:~-1%"=="\" set "DIR=%DIR:~0,-1%"

if /i "%~1"=="quitar" (
  schtasks /Delete /TN "AF-Generar" /F
  schtasks /Delete /TN "AF-Publicar" /F
  goto :fin
)

if not exist "%DIR%\cola" mkdir "%DIR%\cola"
where node >nul 2>&1 || (echo No encuentro node en el PATH. & goto :fin)

schtasks /Create /TN "AF-Generar" /SC DAILY /MO 2 /ST 08:00 /F /TR "cmd /c cd /d \"%DIR%\" && npm run generar >> cola\tarea.log 2>&1"
schtasks /Create /TN "AF-Publicar" /SC DAILY /ST 09:00 /RI 60 /DU 13:00 /F /TR "cmd /c cd /d \"%DIR%\" && npm run publicar >> cola\tarea.log 2>&1"

echo.
echo Tareas creadas. Con PUBLICACION=aprobacion solo se publica lo que apruebes en la pestana Cola.
echo Sin IG_ACCESS_TOKEN el publicador solo hace pruebas en seco.
echo Nota: el PC debe estar encendido a esas horas (o activa "ejecutar lo antes posible" en las propiedades de la tarea).
:fin
pause
