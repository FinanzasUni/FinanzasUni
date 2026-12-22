# Reels «La noticia y tu bolsillo» (plantilla Remotion)

Reel de solo texto en pantalla, sin voz: 1080x1920, 30 fps, 30-45 s, H.264 + AAC (silencioso, o música libre de `../musica/` al 10 %).

## Render
```
cd arquitectura-financiera-agent/reels
npm install                       # solo la primera vez
npm run reel -- ejemplos/ejemplo-2026-12-09.json            # -> output/<nombre>.mp4
npm run reel -- mi.json salida.mp4 --sin-musica
npm run reel -- mi.json --still=12                           # PNG del segundo 12 (revisión)
npm run studio                                               # previsualización en vivo
```
La primera vez Remotion descarga su Chrome Headless Shell (~130 MB). Sin APIs ni coste.

## JSON (un archivo por reel)
Ver `ejemplos/ejemplo-2026-12-09.json`. Campos: `fecha` (AAAA-MM-DD, del dato), `fuente`, `ejemplo` (true = pone la marca EJEMPLO en pantalla), y `escenas` con `gancho`, `ocurrido`, `significa`, `puedes`, `cierre`.
- Cada escena: `texto` (usa `**así**` para resaltar en dorado). `ocurrido` lleva `cifra: {valor, decimales, prefijo, sufijo, etiqueta}`; `puedes` admite `pasos` (hasta 3); `cierre` admite `cta` y `aviso`.
- Fuente y fecha salen en pantalla en la escena `ocurrido`.
- Límites de caracteres (texto): gancho 120, ocurrido 170, significa 200, puedes 160, cierre 120.
- Duración por escena = 1,2 s + palabras / 3,2 por s (+ extras); si el total queda fuera de 30-45 s se reparte o comprime (error si necesita comprimir más de un 12 %).

## Archivos
`render.mjs` (CLI) · `src/Reel.jsx` (diseño) · `src/timeline.js` (duraciones) · `src/validar.js` · `public/fonts/` (Playfair, DM Mono, Syne, locales) · `output/` (MP4).
Licencia Remotion: el render usa `free-license` (uso individual).

---

# Reel semanal «La semana, en 60 segundos» (composición `Semanal`)

1080x1920, 30 fps, <= 60 s, con **voz IA** (etiqueta «Voz generada con IA» siempre en pantalla), subtítulos palabra a palabra y 10 escenas: gancho «adivina» (3 opciones y cuenta atrás) · sting 2 s · 3 noticias · bolsa (6-8 activos, barras y ▲▼, resolución del adivina) · cartera modelo (3 carteras, contador animado, rótulo «Cartera modelo ficticia, no es una recomendación») · «Comenta 1, 2 o 3» + «Envíaselo a quien invierte» · la semana que viene (3 citas) · cierre «Cada domingo, 19:00». Diseño: [[reel-semanal]] (wiki/estrategia).

## Generar un episodio (un solo comando)
```
cd arquitectura-financiera-agent/reels
npm run semanal -- ejemplos/semanal-ep02.json ../../output/reel-semanal/2026-12-20/semanal-ep02.mp4
```
Hace: validar JSON -> voz (edge-tts, gratis) -> render Remotion -> mezcla de audio a -14 LUFS (AAC, faststart). Unos 95 s en este equipo. La voz se cachea en `%TEMP%\af-semanal-voz\<nombre-del-json>` (mismo texto y voz = no se regenera).
Opciones: `--solo-validar` · `--still=12,31,42` (PNG de esos segundos, sin vídeo) · `--voz=sin` (sin audio ni subtítulos, solo texto) · `--voz-nombre=es-ES-ElviraNeural` · `--rate=+10%` · `--pitch=+0Hz` · `--proveedor=edge|elevenlabs|local`. Previsualización: `npm run studio` y elegir `Semanal`.
Si pasa de 60 s da error: acortar el guion hablado (frases cortas; el TTS tarda ~2,3 palabras/s con cifras) o subir `--rate`.

