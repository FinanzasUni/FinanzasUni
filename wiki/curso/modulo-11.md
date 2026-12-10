---
type: modulo
description: Módulo 11 «Invertir paso a paso» (4,2 h, avanzado) rehecho en formato Duolingo: objetivos, estructura, fuentes y fechas, ids antiguos y dudas para el verificador
updated: 2026-12-09
tags: [curso, finanzas-para-empezar, modulo-11, inversion]
---
# Módulo 11: Invertir paso a paso (4,2 h, avanzado)

Archivo de la app: `finstreak/content/curso/modulo-11.json`. Rehecho el 2026-12-09 según [[temario-ampliado]] (posición 11, prerreq. m04 y m10): 28 lecciones de 9 min = 252 min = 4,2 h; 112 textos (4 por lección) y 364 ejercicios (13 por lección: 4 quiz, 3 V/F, 2 huecos, 1 parejas, 1 ordenar, 2 numérico), 9 retos (l02, l05, l15, l17, l20, l22, l23, l27, l28) y calculadoras `fondo-emergencia` (l02), `interes-compuesto` (l15, l25) y `50-30-20` (l22). Estado: escrito y **verificado con cambios aplicados (2026-12-09)**. `indice.json` sin tocar (`horas` de m11 en el índice sigue en el valor antiguo: reconciliar al sincronizar a 4,2). Es el módulo de entrada a la inversión; profundizan [[modulo-15]] (ETF y fondos), [[modulo-16]] (riesgo, rebalanceo), [[modulo-17]] (bonos) y [[modulo-18]] (fiscalidad).

## Objetivos
Ver el campo `objetivos` del JSON (11): ahorrar frente a invertir y prioridades; riesgo y rentabilidad, tolerancia y capacidad; acción, bono, fondo, ETF, bolsa e índice; criterios de intermediario, CNMV, FOGAIN y FGD; test de conveniencia e idoneidad (MiFID); órdenes y costes; aportación periódica y rebalanceo; productos complejos, CFD y trading; menores («cuando cumplas 18»); presupuesto prudente y documentos; plan en una página.

## Estructura (28 lecciones de 9 min)
- L1-5 Ahorrar o invertir, prioridades (práctica, calculadora fondo de emergencia, reto), objetivos y horizonte, riesgo y rentabilidad, tolerancia y capacidad (práctica con reto).
- L6-10 Acción, bono, fondo, ETF y bolsa e índices (primeros vistazos, remiten a m15, m17, m19, m20).
- L11-14 Criterios para elegir intermediario (sin nombres), CNMV/FOGAIN/FGD/MiFID, órdenes, comisiones y costes.
- L15-17 Aportación periódica (práctica, calculadora, reto), rebalanceo (remite a m16), plan por escrito (reto).
- L18-21 Productos complejos y CFD, trading frente a inversión, menores (práctica con reto), mitos.
- L22-24 Presupuesto prudente (práctica, calculadora 50/30/20, reto), registros y documentos (reto), errores del primer año.
- L25-28 Casos (Marta, 50 €; Álex, caída del 20 %), repaso de vocabulario (reto) y repaso final: plan en una página (reto).
Tipos de lección: leccion (l01, 03, 04, 06-14, 16, 18, 19, 21, 24), practica (l02, 05, 15, 20, 22, 27), reto (l17, 23, 28), caso (l25, 26).

## Cifras y fuentes (consultadas 2026-12-09)
| Dato | Fuente | Estado |
|---|---|---|
| FOGAIN: hasta 100.000 € por inversor si una entidad de inversión quiebra y no devuelve valores o efectivo; no cubre pérdidas de mercado ni entidades no autorizadas | CNMV, guía rápida del FOGAIN (GR14) | verificado por búsqueda; texto legal (RD 948/2001) no abierto |
| FGD: 100.000 € por titular y entidad en depósitos | Banco de España, Cliente Bancario; FGD | verificado por búsqueda |
| Test de conveniencia e idoneidad (MiFID II); si no das información no pueden recomendarte | CNMV, guía «Sus derechos como inversor. MiFID» | verificado por búsqueda; guías con años, el verificador puede contrastar la versión actual |
| CFD: entre el 74 % y el 89 % de cuentas minoristas pierden; límite 30:1 en divisas principales | ESMA, 27-03-2018 | heredada del m11 anterior (verificada en su día) |
| Mayoría de edad a los 18 años | Código Civil (BOE-A-1889-4763), sin número de artículo: la numeración cambió con la Ley 8/2021 | corregido por el verificador |
| Prescripción general de 4 años (derecho de la Administración a determinar la deuda) | LGT, art. 66 (BOE-A-2003-23186) | verificado por búsqueda; fragmentos parciales |
| Primer tramo de la base del ahorro 19 % hasta 6.000 € (tipos combinados estatal y autonómico en territorio común) | LIRPF arts. 66 y 76 (BOE), confirmado en el BOE por la sesión principal (el art. 74 no es el del ahorro) | corregido por el verificador |
| IBEX 35: los 35 valores más líquidos de la bolsa española | BME, factsheet IBEX 35, 2026-12-09 | corregido por el verificador |
| Regla 50/30/20 y 3-6 meses de colchón | m02 y m04 del propio curso | heredadas |
| Ejemplos numéricos (bonos, cupones, aportaciones, Lía, Marta, Álex) | cálculo propio, ficticios | etiquetados como ejemplo |

