---
type: curso-modulo
description: Módulo 5 de «Finanzas para Empezar» (Fraudes y estafas financieras, 4 h, 26 lecciones, formato Duolingo): objetivos, lecciones, fuentes y fechas de las cifras
updated: 2026-12-09
tags: [curso, finanzas-para-empezar, modulo-05, fraudes, cnmv, incibe]
---
# Módulo 5: Fraudes y estafas financieras (básico, 4 h)
Contenido: `finstreak/content/curso/modulo-05.json` (26 lecciones, 240 min = 4 h; 314 ejercicios: 99 quiz, 52 huecos, 52 vf aprox., el resto números, ordenar y parejas; más 5 retos y 1 calculadora). Estado: reescrito en formato Duolingo según `temario-ampliado.md`, pendiente de `verificador-financiero`. `indice.json` sin tocar (aún dice 6 h y 23 lecciones: hay que alinearlo). Vuelve a [[index]].

## Objetivos
1. Palancas de la estafa y regla PVN. 2. Phishing, smishing, vishing, spoofing. 3. Bizum inverso y estafas de compras, segunda mano, alquiler, empleo y románticas. 4. CNMV (advertencias), chiringuitos, pirámides y Ponzi con números. 5. Filtro de 5 preguntas para promesas de rentabilidad y estafas cripto (solo educación, 18+). 6. Contraseñas, 2FA, datos y familia. 7. Qué hacer si te estafan y derechos PSD2.

## Lecciones (min)
l01 Por qué te toca a ti (9) · l02 Palancas y PVN (9) · l03 Phishing (9) · l04 Smishing y vishing (9) · l05 Spoofing (9) · l06 Bizum (9) · l07 Tiendas fantasma (9) · l08 Segunda mano (9) · l09 Falsos alquileres (9) · l10 Caso piso (10) · l11 Empleo falso y mulas (9) · l12 Románticas (8) · l13 Falsos gurús (9) · l14 Chiringuitos y CNMV (10, reto) · l15 Pirámides y Ponzi (9) · l16 Caso 300 €/día (10, calculadora interés compuesto) · l17 Cripto-estafas (9) · l18 Contraseñas y 2FA (9, reto) · l19 Wi-Fi, QR, enlaces (8) · l20 Si te estafan (10) · l21 PSD2 (10) · l22 Datos y documentación (8) · l23 Familia (9) · l24 Caso Lucía (10) · l25 Repaso señal de alarma (9, reto) · l26 Simulador (12, reto).

## Ids: antiguos frente a nuevos
Los ids siguen el temario ampliado (lYY = posición). Coinciden id y tema con el antiguo: l01 y l06. El resto se movió: antiguo l02 phishing -> l03; l03 smishing y l04 vishing -> l04; l06 Bizum -> l06; l07 compraventa -> l08; l08 alquiler -> l09; l09 empleo -> l11; l11 chiringuitos -> l14; l12 reto registros -> reto de l14; l13 promesas -> l13; l14 cripto -> l17; l15 pirámides -> l15; l16 finfluencers -> l13; l17 práctica 10 % -> l16; l18 blindar cuenta -> l18; l19 menores -> repartido en l10, l14, l17, l23, l25, l26; l20 si te estafan -> l20-l21; l21 caso Daniel -> l24. Si la app guarda progreso por id, el avance de m05 se desalinea.

## Cifras y fuentes (consulta 2026-12-09)
| Dato | Fuente |
|---|---|
| Aviso de operación no autorizada: sin demora injustificada y como máximo 13 meses desde el adeudo (art. 43) | RDL 19/2018, BOE-A-2018-16036, texto consolidado leído en boe.es |
| Devolución inmediata y, a más tardar, al final del día hábil siguiente; puede retrasarse con motivos razonables de fraude comunicados por escrito al BdE (art. 45) | Ídem |
| Responsabilidad del ordenante hasta un máximo de 50 euros con instrumento extraviado o sustraído; no aplica con fraude o negligencia grave (art. 46) | Ídem |
| INCIBE 017: gratuito y confidencial, atiende también a menores (el horario no se cita en el texto) | INCIBE; comprobado en sesiones previas |
| CNMV: sección de advertencias con buscador por nombre completo, listas de no autorizadas, no exhaustiva; registros de autorizadas | cnmv.es (comprobado en sesión previa, 2026-12-09) |
| BdE: Portal del Cliente Bancario con guías antifraude y reclamación por sede electrónica | bde.es (sesión previa) |
| Pirámide 5^4 = 625, 5^10 = 9.765.625, 3^5 = 243; 1,2^12 ≈ 8,916; 300 x 365 = 109.500 | Cálculo propio, ilustrativo |
| Importes, nombres (Marta, Raúl, Álex, Lucía) y anuncios | Inventados |

## Para el verificador
- Los tres artículos del RDL 19/2018 se leyeron en el texto consolidado (BOE); comprobar que no haya reforma posterior (el tramo de 50 euros podría cambiar con la nueva normativa europea de pagos).
- l21 afirma que si tú das el código el banco puede discutir la autorización: es afirmación prudente, sin citar jurisprudencia.
- l12, l20 y l25: «el 017 atiende también a menores» sin cifras de horario. Marcas `[VERIFICAR]`: ninguna en el texto.
- l19: el candado https cifra la conexión; afirmación técnica general, sin fuente.

## Decisiones de diseño
- Ninguna entidad real como estafadora; banco, Hacienda, Policía solo como suplantados; cero productos recomendados.
- Palabra vetada «rentabilidad garantizada» sustituida por «alta y segura» / «ganancia asegurada». «Gurú» solo para criticar (l13).
- Menores: bróker, cripto e inversión «cuando cumplas 18» (l14, l17, l23, l25, l26); sin fórmula «con tutor».
- `correcta` repartida: 99 quiz entre las cuatro posiciones (aprox. 25 cada una) y 52 huecos entre tres; colocadas a mano porque no había forma de ejecutar un script.
- Formato: 4-5 textos por lección (l26 tiene 5) y 12-14 ejercicios de 6 tipos; retos en l14, l18, l25 y l26; calculadora solo en l16.
- Horas del módulo 4,0 (temario ampliado estimaba 3,9 con 26 lecciones de 9 min).
