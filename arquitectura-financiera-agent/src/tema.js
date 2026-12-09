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
  },

  // Qué fondo lleva cada slide (se reparte en orden; la portada y el cierre siempre usan navy).
  // Valores posibles: navy | cream | ink | gold
  fondos: ["navy", "cream"],

  fuentes: {
    titulo: "'Playfair Display', Georgia, serif",
    cuerpo: "'DM Mono', 'Courier New', monospace",
    acento: "'Syne', Arial, sans-serif",
    // Se descargan al renderizar (hace falta internet); si fallan se usan las alternativas de arriba.
    googleFonts:
      "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Mono:wght@300;400;500&family=Syne:wght@600;700;800&display=swap",
  },

  // Tamaños de letra en px (se reducen solos si el texto es largo).
  tamanos: { portada: 92, titulo: 72, subtexto: 38, punto: 40, cifra: 210, fuente: 22, etiqueta: 22 },

  // Franja inferior de las slides de "informe" para distinguirlas de los posts.
  etiquetaInforme: "Dato de la semana",
};

export function variablesCSS(t = tema) {
  const c = t.colores;
  return `:root{--navy:${c.navy};--ink:${c.ink};--gold:${c.gold};--cream:${c.cream};--gris:${c.gris};--gris-claro:${c.grisClaro};--oxido:${c.oxido};
--f-titulo:${t.fuentes.titulo};--f-cuerpo:${t.fuentes.cuerpo};--f-acento:${t.fuentes.acento};}`;
}
