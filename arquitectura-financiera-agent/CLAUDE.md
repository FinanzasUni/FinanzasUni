# Arquitectura Financiera — Agente IA

## Descripción
Agente de IA para preparar el contenido de Instagram y la newsletter de la marca personal **Arquitectura Financiera** (@arquitectura_financieralife).

## Stack técnico
- **Backend**: Node.js + Express (ESModules)
- **IA**: Anthropic SDK (`@anthropic-ai/sdk`), modelo `claude-sonnet-5-5` por defecto, configurable con `CLAUDE_MODEL` / `CLAUDE_EFFORT`
- **Frontend**: HTML/CSS/JS vanilla (sin frameworks)
- **Streaming**: Server-Sent Events (SSE)

## Contexto de marca
El agente **no tiene la marca escrita en el código**: en cada petición lee `../brand-profile.md` (raíz del repo) y lo usa como prompt de sistema. Para cambiar la voz, la audiencia o los límites, edita `brand-profile.md`; no hace falta reiniciar el servidor.

Todas las llamadas pasan por `streamClaude()` / `pedirTexto()` en `server.js`, que añaden el perfil, el modelo, el esfuerzo y la fallback del servidor (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`), y traducen los errores de la API a mensajes en español.

## Estructura del proyecto
```
arquitectura-financiera-agent/
├── server.js          # Backend Express + todos los endpoints
├── package.json
├── .env               # Claves (no subir a git)
├── .env.example       # Plantilla de variables de entorno
├── CLAUDE.md          # Este archivo
├── arrancar.bat · programar-ciclo.bat (+ .ps1, ciclo.cmd, revision-semanal.cmd, ejecutar-oculto.vbs) · programar-cada-2-dias.bat (obsoleto)
├── src/               # Flujo automático (ver sección siguiente)
├── contenido/         # calendario.json
├── cola/              # Piezas generadas (fuera de git)
└── public/
    └── index.html     # Frontend completo (UI del agente)
```

## Endpoints disponibles
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/generar-post` | Slides + caption + gancho |
| POST | `/api/generar-caption` | Solo la caption |
| POST | `/api/responder-comentario` | Respuesta a un comentario (Diego la revisa antes de enviarla) |
| POST | `/api/ideas-contenido` | 5 ideas de posts para la semana |
| POST | `/api/hashtags` | 5 hashtags (JSON, sin streaming) |
| POST | `/api/analizar-post` | Puntuación y feedback de un borrador, incluida la voz y los límites |
| POST | `/api/generar-newsletter` | Borrador de la newsletter (Substack) |
| POST | `/api/pack-semana` | Pack para Meta Business Suite a partir del calendario más reciente de `wiki/contenido/` (`calendario-*.md`), los guiones (`serie-reels-*.md`) y las imágenes de `posts-instagram/post-NN-*/` |
| GET | `/api/ig/perfil`, `/api/ig/media`, `/api/ig/comentarios/:id` | Instagram Graph API (necesita token, fase 2) |
| POST | `/api/ig/responder` | Publica una respuesta a un comentario en Instagram |
| GET/POST | `/api/cola`, `/api/cola/:id`, `/api/cola/:id/(caption|verificar|aprobar|rechazar|reabrir|aplazar|publicar)`, `/api/cola/generar` | Cola del flujo automático (ver sección siguiente) |
| GET/POST | `/api/historial` | Historial local en `datos.json` |

Los endpoints de generación usan **streaming SSE**: `{text}` con cada fragmento, `{error}` si algo falla y `{done}` al terminar.

## Flujo automático de contenido (una pieza cada 2 días)
Pipeline: **generar → renderizar → verificar → (Diego) aprobar → publicar**. Todo en `src/`:
| Archivo | Qué hace |
|---|---|
| `tema.js` | **Único sitio de colores, tipografías y tamaños** de las slides. Tras tocarlo: `npm run render -- <id>` |
| `plantillas.js` | HTML de cada tipo de slide (portada, texto, lista, dato, comparar, tabla, cierre), 1080x1350. **Estilo v2 «cinematográfico» (Diego, 2026-12-14)**: todo oscuro con brillo dorado; `*texto*` = dorado; `pieza.serie` y `pieza.parte` = etiqueta de serie arriba; portada con `slide.imagen` (archivo de la carpeta de la pieza, p. ej. `fondo.jpg` hecho con IA en Canva) y `slide.imagen_top` para bajarla |
| `render.js` | PNG con `playwright-core` usando Edge/Chrome del equipo (o `BROWSER_PATH`) |
| `generar.js` | Elige tema de `contenido/calendario.json` (o propone uno sin repetir `wiki/contenido/` y la cola); post (6-8 slides) o informe (3-5 con cifras fechadas, búsqueda web) |
| `verificar.js` | Comprobaciones locales (palabras de "Words we ban", ≤5 hashtags, cifras con fuente y fecha) + llamada a Claude con la lista de control |
| `cola.js` | `cola/AAAA-MM-DD-slug/`: PNG, `caption.txt`, `meta.json`, `pieza.json`. Estados: borrador, verificada, aprobada, publicada, rechazada, descartada |
| `publicar.js`, `hosting/` | Instagram Graph API (carrusel) y adaptadores de hosting de imágenes (`ninguno`, `carpeta`, `supabase`, `s3`; recomendado `supabase`, sin SDK, borra los archivos tras publicar) |
| `ciclo.js` | `npm run ciclo`: token → publicar → autocorregir bloqueadas → generar si toca → métricas (1/día). Candado `cola/ciclo.lock`, todo en `cola/registro.log` |
| `token.js` | Renueva el token de Instagram (>24 h y >7 días desde la última), reescribe solo la línea `IG_ACCESS_TOKEN=` del `.env`, estado en `cola/estado.json`; avisa si quedan <10 días. Nunca imprime el token |
| `metricas.js` | `npm run metricas`: perfil, insights, últimos 10 medios y comentarios nuevos (solo GET) → `cola/metricas/AAAA-MM-DD.json` y `cola/comentarios-pendientes.json` |
| `rutas-cola.js` | Endpoints de la pestaña **Cola** de la UI |
| `noticias.js` + `contenido/fuentes-noticias.json` | RSS editables (BOE, BCE, Europa Press, Cinco Días, Expansión; BdE/INE/AEAT/EFE por confirmar). Candidatas de las últimas 48 h; Claude elige y resume, el índice se valida contra la lista |
| `reel.js` + `plantillas-reel.js` | Reel 1080x1920: voz edge-tts por escena → frames con Playwright (`window.setT(t)`) → FFmpeg H.264+AAC, subtítulos quemados, portada, música opcional de `musica/` |
| `voz-propia.js` + `reels/scripts/voz_propia.py` | **Voz de Diego** (2026-12-13): `npm run voz -- <id> <grabación> [--quitar=a-b]` (Whisper medium; quitar = tramos sobrantes en segundos del voz.wav anterior) con `cola/<id>/guion-voz.json` (5 bloques = 5 escenas; `guion-voz.txt` para leer). Limpia el audio, recorta silencios >0,6 s, Whisper small con tiempos por palabra, −14 LUFS, cada escena dura lo que su bloque (`pieza.voz` → `reel.voz` → `timeline.js`). Guarda el vídeo previo en `video-sinvoz.mp4`; sin etiqueta IA (es su voz, no un clon). No cambia el estado |
| `historia.js` | Historia de aviso 1080x1920 tras cada publicación real (portada del post sobre fondo navy, «NUEVO POST/REEL» y «Míralo en el perfil 👆»; la API no admite stickers ni enlace). Se publica con `media_type=STORIES`; si falla, el post sigue publicado y se avisa. `HISTORIA=0` la desactiva (**desactivada desde el 2026-12-09, decisión de Diego**: él comparte el post en su historia a mano, con el enlace que llega en el aviso de publicada) |
| `avisos.js` | Avisos por correo (Gmail con contraseña de aplicación) + toast de Windows. Asunto `[AF]` + 🔴 urgente (veto 2 h antes, errores, token, descartada) / 🟢 info (creada, publicada con enlace) / 🔵 resumen. `AVISOS_SECO=1` imprime sin enviar. Si el correo falla solo se registra |
| `resumen.js`, `finstreak.js` | Resumen diario 🔵 desde las 21:00 (publicado, sale mañana, comentarios, seguidores/alcance, alumnos nuevos de FinStreak = solo un número, errores). Además, cada pasada del ciclo manda un 🟢 «Nuevo alumno en FinStreak» si alguien se ha registrado desde la última hora (`alertaAlumnos`, estado `finstreak_alerta_ultima`, solo el número). `npm run resumen [-- --seco]` |
| `newsletter.js`, `mailerlite.js`, `rutas-newsletter.js` | Newsletter de los jueves: se genera el miércoles (≥10:00) en `cola/newsletter/AAAA-MM-DD/` (html email-safe, md, contenido.json, meta.json); noticias de 7 días + píldora del curso sin repetir; verificación y autocorrección como las piezas; veto con aviso y sección «Newsletter» en la pestaña Cola. **Desde el 2026-12-09 se publica en Substack** (https://arquitecturafinanciera.substack.com, decisión de Diego: sin dominio hasta ver tracción): se genera también `substack.html` (HTML simple sin enlace de baja) y el aviso 🟢 «Newsletter lista para Substack» la adjunta con los pasos; Diego la pega y la programa para el jueves 08:00 (Substack no tiene API de publicación). **Desde el 2026-12-09 (noche) MailerLite está activo** (`NEWSLETTER_ENVIO=1`, dominio arquitecturafinancieralife.es verificado): `suscriptores.js` sincroniza en cada ciclo el consentimiento de FinStreak (`profiles.newsletter_optin`) con `MAILERLITE_GRUPO`, y la campaña solo se programa si el grupo tiene suscriptores; el aviso de veto adjunta también `substack.html` |

Tipos de pieza: `post`, `informe`, `noticia` (pilar «La noticia y tu bolsillo»: qué ha pasado / por qué importa / qué significa para ti) y `reel` (plantillas `dato-animado`, `noticia-30s`, `mito-vs-realidad`; voz sintética genérica, nunca un clon de Diego, con la etiqueta «Voz generada con IA» en pantalla y en el caption). Rotación sin calendario: `ROTACION`.

Comandos: `npm run generar [-- --simulado --forzar --tipo post|informe|noticia|reel --plantilla ... --tema "..."]` · `npm run publicar [-- <id> --seco --todas]` · `npm run verificar -- <id>` · `npm run render -- <id>` · `npm run cola` · `npm run ciclo [-- --seco]` · `npm run metricas` · `npm run corregir -- <id>` · `npm run newsletter [-- --simulado --forzar]` · `npm run resumen [-- --seco]` · `npm run aviso-prueba -- --seco`. `--simulado` usa contenido falso y no gasta API (las slides llevan la franja "SIMULADO").
- **Calendario** (`contenido/calendario.json`, lo mantiene el director de marca; si no existe se crea uno de ejemplo): `temas` (`tema`, `tipo` post|informe|auto, `pilar: "noticia"` = pieza de noticia, `angulo`, `fecha`, `estado`) y `reels` (`id`, `fecha`, `plantilla` o `a-elegir`, `tema`, `estado`). Cada pasada genera la pendiente más antigua cuya fecha ya llegó; si hay pendientes pero ninguna toca, no genera (`--forzar` adelanta). Sin pendientes, Claude propone. No se reescribe el formato: solo se marca `estado: hecho` y `pieza`.
- **Reglas**: editar el caption devuelve la pieza a borrador (hay que reverificar); solo se aprueba lo verificado; las piezas simuladas nunca se publican de verdad; sin `IG_ACCESS_TOKEN`/`IG_USER_ID` el publicador solo hace prueba en seco (queda en `meta.json` y `cola/registro.log`).
- **Modos de publicación** (`PUBLICACION` en .env): `aprobacion` (defecto) solo publica lo aprobado; **`veto`** (recomendado): lo verificado sale solo `VENTANA_VETO_HORAS` (12) después de generarse (08:00 → 20:00) si Diego no lo rechaza. Lo **BLOQUEADO** (no pasa la verificación, `meta.bloqueada`), rechazado o aplazado nunca sale. Como mucho una pieza al día en las pasadas automáticas. UI: rechazar, editar caption, aplazar 24 h, publicar ya.
- **Autocorrección** (`generar.js`, `npm run corregir -- <id>`): si la verificación da problemas, Claude corrige la pieza (2 intentos como máximo, cada uno en `meta.correcciones`); si sigue bloqueada pasa a `descartada`, se avisa y se genera el siguiente tema una vez. El ciclo la aplica también a las bloqueadas ya en cola.
- **Modo autónomo**: `PUBLICACION=veto`. Salvaguardas fijas: BLOQUEADA nunca sale · máx. 1 publicación al día · solo API oficial · respuestas a comentarios solo borradores · ningún mensaje directo. Tras 3 fallos de publicación en 24 h la pieza se detiene.
- **Programación**: `programar-ciclo.bat` (lo registra la sesión principal o Diego; `quitar` las borra): tarea `AF-Ciclo` cada hora de 08:00 a 22:00 con `-StartWhenAvailable`, sin ventana; `AF-Revision-semanal` domingos 18:00 (`/marca-ciclo semana`, solo si `claude` está en el PATH). `programar-cada-2-dias.bat` está obsoleto. Arranque de la UI: `arrancar.bat`.
- Configuración completa y paso a paso del token de Meta: runbook `Mi segundo Cerebro/wiki/tech/desarrollo/app-arquitectura-financiera.md`.

## Setup inicial
```bash
npm install
cp .env.example .env      # y pon tu ANTHROPIC_API_KEY
npm run dev
# http://localhost:8513
```

## Cómo añadir nuevas funcionalidades
1. Añadir el endpoint en `server.js` usando `streamClaude(res, prompt)` (o `pedirTexto` si no hace falta streaming)
2. Añadir el panel HTML en `public/index.html` dentro de `.content`
3. Añadir el botón de navegación en el sidebar con `onclick="showPanel('nuevo-id')"`
4. Añadir la función JS en el bloque `<script>` del frontend
5. Añadir el título en el objeto `panelTitles`

## Ideas de mejoras futuras (fase 2)
- [ ] Configurar la Instagram Graph API (cuenta profesional + app de Meta + token) — publicador escrito, pendiente de probar con token real
- [ ] Borradores de respuesta a comentarios que Diego aprueba con un clic
- [ ] Informe semanal de métricas (guardados, envíos, alcance)
- [x] Programar y publicar posts desde el agente (2026-12-09; imágenes en URL pública vía adaptador de hosting)
- [ ] Valorar pasar las tareas automáticas (informe semanal, revisión de comentarios) a un agente gestionado en platform.claude.com
