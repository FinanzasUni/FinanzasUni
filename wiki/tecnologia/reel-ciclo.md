---
tipo: tecnologia
fecha_creacion: 2026-12-09
fecha_actualizacion: 2026-12-09
fuentes: [arquitectura-financiera-agent/src/reel-texto.js, estrategia/reel-diario, tecnologia/reel-plantilla]
---

# Reels sin voz en el ciclo automático (runbook)

Integración de la plantilla [[tecnologia/reel-plantilla]] en `npm run ciclo`. **Desactivada por defecto**: con `REELS_ACTIVOS` ausente o a 0 el ciclo es exactamente el de antes.

## Cómo se activa
1. Poner `REELS_ACTIVOS=1` en `arquitectura-financiera-agent/.env` (la línea `=0` está en `.env.example`). Nada más: el programador AF-Ciclo no cambia.
2. Comprobar antes con `npm run generar -- --simulado --tipo reel-texto --subtipo explicador` (y `noticia`) y `npm run ciclo -- --seco`.
3. Desactivar: volver a 0.

## Qué cambia con REELS_ACTIVOS=1
- **Una pieza al día, alternando**: si la última pieza real fue reel sin voz, hoy toca post (calendario de siempre); si no, reel. Si hoy no hay post en el calendario, sale reel. Generación cada ≥ 20 h (antes 47 h). Veto de 12 h y tope de 1 publicación/día sin cambios.
- **Hueco del sábado** (`calendario.json` → `reel_ciclo.hueco_diego_dias`, por defecto `[6]`): el flujo no genera ese día; el reel de Diego en cámara queda fuera de este desarrollo.
- **Reel explicador** (por defecto): tema de `contenido/explicadores.json` (18 temas del curso, estado pendiente → hecho). Agotada la lista, Claude propone un tema atemporal sin repetir. Cifras solo como ejemplo rotulado, con cuenta exacta.
- **Reel de noticia**: solo mié-vie (`noticia_dias`) y si no hay otra noticia esa semana natural (`noticia_max_semana`: 1, cuenta reels **y** carruseles de noticia; el calendario aparta sus piezas de noticia cuando se agota). Claude descubre en RSS, abre la **fuente oficial** con búsqueda web y devuelve URL, fecha y cifra. Se rechaza si el dominio no es oficial (INE, BdE, BCE, BOE, AEAT, SEPE, Seg. Social, Eurostat, .gob.es, europa.eu) o el dato tiene > 14 días. Si no es viable, cae a explicador.
- La lista antigua `reels` (voz, R1-R7) del calendario se ignora y `ROTACION` ya no genera reels con voz.

## Flujo de un reel
`reel-texto.js`: Claude → JSON (`pieza.json`, `reel.json`) → `reels/render.mjs` (Remotion) → `cola/<id>/video.mp4` + `portada.jpg/png` → verificación normal (`verificar.js`, con comprobaciones propias: sin etiqueta de voz, fuente oficial y fecha, cifra de explicador = ejemplo o con fuente, duración 25-50 s; en noticias el verificador abre la fuente con búsqueda web) → autocorrección (2 intentos) → veto → `publicar.js`.
- Meta: `tipo: "reel"`, `formato: "texto"`, `subtipo: explicador|noticia`.
- Hosting: el MP4 y la portada JPEG se suben con el adaptador `hosting/` (Supabase ya soporta `video/mp4`; se borran tras publicar). Publicación: `media_type=REELS`, `video_url`, `cover_url`, espera a `FINISHED`, `media_publish`. **Sin probar contra Meta** (solo prueba en seco).
- Esquema JSON: la escena 2 se llama `base` («qué ha pasado» en noticia, «cómo funciona» en explicador; `ocurrido` sigue valiendo) y `tipo: noticia|explicador`. En explicador, fuente, fecha y cifra son opcionales.

## Comandos
`npm run generar -- [--simulado] --tipo reel-texto --subtipo explicador|noticia [--tema "..."]` · `npm run render -- <id>` · `npm run ciclo -- --seco`. Pruebas con `COLA_DIR` y `EXPLICADORES` apuntando a una carpeta aparte (si no, un reel real entra en la cola de producción).

## Pruebas (2026-12-09, cola `pruebas-reels/cola/`)
- Explicador: `2026-12-09-cafe-gasto-hormiga/video.mp4`, 35,1 s, verificada.
- Noticia (IPC adelantado nov 2026, INE 27-11-2026, 4,1 %): `2026-12-09-ipc-noviembre-4-1/video.mp4`, 39,2 s, verificada con la fuente abierta.
- ffprobe: h264 High 1080x1920 30 fps yuv420p + aac LC 48 kHz estéreo. La noticia cuesta ~80 k tokens de entrada solo en la verificación (búsqueda web).

## Pendiente
Activar (Diego) · probar un reel real en Meta con `--seco` primero y la primera publicación vigilada · valorar si 80 k tokens por verificación de noticia compensan.
