---
type: curso-modulo
description: Módulo 8 de «Finanzas para Empezar» (Deuda y crédito, 8 h): objetivos, lecciones, fuentes y fechas de las cifras
updated: 2026-12-09
tags: [curso, finanzas-para-empezar, modulo-08, deuda, credito, revolving]
---
# Módulo 8: Deuda y crédito (intermedio, 8 h)
Contenido: `finstreak/content/curso/modulo-08.json` (31 lecciones, 480 min = 8 h). Estado: escrito, pendiente de `verificador-financiero`. Continúa [[modulo-07]]. Vuelve a [[index]]. Reutiliza [[deuda-buena-vs-deuda-mala]].

## Objetivos
Coste total de un préstamo · TIN vs TAE · interés compuesto en contra (calculadora `interes-compuesto`) · préstamo personal (Ley 16/2011) · tarjetas y revolving · usura y Tribunal Supremo · «compra ahora, paga después» y microcréditos · scoring, CIRBE y ficheros de morosos · menores y deuda · avalar · salir de deudas (bola de nieve, avalancha).

## Lecciones (min)
l01-l04 deuda, buena/mala, ratio, TIN-TAE (48) · l05 Práctica 3 ofertas (15) · l06-l07 compuesto + calculadora (30) · l08-l09 préstamo personal y práctica (30) · l10-l13 tarjetas, revolving, Supremo, práctica (55) · l14 BNPL (15) · l15 Caso Hugo (25) · l16-l18 microcréditos, descubierto, scoring (35) · l19-l21 CIRBE, morosos, reto CIRBE (50) · l22-l23 menores y aval (22) · l24-l28 si no llegas, nieve, avalancha, práctica, reclamar (80) · l29 Reto mapa de deudas (30) · l30 Caso Lucía (25) · l31 Repaso (20).

## Cifras y fuentes (consultadas 2026-12-09)
| Dato | Fuente |
|---|---|
| Desistir 14 días naturales (art. 28); compensación por reembolso anticipado máx. 1 % (más de 1 año) y 0,5 % (menos), solo con tipo fijo (art. 30) | Ley 16/2011 de contratos de crédito al consumo, BOE-A-2011-10970, consolidado a 25-11-2026 |
| Usura: ley de 23-07-1908 arts. 1 y 3 | Ley de Represión de la Usura (de memoria del redactor, sin releer el BOE) |
| Supremo: «ya declaró usurario un crédito revolving en 2015»; STS 149/2020 (4-03-2020, Pleno): compara con el tipo medio de tarjetas de crédito y revolving del BdE; STS 367/2022 (4-05-2022) reitera ese criterio | Resúmenes jurídicos; no se leyó el texto en CENDOJ: el verificador debe cotejarlo |
| CIRBE: declaración desde 3.000 €, información agregada desde 1.000 € (Circular 1/2021); umbral de declaración previsto a la baja; informe gratuito | Banco de España (indicado por la sesión principal) |
| Fichero de morosos: requerimiento previo; importe mínimo y plazo máximo sin cifras en el texto (no leído el art. 20 LOPDGDD, BOE-A-2018-16673) | LO 3/2018 |
| Ratio de endeudamiento: referencia de muchas entidades en torno al 35 %, criterio de cada banco | sin fuente oficial; dicho como criterio de entidades |
| Mayoría de edad 18 (CE art. 12); fianza (CC arts. 1822, 1911) | CE y Código Civil (de memoria) |
| Directiva (UE) 2023/2225: aplicación desde 20-11-2026; a 9-12-2026 la ley española de transposición no consta aprobada definitivamente | indicado por la sesión principal |
| Ejemplos numéricos (TAE A ≈ 8,3 %, TAE B ≈ 12,4 %, revolving 33 meses, móvil TAE ≈ 13 %, microcrédito ≈ 820 % = 1,2^(365/30) − 1 ≈ 819 %) | Cálculo propio; redondeados |
| Reembolso anticipado: 1 % (0,5 % si quedan 12 meses o menos), solo tipo fijo | art. 30 Ley 16/2011 |

## Marcas `[VERIFICAR]` en el JSON
Ninguna (corregido 2026-12-09).

## Nota de cálculo
Se mantuvo 131 € de intereses (total 3.131 €) en la oferta A de l04 y l05: con TIN 8 % a 12 meses la cuota es 260,96 € y el total 3.131,5 €. Cambiarlo a 129 € no cuadra con la cuota de 261 € del propio texto. La TAE de B se corrigió a 12,4 % (cálculo propio ≈ 12,38 %).

## Decisiones de diseño
- Deuda buena frente a mala sale del concepto de la wiki (entrevista a «Joan»), reformulada en tres preguntas y sin nombrar al entrevistado.
- No se afirma que una TAE concreta sea usuraria: se enseña el criterio y se remite a OMIC o abogado.
- Menores: l01, l10, l21, l22 y l29 con versión «cuando cumplas 18».
- Calculadora `interes-compuesto` en l06, l07 y l13.
