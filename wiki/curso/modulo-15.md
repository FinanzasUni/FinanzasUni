---
type: modulo
description: Módulo 15 «ETFs y fondos indexados» (3,9 h, avanzado, bloque Inversión a fondo): objetivos, estructura, fuentes y cifras con fecha y dudas para el verificador
updated: 2026-12-09
tags: [curso, finanzas-para-empezar, modulo-15, inversion, etf, fondos-indexados]
---
# Módulo 15: ETFs y fondos indexados (3,9 h, avanzado)

Archivo de la app: `finstreak/content/curso/modulo-15.json`. Módulo nuevo del temario ampliado ([[temario-ampliado]], posición 12, prerreq. m10 y m11). 26 lecciones de 9 min = 234 min = 3,9 h; 104 textos (4 por lección) y 337 ejercicios (12-14 por lección; quiz, vf, huecos, numero, ordenar, parejas), 4 retos (l14, l20, l22, l26) y la calculadora `interes-compuesto` (l20, l25). Estado: escrito, **pendiente de `verificador-financiero`**. `indice.json` sin tocar (campo `n` = 12 según el temario).

## Estructura
- L1-5 Índice, ponderación por capitalización, índices principales, gestión pasiva y activa, estudios.
- L6-10 Fondo indexado, ETF y cotización, diferencias (con fiscalidad), réplica, acumulación o distribución.
- L11-16 UCITS, domicilio y KID; TER y tracking; spread y liquidez; ficha; ISIN y ticker; divisa.
- L17-23 Temáticos y apalancados, materias primas y oro, un fondo o varios, aportación periódica, vender, comparar, errores.
- L24-26 Casos (dos fichas ficticias; 20 años de aportaciones hipotéticos) y repaso final.

## Cifras y normas (consultadas 2026-12-09)
| Dato | Fuente | Estado |
|---|---|---|
| Más del 90 % de fondos europeos de renta variable activos por debajo de su índice a 10 años (cierres 2024: 93 %; 2025: 97 %) | SPIVA Europa, S&P Dow Jones Indices | **Pendiente de contraste con el PDF primario** (WebFetch dio 403; cifras vistas en resúmenes de búsqueda). En el texto solo se usa «más del 90 %» |
| Fondos UCITS activos: rentabilidad bruta algo mayor pero no compensa costes más altos frente a pasivos y ETF | ESMA, informe de costes y rendimiento de productos minoristas de la UE, edición 2025 (datos de 2024), nota de prensa | Verificada por nota de prensa; no se abrió el PDF |
| ETF excluidos del traspaso sin tributar desde 01-01-2022 (Ley 11/2021, modifica art. 94 LIRPF); traspaso entre fondos difiere el impuesto | AEAT, Manual práctico de IRPF (régimen especial de diferimiento); BOE-A-2006-20764 | Verificada por búsqueda (AEAT) |
| Acumulación: sin tributación hasta vender; distribución: reparto = rendimiento del capital mobiliario (base del ahorro) | LIRPF (BOE-A-2006-20764), Manual práctico de IRPF AEAT | **A confirmar por el verificador** (art. 25 LIRPF no abierto directamente) |
| Primer tramo del ahorro 19 % (hasta 6.000 €) | LIRPF, art. 66 y 76; ya verificado en m11 | Heredada de m11 |
| UCITS: Directiva 2009/65/CE | DOUE | **A confirmar** (de memoria) |
| KID: Reglamento (UE) 1286/2014, indicador de riesgo 1-7; desde 01-01-2023 sustituye al DFI en fondos UCITS | DOUE | **A confirmar** (de memoria) |
| Ejemplos de TER a 30 años (5 % hipotético: 40.800 € y 28.100 €) | Cálculo propio; coincide con m11 | Etiquetado como hipotético |
| Caso 20 años: 150 €/mes, 3 % y 5 % hipotéticos con capitalización mensual (49.200 € y 61.700 €, redondeados) | Cálculo propio | Etiquetado como hipotético; la calculadora de la app puede dar diferencias pequeñas |

## Dudas para el verificador
1. Cifra SPIVA «más del 90 %» (fuente primaria) y atribución a ESMA.
2. Art. 25 LIRPF para repartos de IIC y texto sobre acumulación.
3. Afirmaciones sin cifra: «los reguladores europeos advierten de los productos apalancados» (l17), «los productos domiciliados en EE. UU. normalmente no se ofrecen a minoristas europeos por falta de KID» (l11), «los ETF UCITS tienen límites a la exposición a una contraparte» (l9), rangos orientativos de costes activa/indexada (l4: 1-2 % frente a menos de 0,5 %).
4. Se citan **nombres de índices** como ejemplo (MSCI World, S&P 500, Euro Stoxx 50) en l03: no son ETF, fondos, gestoras ni brókers; decidir si se mantienen o se sustituyen por descripciones.

## Decisiones de diseño
- Sin ETFs, fondos, gestoras, brókers ni bancos nombrados; fichas y casos ficticios marcados («ETF Ejemplo A», «Fondo Ejemplo B»).
- Menores: l06, l07, l08, l14, l15, l19, l20, l22, l23, l25 y l26 remiten a «cuando cumplas 18» (nunca «con tutor») y a simulación en papel.
- Las cifras de fiscalidad son educativas (19 % como primer tramo) y el detalle va a m18.
- `correcta` repartida: quiz 21/19/19/19 (posiciones 0-3), huecos 18/14/20 (0-2); vf 51 verdaderas y 51 falsas aprox.
- Todas las lecciones de 9 min (temario: 9 min por lección = 3,9 h).
