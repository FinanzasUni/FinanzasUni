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
