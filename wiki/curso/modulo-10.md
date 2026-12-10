---
type: curso-modulo
description: Módulo 10 «Inflación e interés compuesto» (3,9 h, intermedio, formato Duolingo): objetivos, estructura, fuentes y cifras con fecha, ids antiguos y dudas para el verificador
updated: 2026-12-09
tags: [curso, finanzas-para-empezar, modulo-10, inflacion, interes-compuesto]
---
# Módulo 10: Inflación e interés compuesto (3,9 h, intermedio)

Archivo de la app: `finstreak/content/curso/modulo-10.json`. Rehecho el 2026-12-09 según [[temario-ampliado]] (prerreq. m04). 26 lecciones de 9 min = 234 min = 3,9 h; 104 textos (4 por lección) y 319 ejercicios (12-13 por lección; quiz, vf, huecos, numero, ordenar, parejas), 6 retos (l04, l13, l19, l23, l24, l26) y la calculadora `interes-compuesto` (l10, l13, l19, l26). Estado: **verificado con cambios aplicados (2026-12-09)**: l18 y l25 citan LIRPF arts. 66 y 76 (19 % = 9,5 % estatal + 9,5 % autonómico, territorio común; Navarra y País Vasco con escala propia), Philip Cagan, 1,82 con tolerancia 0,01 en l20, 26,82 % en la tabla de l16 y «sin riesgo de mercado» en l22. `indice.json` sin tocar (m10 sigue con 1,13 h; reconciliar a 3,9 al sincronizar). Continúa [[modulo-09]]; el tramo de deuda enlaza con [[modulo-08]]; se coordina con [[modulo-15]] (TER y costes) y [[modulo-16]] (riesgo de inflación, lección 8 de M16) y reutiliza [[tipos-de-interes-explicados]] y [[coste-de-no-invertir]]. Vuelve a [[index]].

## Estructura
- L1-L7 Inflación y poder adquisitivo: qué es, cesta e IPC, dinero real, inflación personal (reto), causas (BCE 2 %), salarios, dinero parado.
- L8-L13 Interés simple y compuesto, fórmula, regla del 72, tiempo, aportaciones periódicas, calculadora (práctica).
- L14-L18 Nominal y real, TAE y capitalización, deudas, comisiones, impuestos y rentabilidad neta.
- L19-L22 Escenarios y rangos (práctica), empezar a los 18 o a los 28, deflación e hiperinflación, criterios para proteger el valor.
- L23-L26 Casos (100 €/mes a 40 años, alquiler), repaso de fórmulas y reto final.

## Cifras y normas (consultadas 2026-12-09)
| Dato | Fuente | Estado |
|---|---|---|
| IPC noviembre 2026, indicador adelantado: 4,1 % anual (octubre 4,9 %), subyacente 2,6 %, mensual -0,6 % | INE, nota del 27-11-2026 (ine.es/dyngs/Prensa/en/adIPC1126.htm) | Leída con WebFetch; dato **adelantado**, el definitivo sale a mediados de diciembre |
| Media anual 2025: 2,7 % | INE | Heredada de la versión anterior (verificada 2026-12-09) |
| Objetivo de inflación del BCE: 2 % simétrico a medio plazo (revisión de estrategia del 30-06-2025) | BCE, declaración de estrategia; Banco de España | Verificada por búsqueda (resúmenes del BCE y del BdE) |
| Primer tramo de la base del ahorro del IRPF: 19 % hasta 6.000 € (ejercicio 2025) | LIRPF, arts. 66 y 76; AEAT | Heredada de m11 y contrastada por búsqueda (OCU y otras); **no se abrió la página de la AEAT**. En el texto solo se usa el primer tramo; el último tramo es del 30 % desde 2025 (no del 28 %), no se menciona |
| Hiperinflación: convención de más del 50 % mensual (Cagan, 1956) | Literatura económica | De memoria; sin cifras históricas concretas (Weimar 1923 y Japón en términos cualitativos) |
| Cálculos numéricos (1,02^10 = 1,219; 1,04^10 = 1,480; 1,05^10/20/30/40; 1,03^30; 1,04^30; 1,04^40; 1,02^36; 1,005^12; aportaciones anuales de 1.200 €) | Cálculo propio a mano, sin ejecutar código | Redondeados; los numero tienen tolerancia |