## Esquema del JSON (`ejemplos/semanal-ejemplo.json`)
- `ejemplo` (bool): true pone «EJEMPLO, DATOS FICTICIOS» en pantalla. En un episodio real, false u omitir. `episodio` (entero) · `semana {desde, hasta}` (AAAA-MM-DD).
- `adivina`: `pregunta` (<= 90 car., `**así**` = dorado) · `opciones` (3; deben existir con el mismo nombre en `bolsa.activos`) · `respuesta` (una de las opciones y la de mayor % entre ellas; lo comprueba el validador) · `voz`.
- `noticias` (exactamente 3): `titular` (<= 8 palabras) · `icono` (`es ue us euro casa cesta empleo energia tipos grafico`, dibujados en SVG) · `cifra {valor, antes?, decimales, prefijo?, sufijo?, etiqueta}` (cuenta de `antes` a `valor`) · `significa` (<= 90 car.) · `fuente` y `fecha` (obligatorias, salen en el pie) · `voz` (lista de 1-2 frases; la 2.ª hace aparecer «significa»).
- `bolsa`: `activos` (6-8 de `{nombre, pct}` con el % semanal; el pie de cada tablero) · `fuente` (cierre del viernes, hora y fuente) · `voz` (2 frases: tablero y resolución).
- `cartera`: `base_eur` · `rotulo` (opcional) · `carteras` (3 de `{nombre, pct, acumulado?, composicion:[{n,p}]}`, la composición suma 100) · `voz` (3 frases, una por cartera).
- `interaccion`: `pregunta`, `envio`, `voz` · `proxima.citas` (3 de `{fecha, texto}`; el día de la semana se calcula) y `voz` (3 frases) · `cierre {cita, cta?, aviso?, voz}`.
- `voz`: texto o lista de frases; **cada frase es un MP3** y marca cuándo aparece cada elemento. Escribir las cifras como se leen (el TTS lee bien «3,4 %»; las horas como «19:00» no, mejor «las siete de la tarde»). Orientativo: <= 100-140 palabras.
- Los datos reales los fija el flujo semanal ([[reel-semanal]] §9) y pasan por `verificador-financiero` antes de renderizar.

## Voz
- **Por defecto**: `es-ES-AlvaroNeural` con `rate +10%` (edge-tts 7.4.2 en `%USERPROFILE%\.claude\video-env`, gratis, sin clave). Muestras de comparación en `output/reel-semanal/plantilla-prueba/voces/`.
- **Voz de pago (ElevenLabs), sin rehacer nada**: `scripts/voz_semanal.py` ya trae el proveedor `elevenlabs` (usa `/with-timestamps`). Se activa con `ELEVENLABS_API_KEY` (y `ELEVENLABS_VOICE_ID` o `--voz-nombre=<id>`) en el entorno y `--proveedor=elevenlabs`. No se ha ejecutado nunca; requiere el OK de Diego (coste).
- Voz grabada por Diego (opción secundaria, no implementada): `voz-diego.m4a` -> `whisper.exe voz-diego.m4a --model small --language es --word_timestamps True --output_format json`, y trocear por frases en el mismo formato `manifest.json` que escribe `voz_semanal.py` (`clave, idx, texto, archivo, dur, palabras:[{w,t0,t1}]`). Un nuevo proveedor solo tiene que devolver ese manifiesto.
- Sin música (la carpeta `../musica/` no tiene pistas con licencia). Zona segura: contenido y 80-960 px de ancho, 410-1280 de alto; subtítulos 1295-1465; ticker y progreso encima de los 350 px inferiores.

## Voz local (IA en el PC, gratis, sin claves) - 2026-12-12
Entorno aparte: `%USERPROFILE%\.venvs\tts-local` (Python 3.11, torch 2.6.0+cu124, chatterbox-tts 0.1.7, kokoro 0.9.4, transformers 5.2.0, setuptools<81 porque Perth necesita `pkg_resources`). No toca `video-env`. Licencias: Chatterbox Multilingual (Resemble AI) MIT en código y pesos; Kokoro-82M Apache 2.0. Descartados por licencia no comercial: XTTS-v2 (CPML), F5-TTS base, Fish Speech (CC-BY-NC). Avisos: Chatterbox incrusta una marca de agua inaudible (Perth); Kokoro usa espeak-ng (GPL-3) como fonemizador en español, solo como librería de G2P.
- Script: `scripts/voz_local.py` (texto o frases -> WAV 24 kHz + tiempos por palabra). Los motores no dan tiempos: se obtienen con Whisper small (`video-env`, una sola llamada para todas las frases) y se alinean con las palabras del guion (difflib; lo no reconocido se reparte por caracteres). Normaliza cifras antes de sintetizar («2,9 %» -> «2 coma 9 por ciento»; sin normalizar, Whisper oye «2, 9%» o peor).
- Un episodio con voz local: `npm run semanal -- ejemplos/semanal-ep02.json salida.mp4 --proveedor=local --voz-nombre=kokoro:em_alex` (sin `--voz-nombre`, usa `kokoro:em_alex`). Otros nombres: `kokoro:ef_dora`, `kokoro:em_santa`, `chatterbox`, `chatterbox-expresivo`, o libre `chatterbox:exag=0.5,cfg=0.5,seed=1,ref=<wav sintetico>`. Caché en `%TEMP%\af-semanal-voz\<json>` (WAV).
- Sin el pipeline: `%USERPROFILE%\.venvs\tts-local\Scripts\python.exe -I scripts\voz_local.py --texto "Hola" --salida x.wav --voz-nombre kokoro:em_alex`.
- Clonación: prohibido clonar voces de personas reales. Referencia usada en Chatterbox: `voces-v2/kokoro-em_alex.wav` (voz sintética de Kokoro, Apache 2.0). Etiqueta «Voz generada con IA» obligatoria.
- Muestras y métricas: `output/reel-semanal/voces-v2/` y [[produccion-video]] (wiki/contenido).

