param([string]$Accion = "instalar")
$ErrorActionPreference = "Stop"
$dir = $PSScriptRoot
$vbs = Join-Path $dir "ejecutar-oculto.vbs"
$usuario = "$env:USERDOMAIN\$env:USERNAME"

if ($Accion -eq "quitar") {
  foreach ($n in "AF-Ciclo", "AF-Revision-semanal", "AF-Generar", "AF-Publicar") {
    if (Get-ScheduledTask -TaskName $n -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $n -Confirm:$false; Write-Host "Quitada: $n" }
  }
  return
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host "No encuentro node en el PATH."; exit 1 }
New-Item -ItemType Directory -Force -Path (Join-Path $dir "cola") | Out-Null
# Las tareas del sistema antiguo duplicarian la generacion
foreach ($n in "AF-Generar", "AF-Publicar") {
  if (Get-ScheduledTask -TaskName $n -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $n -Confirm:$false; Write-Host "Quitada la tarea obsoleta: $n" }
}

$principal = New-ScheduledTaskPrincipal -UserId $usuario -LogonType Interactive -RunLevel Limited
$ajustes = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1)

# AF-Ciclo: cada hora de 08:00 a 22:00 (14 h + 1 min para que entre la de las 22:00)
$trigger = New-ScheduledTaskTrigger -Daily -At "08:00"
$rep = (New-ScheduledTaskTrigger -Once -At "08:00" -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Hours 14 -Minutes 1)).Repetition
$trigger.Repetition = $rep
$accion1 = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "`"$vbs`" `"$(Join-Path $dir 'ciclo.cmd')`"" -WorkingDirectory $dir
Register-ScheduledTask -TaskName "AF-Ciclo" -Action $accion1 -Trigger $trigger -Settings $ajustes -Principal $principal -Force | Out-Null
Write-Host "Creada: AF-Ciclo (cada hora, 08:00-22:00)"

# AF-Revision-semanal: si hay claude en el PATH o en la extension de VS Code
$claudeExt = Get-ChildItem (Join-Path $env:USERPROFILE ".vscode/extensions") -Directory -Filter "anthropic.claude-code-*" -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName "resources/native-binary/claude.exe") }
if ((Get-Command claude -ErrorAction SilentlyContinue) -or $claudeExt) {
  $t2 = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At "18:00"
  $a2 = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "`"$vbs`" `"$(Join-Path $dir 'revision-semanal.cmd')`"" -WorkingDirectory $dir
  Register-ScheduledTask -TaskName "AF-Revision-semanal" -Action $a2 -Trigger $t2 -Settings $ajustes -Principal $principal -Force | Out-Null
  Write-Host "Creada: AF-Revision-semanal (domingos 18:00)"
} else {
  Write-Host "AVISO: 'claude' no esta en el PATH; no se crea AF-Revision-semanal (solo AF-Ciclo)."
}
