---
tipo: marca
fecha_creacion: 2026-12-09
fecha_actualizacion: 2026-12-09
estado: (propuesta 2026-12-09) pendiente de aprobación de Diego
fuentes: [brand-profile.md, branding/perfil-instagram.txt, slides/_template.html, branding/logo-af-*.png]
---

# Imagen de marca renovada — propuesta 2026-12-09

Continúa [[arquitectura-financiera]]; el perfil vigente sigue siendo `brand-profile.md` (con su sección de propuesta).
Idea: que a los 16-28 años les guste invertir de forma sencilla y entiendan su dinero del día a día.

## 1. Bio (150 caracteres máx.; las tres miden menos)
- **A — Directa (recomendada):** `Finanzas para jóvenes de 16 a 28 años 🇪🇸` / `Nómina, renta, hipoteca e invertir, sin gurús ni humo.` / `Un post cada 2 días 👇` (117)
- **B — Con el curso (RECOMENDADA desde 2026-12-09, curso gratis en la app):** `Aprende a invertir de forma sencilla 📈` / `Tu nómina, la renta y tu primera hipoteca, en claro.` / `Curso gratis con retos 🎮 👇` (≈115)
- **C — Personal:** `Diego, 21 años. Invierto desde los 18 y te cuento lo que aprendo 🏛` / `Dinero del día a día e inversión sencilla, con datos. Sin gurús.` (131)
- Nombre a mostrar: `Arquitectura Financiera 🏛` (sin cambios). Quitar de la bio "Nuevo post cada semana" (ya no es cierto) y el enlace de FinanzasUni (web apagada). **Enlace en bio (decisión 2026-12-09): lleva a la app FinStreak y a la newsletter** (una página de enlaces con ambos o, mientras no exista, la app). La cuenta debe pasar antes a Creador, categoría Educación, vinculada a Facebook (ver [[../estrategia/relanzamiento-2026-12]] §5).

## 2. Historias destacadas (propuesta)
| Destacada | Contenido |
|---|---|
| 🏛 Empieza aquí | Quién soy + qué vas a encontrar (post 20) |
| 🧾 Tu nómina | Nómina, contrato, primer sueldo |
| 🏠 Renta y vivienda | Renta, alquiler, hipoteca |
| 📈 Invertir fácil | Fondos indexados, interés compuesto, errores |
| 🛡 Ahorro | Fondo de emergencia, págate a ti primero, plan de ahorro (Bloque 02) |
| 🎮 Curso y app | FinStreak y el curso gratis "Finanzas para Empezar" |
- Sustituyen a las previstas en `perfil-instagram.txt` (Quién soy, Cimientos, Ahorro, Inversión, Cripto). No crear "🔐 Cripto" hasta que exista el Bloque 04.

## 3. Pilares de contenido (propuesta)
| # | Pilar | % | Ejemplos |
|---|---|---|---|
| 1 | Dinero del día a día | 25 | nómina, renta, alquiler, hipoteca, primer sueldo, contrato |
| 2 | Invertir fácil | 20 | fondos indexados, interés compuesto, regla del 72, errores, brokers (con fecha) |
| 3 | **La noticia y tu bolsillo** (nuevo, aprobado 2026-12-09) | 25 (máx. 33) | economía, vivienda, empleo, impuestos, precios, tecnología, sucesos que afectan al dinero. Formato fijo: qué ha pasado / por qué importa / qué significa para ti. Fuente enlazada y fecha siempre; sin política partidista ni sensacionalismo |
| 4 | Ahorro y hábitos | 10 | posts 06-10 y Bloque 01 reutilizados |
| 5 | Datos e informes | 10 | el dato de la semana |
| 6 | Curso/app y Diego aprendiendo | 10 | FinStreak, reflexiones y calidad humana |

## 4. Criterios visuales para las plantillas del flujo automático
Base: `slides/_template.html`, formato 1080x1080. Mantiene lo que ya se ha publicado y suma la plantilla de informe.
- **Colores:** navy `#1c2333` (fondo principal), tinta `#0a0a0f`, dorado `#c9a84c` (acento, cifras, CTA), crema `#f4efe6` (fondo alterno, texto sobre navy), gris `#6b7280` (secundario). Contraste alto siempre (texto crema o negro sobre fondo plano).
- **Tipografías:** Playfair Display 900/700 para titulares y cifras (italic 400 para citas); DM Mono para cuerpo; Syne 700 para etiquetas y cuadros destacados. Tamaños mínimos: cuerpo 36 px, nota 30 px.
- **Rejilla:** fondo con cuadrícula fina (clase `grid`, `grid light` sobre crema). Márgenes 72 px. Cabecera: `ARQUITECTURA FINANCIERA` + número de slide en grande y translúcido. Pie: handle.
- **Portada (post):** fondo navy, etiqueta con filo dorado (`s-tag`), titular `xl` de 2-3 líneas con una cifra o pregunta, subtítulo gris. Sin imágenes decorativas.
- **Slide interior:** alterna navy y crema para dar ritmo. Un solo mensaje por slide; lista con ◆ (máx. 4 líneas); una cifra por slide en `s-big` si es un dato.
- **Cierre:** fondo dorado con texto tinta: "guárdalo" + una pregunta concreta + aviso legal si hace falta ("educación, no recomendación").
- **Informe (nuevo):** etiqueta fija "EL DATO DE LA SEMANA · #N" o "LA SEMANA DEL DINERO · fecha". Portada con la cifra en `s-big` dorada sobre navy; slides con tabla o comparación; **última slide con fuente y fecha del dato** (obligatorio). Si el dato no tiene fuente verificable, el flujo no genera el informe.
- **Reels:** subtítulos siempre; los graba Diego (política de IA del perfil). Mismo navy/dorado en rótulos.
- **Handle en las plantillas:** `@arquitectura_financieralife` (el de las 69 slides existentes).
- **FinStreak:** su propia paleta debe revisarse para no chocar. Pendiente decidir si se unifica (D4).
- **Accesibilidad:** texto alternativo en cada slide (el flujo lo genera, como en los borradores de `posts/post-18..21`).
- Opcional a futuro: pasar a 4:5 (1080x1350) para ocupar más pantalla; no se cambia sin probarlo.

