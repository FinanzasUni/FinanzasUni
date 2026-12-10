---
tipo: tecnologia
fecha_creacion: 2026-12-09
fecha_actualizacion: 2026-12-09
fuentes: [arquitectura-financiera-agent/reels/README.md, estrategia/reel-diario, marca/imagen-renovada-2026-12]
---

# Plantilla de vídeo del reel diario (runbook)

Plantilla reutilizable del reel «La noticia y tu bolsillo» ([[estrategia/reel-diario]]): solo texto, sin voz, coste cero. Código en `arquitectura-financiera-agent/reels/` (Remotion 4.0.549 + FFmpeg). No toca `reel.js` ni el resto del flujo.

## Especificación de salida
- 1080x1920, 30 fps, 30-45 s, H.264 High yuv420p (bt709, rango tv) + AAC LC 48 kHz estéreo, `faststart`. Pista silenciosa si `musica/` está vacía; si hay pistas libres, una al 10 %.
- Zona segura: 250 px libres arriba y 350 px abajo; contenido entre ambas. Barra de progreso de 6 px justo encima de la zona inferior.
- Marca: navy/crema/dorado, Playfair Display (titulares y cifra), DM Mono (cuerpo), Syne (etiquetas). Fuentes empaquetadas en `public/fonts/` (woff2 de @fontsource, sin red al renderizar). El logo es el de las 7 barras dibujado en SVG (el PNG lleva fondo y texto recortado).
- Fondos: navy, navy, crema, navy, dorado (cierre), con rejilla de 60 px.

## Cómo se renderiza
```
cd arquitectura-financiera-agent/reels
npm run reel -- ruta/al/reel.json [salida.mp4] [--sin-musica | --still=<seg>]
```
`render.mjs` valida el JSON, calcula duraciones, empaqueta con Remotion, renderiza (CRF 18) y mezcla el audio con FFmpeg. Render de 33 s: ~90 s en este equipo (la primera vez, +descarga de ~130 MB de Chrome Headless Shell).

## JSON de entrada
Campos y límites en `reels/README.md`; ejemplo en `reels/ejemplos/ejemplo-2026-12-09.json` (marcado `"ejemplo": true`, pone «EJEMPLO» en pantalla; noticia inventada). Cinco escenas: gancho, ocurrido (cifra que cuenta hacia arriba + fuente y fecha en pantalla), significa, puedes (hasta 3 pasos), cierre («Guárdalo» + handle + «Educación, no recomendación»).
Duración por escena = 1,2 s + palabras / 3,2 por s (+1,8 s en `ocurrido`); el total se estira o comprime a 30-45 s.

## Resultado de la prueba (2026-12-09)
Ejemplo: 33,2 s (gancho 4,6 · ocurrido 8,9 · significa 7,1 · puedes 8,0 · cierre 4,5), 1,5 MB, ffprobe: h264 High 1080x1920 30/1 yuv420p + aac 48000 Hz 2 canales.

## Aprendido
- Remotion sin `colorSpace: "bt709"` sale como `yuvj420p` (rango completo); con él, `yuv420p` tv. Instagram prefiere lo segundo.
- Playfair usa cifras antiguas por defecto: forzar `lining-nums`.
- Syne 800 es muy ancho: handle a 34 px y etiquetas a 34 px para no desbordar 920 px.
- `node_modules` de `reels/` pesa ~800 MB (OneDrive lo sincroniza; valorar excluirlo).

## Integración en el ciclo (2026-12-09)
Hecha, desactivada por defecto: ver [[tecnologia/reel-ciclo]]. El esquema pasa a llamar `base` a la escena 2 (`ocurrido` sigue valiendo) y admite `tipo: explicador`.

## Falta para automatizarlo (histórico, ya resuelto salvo la activación)
1. Que Claude genere el JSON (`noticia` de `generar.js`) con el esquema de arriba, tras `verificador-financiero` (cifra, fuente y fecha).
2. Integrar en `ciclo.js`/cola: llamar a `npm run reel` y guardar el MP4 en `cola/<id>/`.
3. Alojar el MP4 en una URL pública (adaptador `hosting/`, p. ej. Supabase) para la Graph API (`media_type=REELS`).
4. Publicar con `publicar.js` (hoy solo carrusel) y decidir música (carpeta `musica/` vacía).
5. Decisiones pendientes de Diego en [[estrategia/reel-diario]] (tope diario, D8).
