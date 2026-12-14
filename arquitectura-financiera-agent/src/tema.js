// TEMA VISUAL: único archivo que hay que tocar para cambiar colores, tipografías y medidas de las slides.
// Después: `npm run render -- <carpeta-de-la-pieza>` vuelve a generar los PNG de una pieza existente.
export const tema = {
  ancho: 1080,
  alto: 1350, // 4:5 vertical de Instagram
  marca: "Arquitectura Financiera",
  handle: "@arquitectura_financieralife",

  colores: {
    navy: "#1c2333",
    ink: "#0a0a0f",
    gold: "#c9a84c",
    cream: "#f4efe6",
    gris: "#6b7280",
    grisClaro: "#9ca3af",
    oxido: "#9a6b00",
    alerta: "#b54a2f", // "mito", avisos
    verde: "#4caf82", // "realidad"
    oroBrillo: "#e6c25e", // estilo v2: palabras resaltadas y cifras
    fondoProfundo: "#0e121c", // estilo v2: parte baja del degradado
  },

  // Qué fondo lleva cada slide (se reparte en orden; la portada y el cierre siempre usan navy).
  // Valores posibles: navy | cream | ink | gold
  fondos: ["navy"], // estilo v2 (2026-12-14): todo oscuro
  // Estilo v2: altura (px) a la que empieza la imagen de fondo de la portada (slide.imagen).
  portadaImagenTop: 170,

  fuentes: {
    titulo: "'Playfair Display', Georgia, serif",
    cuerpo: "'DM Mono', 'Courier New', monospace",
    acento: "'Syne', Arial, sans-serif",
    // Se descargan al renderizar (hace falta internet); si fallan se usan las alternativas de arriba.
    googleFonts:
      "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Mono:wght@300;400;500&family=Syne:wght@600;700;800&display=swap",
  },

  // Tamaños de letra en px (se reducen solos si el texto es largo).
  tamanos: { portada: 150, titulo: 84, subtexto: 40, punto: 40, cifra: 210, fuente: 22, etiqueta: 22 },

  // Reels (hechos por Claude: voz sintética genérica, sin la cara ni la voz de Diego).
  reel: {
    ancho: 1080,
    alto: 1920,
    fps: 30,
    etiquetaIA: "Voz generada con IA", // visible en pantalla en todas las escenas
    voz: "es-ES-AlvaroNeural", // se puede cambiar con VOZ en .env (ver `python -m edge_tts --list-voices`)
    subtitulos: 58, // px
  },

  // Franja inferior de las slides de "informe" para distinguirlas de los posts.
  etiquetaInforme: "Dato de la semana",
};

export function variablesCSS(t = tema) {
  const c = t.colores;
  return `:root{--navy:${c.navy};--ink:${c.ink};--gold:${c.gold};--cream:${c.cream};--gris:${c.gris};--gris-claro:${c.grisClaro};--oxido:${c.oxido};--alerta:${c.alerta};--verde:${c.verde};
--f-titulo:${t.fuentes.titulo};--f-cuerpo:${t.fuentes.cuerpo};--f-acento:${t.fuentes.acento};}`;
}