## 5. Tokens de color y tipografía (para el desarrollador de FinStreak)
FinStreak usa la paleta de AF (decisión 2026-12-09). Valores exactos de `slides/_template.html`; el logo (`branding/logo-af-*.png`) es el mismo estilo dorado sobre navy.

| Token | Hex | Uso |
|---|---|---|
| `--af-navy` | `#1c2333` | Fondo principal, texto sobre crema |
| `--af-ink` | `#0a0a0f` | Fondo más oscuro, texto sobre dorado |
| `--af-gold` | `#c9a84c` | Acento, cifras, botones, CTA |
| `--af-cream` | `#f4efe6` | Fondo claro, texto sobre navy |
| `--af-gray` | `#6b7280` | Texto secundario |
| `--af-gray-light` | `#9ca3af` | Texto terciario sobre navy |
| `--af-gold-line` | `rgba(201,168,76,.2)` | Separadores |
| `--af-gold-grid` | `rgba(201,168,76,.05)` | Cuadrícula de fondo (60 px) |
| `--af-gold-faint` | `rgba(201,168,76,.13)` | Números grandes translúcidos |

Combinaciones con contraste alto: crema sobre navy, navy sobre crema, tinta sobre dorado, dorado sobre navy (solo cifras y titulares grandes). Gris sobre navy solo en texto de apoyo de 30 px o más.

| Rol | Fuente (Google Fonts) | Pesos | Tamaños de referencia |
|---|---|---|---|
| Titulares y cifras | Playfair Display | 900 / 700, cursiva 400 | 86 / 70 / 54 px; cifra grande 190 px |
| Cuerpo y datos | DM Mono | 300 / 400 / 500 | 36-40 px (cuerpo), 30-32 px (nota) |
| Etiquetas y cuadros destacados | Syne | 600 / 700 / 800 | 32-44 px |
- Etiqueta: mayúsculas, letter-spacing 5 px, filo izquierdo de 5 px. Marca de cabecera: mayúsculas, letter-spacing 4 px, dorado al 55 %.
- Fondo con rejilla fina de 60 px; márgenes 72 px.
- Sugerencia de mapeo para la app: botones y XP en dorado con texto tinta; tarjetas navy con borde `--af-gold-line`; rachas y cifras en Playfair dorado; texto de cuerpo en DM Mono o una sans legible en móvil (pantallas pequeñas: DM Mono solo en cifras y etiquetas).
- Modo claro opcional: fondo crema, texto navy y mismo dorado.

## 6. Plantillas de reel (hechos por Claude, 1080x1920, sin la cara de Diego)
Comunes: fondo navy con rejilla (o crema solo para «realidad»), Playfair para el titular y la cifra, DM Mono para el texto; subtítulos siempre; voz sintética genérica en español de España; música sin copyright a bajo volumen; etiqueta «Voz sintética» en pantalla y en el caption; fuente y fecha del dato en pantalla en el último tramo; cierre «Guárdalo» + handle `@arquitectura_financieralife`. Pendiente de la decisión D8 (política de IA). Hechos con Remotion y TTS; el verificador revisa guion y cifras antes.

### R-A · Dato animado (~20 s)
| Seg. | Qué sale |
|---|---|
| 0-2 | Hook: la cifra grande dorada («1.630 €») y una frase |
| 2-6 | Contexto en una frase: de dónde sale |
| 6-14 | La cuenta se anima: los números suben o restan uno a uno |
| 14-18 | Qué significa para ti, con un euro concreto |
| 18-20 | Fuente y fecha, «guárdalo», handle |

### R-B · Noticia en 30 s
| Seg. | Qué sale |
|---|---|
| 0-3 | Titular + fecha + logotipo de la fuente (texto, no imagen de terceros) |
| 3-10 | **Qué ha pasado:** 2 frases con la cifra clave |
| 10-18 | **Por qué importa:** una consecuencia directa |
| 18-27 | **Qué significa para ti:** un ejemplo en euros (joven que cobra o alquila) |
| 27-30 | Enlace en el pie del caption, «guárdalo», handle |

### R-C · Mito vs realidad (~25 s)
| Seg. | Qué sale |
|---|---|
| 0-3 | «MITO» y la frase tachada al final |
| 3-8 | El mito dicho como lo diría un amigo |
| 8-10 | Corte a crema: «REALIDAD» |
| 10-20 | Explicación con un dato y su fuente |
| 20-25 | Una pregunta para comentarios, «guárdalo», handle |
