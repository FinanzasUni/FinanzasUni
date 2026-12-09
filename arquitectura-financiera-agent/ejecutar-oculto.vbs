' Ejecuta un .cmd sin ventana visible. Uso: wscript.exe ejecutar-oculto.vbs "ruta\al\archivo.cmd"
CreateObject("WScript.Shell").Run "cmd /c """ & WScript.Arguments(0) & """", 0, True