## Archivos nuevos
`render-semanal.mjs` (CLI) · `src/Semanal.jsx` (diseño) · `src/semanal-lib.js` (escenas, duraciones, validación) · `scripts/voz_semanal.py` (voz y tiempos) · `ejemplos/semanal-ejemplo.json`. No se ha tocado `render.mjs`, `Reel.jsx` ni el ciclo.

---

# Reel semanal v2 (composición `SemanalV2`, estilo «tipo vídeo»)

Misma serie y mismas reglas que la v1 (`Semanal`), pero como línea de tiempo de **28-30 planos de 1,2-3,3 s**: vídeo de archivo con empuje lento y oscurecido a navy (o fondo generado), cortes secos entre noticias, una sola sacudida (la caída del S&P), textos que entran de golpe (escala y desenfoque), contadores, líneas y barras animadas, un tablero de bolsa que revela bitcoin, subtítulos palabra a palabra (Syne ExtraBold 72 px, palabra activa en dorado), ticker fijo, etiqueta «Voz generada con IA» todo el vídeo y efectos de sonido sintéticos. Diseño: `wiki/estrategia/reel-semanal-estilo-v2.md`. No toca la v1, el ciclo ni la cola.

## Comando único
```
cd arquitectura-financiera-agent/reels
npm run semanal2 -- ../../output/reel-semanal/2026-12-20/episodio-01-v2.json ../../output/reel-semanal/2026-12-20/prueba-v2.mp4
```
Hace: validar JSON -> clips (`scripts/clips.mjs`, Pixabay) -> voz por plano (`voz_semanal.py`, por defecto `--proveedor=local` con Chatterbox expresividad media, elegida por Diego el 12-12) -> render Remotion -> sonidos FFmpeg + lecho -> mezcla (voz -14 LUFS, lecho ~20 dB por debajo) -> AAC. Escribe junto al JSON `assets.json` y `creditos.txt`. Falla si pasa de 60 s.
Opciones: `--solo-validar` · `--still=0.5,5,18.9` (PNG de esos segundos, sin vídeo) · `--clips=pixabay|pexels|no` (`no` = solo fondos generados) · `--proveedor=edge --voz-nombre=es-ES-AlvaroNeural` (voz gratis de respaldo; con edge conviene `--rate=+18%`) · `--sin-musica` · `--voz=sin`. Previsualización: `npm run studio` y elegir `SemanalV2` (usa `ejemplos/semanal-v2-ejemplo.json`, marcado como ejemplo).
Sonidos sueltos: `node scripts/sonidos_v2.mjs <carpeta>` (whoosh, tic, pop, ding, sting, golpe grave, riser y lecho; todo síntesis propia sin derechos). Música de terceros: no se usa; si algún día hay una pista con licencia en `../musica/`, se añade en `render-semanal-v2.mjs`.

## Esquema del JSON v2 (`ejemplos/semanal-v2-ejemplo.json`)
Raíz: `episodio`, `semana {desde, hasta}`, `ejemplo`, `ticker [{n, pct}]`, `cartera {base_eur, rotulo}` (el rótulo debe decir «ficticia»), `planos [...]`.
Cada plano: `id` único · `tipo` · `voz` (una frase; el plano dura lo que la voz, con mínimo `dur`) · `dur` (s mínimos) · `fx` · `sfx` · `clip` · `politico` · `rotulo` (true = muestra el rótulo de cartera modelo) · `verificar` (texto para el verificador; se imprime al renderizar).
- `tipo`: `slam` (texto, sub, size) · `opciones` (pregunta, 3 opciones, cuenta atrás 3-2-1) · `sting` · `numero` (n, texto) · `contador` (desde, valor, dec, sufijo, tono oro|sube|baja, flecha, etiqueta, fuente) · `texto` (texto, fuente) · `linea` (dos puntos, pct, etiqueta) · `barras` (items [{n, pct}], cascada, titulo, pie) · `foco` (nombre, pct) · `tablero` (items, fase oculto|revela, revelar) · `cartera` (nombre, pct, euros) · `anillo` (composicion [{n, p}], pct, euros) · `botones` · `avion` · `calendario` (dias, foco, desde, citas) · `cierre`.
- `fx`: `"nombre@segundos:arg"` con `destello` (arg rojo|oro|blanco), `glitch`, `sacudida`, `deslizar`. `sfx`: `[{t, s, v?}]` con `s` en whoosh, tic, ding, golpe, riser, pop, sting (`t` en s desde el inicio del plano).
- `clip`: `{q: [consultas de 1-2 palabras en inglés], fondo: gradiente|particulas|cuadricula|velas, tendencia?, excluir?: [ids], igual?: "idPlano"}`. `q: []` = siempre fondo generado.
- **`politico: true|false` es obligatorio en todo plano con clip.** Debe ser `true` en bancos centrales, tipos, impuestos, aranceles, presupuestos y elecciones (Pexels y Pixabay no admiten personas en contexto político): ahí solo se aceptan clips abstractos o de skyline y cualquier clip dudoso se sustituye por un fondo generado.