## Decisiones de diseño y dudas para el verificador
- Sin productos, gestoras, fondos, brókers ni cripto nombrados. Único nombre de índice: IBEX 35 como ejemplo en l10, ya con la descripción y la fuente del verificador.
- Menores: l01, l02, l05, l06, l09, l11, l13, l17, l19, l20, l22, l23, l28 remiten a «cuando cumplas 18». En l20: «si alguien decide algo a tu nombre, la responsabilidad es de tus representantes legales; este curso no lo propone ni lo recomienda».
- Verificador-financiero (2026-12-09, CAMBIOS, sin bloqueos), aplicados: l03 (horizontes como «convención didáctica, no normativa» y sin la frase de renta variable), l10 (IBEX), l14 (arts. 66 y 76, sin Manual de Renta), l18 (explicación ESMA), l20 (representantes legales) y Código Civil sin artículo. Queda: la expresión «renta fija estable» en l26 es un supuesto de simplificación declarado.
- Fiscalidad y rebalanceo solo en esbozo, con remisión a m18 y m16 para no repetir.
- `correcta` de quizzes repartida por permutación en cada lección (28 por posición); huecos 0-2 rotados; V/F verdadero/falso aprox. a mitad.
- No quedan marcas `[VERIFICAR]`.

## Ids y títulos del módulo anterior (formato antiguo, sustituidos 2026-12-09; 48 lecciones de 15 min)
m11-l01 Por qué invertir: la inflación y el coste de no invertir · l02 Antes de invertir: fondo de emergencia, deudas y horizonte · l03 Si tienes 16 o 17 años: tu camino hasta los 18 · l04 Práctica: tu semáforo antes de invertir · l05 El interés compuesto a largo plazo · l06 Riesgo y rentabilidad: dos caras de la misma moneda · l07 Los riesgos que no ves: inflación, liquidez, concentración y divisa · l08 El horizonte temporal: para cuándo es este dinero · l09 Diversificar: no pongas todos los huevos en el mismo sitio · l10 Práctica: aportaciones periódicas con la calculadora · l11 Caso: Ana y Marcos, la diferencia de empezar 10 años antes · l12 Acciones: ser dueño de una parte pequeña de una empresa · l13 Bonos y renta fija: prestar dinero a cambio de intereses · l14 Qué es un fondo de inversión · l15 Qué es un ETF · l16 Indexar: qué es un índice y por qué copiarlo · l17 Comisiones y TER: el coste que se lleva parte de tu resultado · l18 Práctica: cuánto te cuesta una comisión a 30 años · l19 Réplica física y sintética: cómo copia un ETF al índice · l20 Fondos y ETF en España: traspasos sin tributar · l21 Lee un producto antes de comprarlo: el documento de datos fundamentales · l22 Práctica: lee una ficha ficticia · l23 Volatilidad y caídas históricas, con datos · l24 Caso: simulacro de una caída del 30 % · l25 Aportaciones periódicas o de golpe: sin fórmula mágica · l26 Los sesgos del inversor: tu cerebro juega en tu contra · l27 Pánico y FOMO: los dos errores contrarios · l28 Reto: escribe tu política de inversión antes de invertir · l29 Por qué el day trading no funciona (para casi nadie) · l30 CFD y apalancamiento: ganar o perder más rápido · l31 Finfluencers, chiringuitos y señales de alarma · l32 Cripto: un activo especulativo (educación, no recomendación) · l33 MiCA: la regulación europea de los criptoactivos · l34 Práctica: tu checklist de riesgo para cualquier activo especulativo · l35 Cómo se llega a una inversión: el intermediario, en abstracto · l36 Primer filtro: ¿está registrado en la CNMV? · l37 FOGAIN y custodia: qué te cubre y qué no · l38 Práctica: tu tabla de criterios para comparar intermediarios · l39 Fiscalidad: cómo tributa lo que ganas invirtiendo · l40 Práctica: calcula el impuesto de una ganancia ficticia · l41 Compensar pérdidas, orden FIFO y regla de los dos meses · l42 Dividendos, obligaciones informativas y papeles que guardar · l43 Asignación de activos y perfil de riesgo · l44 La cartera 60/40: un ejemplo clásico (no una recomendación) · l45 Rebalancear y errores típicos del principiante · l46 Caso: la cartera didáctica de Lucía · l47 Reto: tu plan de inversión en papel · l48 Repaso final: el orden correcto de los pasos.
Contenido del módulo antiguo que ahora vive en otros módulos: ETF, índices, réplica, TER y KID (m15); riesgo, sesgos y caídas (m16 y m22); fiscalidad (m18); cripto y MiCA (m25). Se conservan aquí solo en versión introductoria.