## Dudas para el verificador
1. Primer tramo del ahorro 19 % hasta 6.000 € contra la página de la AEAT (ejercicio vigente al publicar).
2. Convención del 50 % mensual para hiperinflación y la afirmación cualitativa sobre Alemania 1923 («se duplicaban en días») y Japón («décadas de precios casi planos»).
3. Cálculos de aportaciones (l12, l19, l20, l23): comprobar 15.093,47 / 39.679 / 79.726,62 / 144.959,73 € (5 %), 90.481,51 € (3 %, 40 años), 114.030,62 € (4 %, 40 años), 29.156,84 / 35.733,69 / 44.142,71 € (20 años a 2/4/6 %) y 65.651 € (valor real, inflación 2 %).
4. L13: «unos 41.100 €» para 100 €/mes, 20 años, 5 % con capitalización mensual (cálculo a mano; la calculadora puede diferir).
5. L18: la mención «los tramos siguientes son más altos» no cita cifras; no se menciona el 30 %.

## Decisiones de diseño
- Datos de IPC al día de hoy: se usa el indicador adelantado de noviembre de 2026 (INE) en vez del de diciembre de 2025 de la versión antigua, con aviso de que es adelantado.
- Tipos de ejemplo (2, 3, 4, 5, 6 %) siempre hipotéticos; la inflación del 4 % se usa en lugar del 3 % para no repetir [[modulo-16]] (3 % y 744 €).
- Sin productos ni entidades; casos ficticios (Ana, Bruno, Claudia, Marcos, Sara, Leo, Marta). El alquiler (l24) no cita la normativa de actualización: remite a m9 y al contrato.
- Menores: l01, l04, l11, l13, l16, l19, l20, l23, l26 remiten a simular y a «cuando cumplas 18».
- `correcta`: quiz 13/14/14/14 (posiciones 0-3), huecos 10/14/2 reordenado a 10/7/9; vf 27 verdaderas y 29 falsas aproximadamente.
- Todas las lecciones de 9 min (temario: 26 lecciones x 9 min = 3,9 h).

## Ids y títulos de la versión anterior (formato antiguo, 31 lecciones, 420 min)
l01 100 € de hoy no son 100 € de mañana · l02 Qué es la inflación · l03 El IPC: cómo lo mide el INE · l04 El dato oficial: qué dijo el INE de 2025 · l05 El IPC no es tu inflación · l06 Poder adquisitivo: lo que de verdad compras · l07 Práctica: calcula tu inflación personal · l08 Tipo nominal y tipo real · l09 Cuenta corriente frente a inflación · l10 Caso: los 3.000 € de Lucía · l11 Interés simple · l12 Interés compuesto: intereses sobre intereses · l13 Práctica: simple frente a compuesto con la calculadora · l14 Capitalización, TIN y TAE · l15 La regla del 72 · l16 Práctica: la regla del 72 frente al cálculo exacto · l17 El tiempo como multiplicador · l18 Empezar pronto o empezar con más · l19 Aportar poco cada año · l20 Práctica: tres escenarios con la calculadora · l21 Comisiones: el 1 % que no se ve · l22 Impuestos, inflación y ganancia real · l23 El interés compuesto en contra: las deudas · l24 Práctica: cuánto crece una deuda sin pagar · l25 Duplicar una deuda: regla del 72 y revolving · l26 Pagar deuda cara te ahorra intereses sin riesgo · l27 Si tienes 16 o 17 años · l28 SÍ es / NO es: mitos del interés compuesto · l29 Caso: Nora y Dani, quién empieza antes · l30 Reto: tu simulación de tres escenarios · l31 Repaso del módulo.