## Clips de archivo (`scripts/clips.mjs`)
- **Con clave** (`PIXABAY_API_KEY` en `arquitectura-financiera-agent/.env`; Pexels, si algún día hay clave, con `PEXELS_API_KEY` y `--clips=pexels`): busca por plano (todas las palabras de la consulta deben estar en las etiquetas del clip), elige 3-8 s y >= 1080 p (vertical, u horizontal recortable; mejor sin ampliar), **descarga** a `reels/cache/clips/<proveedor>/` y nunca enlaza en remoto. Cachea las búsquedas 24 h (límite de Pixabay: 100 peticiones/min; la pausa entre peticiones va incluida) y no repite descargas ni clips entre planos. Registra en `assets.json` URL, id, autor, licencia («Pixabay Content License»), fecha, consulta y `revision_manual`, y escribe `creditos.txt` («Vídeos: Pixabay»). El cierre en pantalla añade «Vídeos: Pixabay» solo si hay clips.
- **Filtros automáticos** (por etiquetas, sin visión): se descartan logos/marcas, personas (cualquier palabra de persona), temas ajenos y clips de más de 8 s; las manos y las posibles pantallas o marcas quedan `revision_manual: true`. **No detectan caras ni logos dentro de la imagen**: antes de publicar hay que mirar los clips (`assets.json` -> `url`) y, si alguno no vale, añadir su id a `clip.excluir` del plano y repetir.
- **Sin clave**, sin red o sin clip válido en un plano: fondo generado (gradiente, partículas, cuadrícula en movimiento o velas sintéticas con la nota «Gráfico decorativo: no son datos»). El vídeo renderiza igual. Nunca se usan imágenes que finjan ser el suceso real; con clips, el pie dice «Imágenes de archivo ilustrativas».
- Prohibido usar el contenido para entrenar o evaluar modelos de IA (`ia_entrenamiento: false` en cada asset).

## Archivos nuevos
`render-semanal-v2.mjs` (CLI) · `src/SemanalV2.jsx` (diseño) · `src/v2-lib.js` (planos, subtítulos, validación) · `scripts/clips.mjs` · `scripts/sonidos_v2.mjs` · `ejemplos/semanal-v2-ejemplo.json` · `cache/` (clips descargados; no versionar). En `Root.jsx` solo se añadió la composición `SemanalV2`.

## Semanal con la voz de Diego (2026-12-13)
```
python scripts/voz_propia.py <grabacion> <guion-voz.json> <carpeta>/voz [--quitar a-b]   # limpia, recorta, Whisper, -14 LUFS
python scripts/voz_segmentos.py <carpeta>/voz <guion-voz.json> <carpeta>/voz/manifest.json  # una frase por escena
npm run semanal -- <ep.json> <salida.mp4> --manifest=<carpeta>/voz/manifest.json
```
`guion-voz.json` = 9 bloques con `clave` (gancho, n1, n2, n3, bolsa, cartera, pregunta, proxima, cierre). En el JSON del episodio, `"voz_ia": false` quita la etiqueta «VOZ GENERADA CON IA» y `cartera.decimales` fija los decimales de la cartera. Tope del semanal: 75 s (Diego, 2026-12-13). Subtítulos con las palabras del guion (verificado) y los tiempos de Whisper.

## Reels v2 con la voz de Diego (2026-12-20)
- `npm run semanal2 -- <plan.json> <salida.mp4> --manifest=<carpeta>/voz/manifest.json`: usa la voz grabada (manifest de `voz_segmentos.py`, `clave` = id del plano) en vez de TTS.
- `formato: "reel"` en el plan = reel suelto: 10-34 planos, `serie` obligatoria (etiqueta arriba a la derecha), sin ticker, episodio ni cartera. Ejemplo: `ejemplos/reel-voz-ejemplo.json`. Tope 75 s.
- Subtítulos en bloques de ≤3 palabras y ≤17 caracteres; los contadores ajustan el tamaño a la cifra.
- `clips-vetados.json`: ids de Pixabay que no deben volver a salir nunca (personas, temas que no vienen a cuento).
- `scripts/identificar_voz.py <audios...>`: transcribe los primeros 12 s de cada audio para saber a qué guion corresponde (lo usa `src/reel-voz.js`).
