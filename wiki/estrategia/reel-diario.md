---
tipo: estrategia
fecha_creacion: 2026-12-09
fecha_actualizacion: 2026-12-09
estado: (propuesta 2026-12-09) formato decidido por Diego; los cambios técnicos y de calendario (§5) esperan su OK
fuentes: [[[relanzamiento-2026-12]], brand-profile.md, [[../marca/voz-y-tono]], arquitectura-financiera-agent/CLAUDE.md, calendario.json, fuentes-noticias.json, INE nota de prensa IPC adelantado nov 2026]
---

# Reel diario «La noticia y tu bolsillo» (lun-vie) + reel semanal de Diego

Decisiones de Diego (2026-12-09): reel de lunes a viernes con la noticia económica del día explicada fácil; **sin voz, solo texto en pantalla** (gratis, nada de pago hasta ver tracción); 1 reel a la semana con Diego en cámara (graba 3-4 seguidos en 30 min). Tiempo de Diego: 3-5 h/semana; exámenes 19-12 y 10-28 ene.

> [!warning] Contradicción / actualización: [[relanzamiento-2026-12]] §6, `brand-profile.md` (línea 205) y el `CLAUDE.md` del agente dicen que los reels de Claude llevan voz sintética con etiqueta «Voz generada con IA». Esta decisión, posterior, la sustituye para el reel diario: sin voz, sin etiqueta de voz. La política de voz sintética queda en reserva por si más adelante se paga voz.

## 1. Formato del reel automático

**Duración 30-45 s (objetivo 38 s), vertical 1080x1920, sin voz y sin música por defecto** (evita derechos). Marca y paleta de `tema.js`. Texto grande, alto contraste, centrado en la zona segura.

| # | Escena | Seg. | Máx. palabras | Qué lleva |
|---|---|---|---|---|
| 1 | Gancho | 0-4 | 10 | Cifra o pregunta que afecta a su bolsillo. Sin «hoy» (sale a las 09:00 con la noticia de ayer) |
| 2 | Qué ha pasado | 4-13 | 20 | El hecho con su cifra, comparada (antes/ahora) y organismo. Aparece el pie de fuente |
| 3 | Qué significa para ti | 13-25 | 25 | Traducción a euros de ejemplo (marcados «ejemplo») o a una situación suya: nómina, alquiler, compra, beca |
| 4 | Qué puedes hacer | 25-34 | 22 | Una acción de entender o comprobar (nunca comprar/vender). Si no la hay, «lo que no hace falta hacer» |
| 5 | Cierre / CTA | 34-40 | 14 | «Guárdalo» + pregunta para comentarios (o CTA al curso, ver §3) + fuente completa |

**Reglas de texto**: tuteo, frases de 6-10 palabras, una idea por pantalla, **total ≤ 95 palabras**. Tiempo mínimo de una escena = palabras/3 + 2 s. Cifras en cifra y con unidad («4,1 %», «104 €»). Nada de jerga sin traducir (IPC → «lo que suben los precios»). Un solo emoji funcional como mucho. Sin alarmismo: nada de «alerta», «se hunde», «explosión».

**Reglas de cifras y fuente**
- Cada cifra sale de una fuente oficial leída ese día; no se copia de un medio. Los medios sirven para descubrir, no para citar.
- Pie fijo desde la escena 2: `Fuente: organismo, nombre del dato, dd-mm-aaaa`. En la escena 5, repetido y más grande.
- Se dice si el dato es provisional/adelantado, anual o mensual, y qué compara con qué.
- Euros de ejemplo siempre rotulados «ejemplo» y con cuenta comprobable. Sin predicciones («subirá»); solo lo ya publicado.
- Sin fuente verificable, el reel no sale (como en el pilar). La cifra y el enlace van también al caption.

**Cómo se elige la noticia del día** (el flujo genera de domingo a jueves a las 21:00; veto de 12 h; sale a las 09:00 del día siguiente, lun-vie). Candidatas de las últimas 24 h (lunes: 72 h) desde `fuentes-noticias.json` + búsqueda web.
- **Filtro 1 (eliminatorio): fuente oficial verificable**: INE, Banco de España, BCE, BOE, AEAT, SEPE, Seguridad Social, Eurostat, Ministerios (Vivienda, Trabajo, Hacienda), Comisión Europea. Los medios (Europa Press, Cinco Días, Expansión) solo apuntan a la fuente.
- **Filtro 2 (eliminatorio)**: no es política partidista ni opinión; no es un suceso sin efecto en el dinero.
- **Puntuación 0-2 en cada criterio; entra con ≥ 6 de 8**: (a) toca a 16-28 años (nómina, impuestos, alquiler y vivienda, precios, empleo joven, becas, tipos y ahorro); (b) lleva una cifra concreta; (c) se explica en 5 escenas sin tecnicismos; (d) hay una acción útil de comprobar; y se descarta si ya se contó en 7 días o es el tema del post del feed de la misma semana.
- Gana la de mayor puntuación; en empate, la que afecta a más gente joven. Se anota la puntuación en `meta.json`.
- Calendario fijo útil: IPC (adelantado a final de mes, definitivo a mediados), paro y afiliación (primeros días), Euríbor mensual (BdE), reuniones del BCE, EPA trimestral, BOE de SMI/cotizaciones/IRPF, campañas de la AEAT. Fechas exactas: comprobarlas en el calendario del organismo, no de memoria.

**Plan B: cola de explicadores atemporales** (reel con la misma estructura, sin insignia de noticia y con la etiqueta «Explicador»). Se usa si ninguna candidata llega a 6 puntos; los lunes será frecuente. Máximo 2 por semana; si se agotan los 2, ese día no hay reel (mejor saltar que inventar). Cola inicial de 15, reutilizando el curso y las reservas: bruto vs neto · qué es el IPC y por qué importa · qué es el Euríbor · qué es la TAE · regla del 72 · inflación e interés compuesto (10.000 € al 3 % → 7.441 € reales en 10 años) · fianza del alquiler · qué es el IRPF y quién declara · gastos hormiga · fondo de emergencia · a qué va tu cotización · qué es un ETF (solo explicar) · qué es una hipoteca fija vs variable · fraudes típicos (bizum/phishing) · qué es una cuenta remunerada (sin nombrar ofertas). Se repone desde los módulos de [[../curso/temario]].

## 2. Guion de ejemplo completo (dato verificado 2026-12-09)

Noticia real: **IPC adelantado de noviembre 2026**. Nota del INE de 27-11-2026 (https://ine.es/dyngs/Prensa/en/adIPC1126.htm): inflación anual **4,1 %** (octubre: 4,9 %, baja 8 décimas); subyacente 2,6 %; variación mensual -0,6 %. La bajada la explican sobre todo los carburantes. Es provisional: el definitivo sale a mediados de diciembre y habría que reverificarlo antes de publicar. Cuenta de ejemplo: 100 € x 1,041 = 104,10 € (se redondea a «unos 104 €»).

| # | Seg. | Texto en pantalla | Pie |
|---|---|---|---|
| 1 | 0-4 | «Tu compra cuesta un **4,1 % más** que hace un año.» | |
| 2 | 4-13 | «El INE estima que la inflación de noviembre fue del 4,1 %. En octubre fue del 4,9 %.» | Fuente: INE, IPC adelantado, 27-11-2026 |
| 3 | 13-25 | «Los precios siguen subiendo, pero más despacio. Lo que costaba 100 € hace un año, hoy cuesta unos 104 € (ejemplo).» | idem + «dato provisional» |
| 4 | 25-34 | «Compara: ¿tu sueldo o tu paga ha subido igual? Si no, tu dinero compra menos que antes. Tu colchón sigue siendo para emergencias.» | idem |
| 5 | 34-40 | «Guárdalo. ¿Qué has notado que sube más en tu cesta? Cuéntamelo.» | Fuente: INE, IPC adelantado, 27-11-2026. El definitivo sale a mediados de mes |

Total: 83 palabras, 40 s. Comprobado contra voz: tuteo, cifras en euros, sin recomendar nada, sin «hazte rico». (Para 16-17 años: sin invitar a abrir cuentas; aquí no hay.)

## 3. Caption, hashtags y CTA

```
Tu compra cuesta un 4,1 % más que hace un año 🛒
El INE estima que la inflación de noviembre fue del 4,1 % (en octubre, 4,9 %). Los precios siguen subiendo, pero más despacio. Es un dato adelantado: el definitivo sale a mediados de mes.
→ 100 € de hace un año hoy cuestan unos 104 € (ejemplo)
→ Compara tu sueldo, beca o paga con esa subida
Guárdalo y dime: ¿qué notas que sube más?
Fuente: INE, IPC adelantado, 27-11-2026 (ine.es/dyngs/Prensa/en/adIPC1126.htm)
#finanzasjovenes #inflacion #ipc #finanzasespana #arquitecturafinanciera
```
- Máximo 5 hashtags: 2 del tema, #finanzasjovenes o #finanzasespana y #arquitecturafinanciera; rotarlos.
- El caption repite el contenido en texto (accesibilidad: sin voz, hay quien no lee rápido).
- **CTA al curso gratis (FinStreak): como mucho 1 de cada 4 piezas de la cuenta (reels + feed juntos).** Reparto: 1 reel/semana (miércoles) con CTA «El curso gratis de Finanzas para Empezar está en la app FinStreak (enlace en bio)», enlazado al módulo que toca el tema (IPC → módulo 10). Con los posts 03 y 13 del feed, la semana no pasa de 2 piezas promocionales de ~8,5. El resto: guardar + pregunta. Menores: sin pedir datos ni invitar a abrir cuentas.

## 4. Reel semanal de Diego (cámara)

**Estructura (35-45 s, ~100 palabras hablables)**: gancho a cámara en 3 s con una frase suya, no con «hola» → una idea → un ejemplo con **porcentajes, nunca cantidades** → cierre con pregunta. Subtítulos siempre. Sin teleprompter: 4 viñetas por reel. **Grabación**: 3-4 seguidos en 30 min, luz de ventana, vertical, móvil fijo. Diego deja los archivos en una carpeta; Claude transcribe (Whisper `small`, `--language es` en el `video-env`) y quema los subtítulos con FFmpeg (gratis). Diego solo revisa: ~10 min por tanda.
**Calendario**: se graba la tanda 1 el 22-23 dic (ventana libre) y salen **sáb 26-12, sáb 2-01, sáb 9-01 y sáb 16-01** a las 12:00, como extra a los 5 reels automáticos. Así los exámenes (19-12 y 10-28 ene) no lo tocan. Tanda 2 (para 23-01 y 30-01): grabarla el 8-9 ene o saltarla.

| Sáb | Tema | Guion corto (viñetas) |
|---|---|---|
| 26-12 | **Dejé de invertir (por ahora) para ampliar mi colchón** | Gancho: «Dejé de invertir y fue una decisión, no un error.» → Tengo 4 meses de colchón y quería más. → Ahorro entre el 20 y el 30 % de lo que ingreso. → Es mi decisión, no un consejo: tu situación es otra. → Pregunta: «¿Cuántos meses de colchón tienes tú?» |
| 02-01 | **Lo que no sabía cuando empecé a invertir a los 18** | Gancho: «Empecé a invertir a los 18 y esto me habría gustado saberlo.» → 3 cosas, con mi error real (Diego lo rellena; si no lo tiene claro, se descarta el reel). → Qué hago distinto ahora. → Cierre: «Guárdalo si tienes menos de 20.» |
| 09-01 | **Lo aburrido gana (y no es tan aburrido)** | Gancho: «Nadie presume de lo aburrido y es lo que suele funcionar.» → Ahorrar en automático e invertir de forma diversificada y barata le gana, en general, a buscar el pelotazo. → Se explica, no se recomienda ningún producto; las rentabilidades pasadas no garantizan las futuras. → Pregunta: «¿Qué te frena para empezar?» |
| 16-01 | **Tu propósito de año: uno solo, págate a ti primero** | Gancho: «Olvida los diez propósitos. Quédate con uno.» → Págate a ti primero: lo que ahorras sale el día que cobras. → Ejemplo con un % (p. ej. «un 10 % de lo que entra»), empezar pequeño cuenta. → «Dime tu % en comentarios; y guárdalo para el 1 del mes.» |

Los temas respetan los límites de la marca: contados como decisión o aprendizaje suyo, sin recomendar. La fe y los valores entran por la historia, no por el titular.

## 5. Encaje con el calendario y qué hay que cambiar

**Nuevo reparto.** Reels (5 por semana + 1 de Diego): el eje son las noticias (~80 %) y el resto explicadores (≤ 2/semana); no hay otros pilares aquí salvo el reel de Diego (pilar «Diego aprendiendo»). **Feed (una pieza cada 2 días): sigue con su calendario** de posts, informes y noticias.
- El tope «máx. un tercio de noticias» de [[relanzamiento-2026-12]] se mantiene **solo para el feed**. En el total de la cuenta las noticias pasan a ser más de la mitad de las piezas: **decisión D8 para Diego** (si prefiere otro tope).
- Las 6 piezas «noticia» de feed (05, 07, 11, 15, 19, 23) ya no cuentan la misma noticia que el reel de esa semana: pasan a ser **profundización** (carrusel con el porqué y el cuánto) o se cambian por un post/informe. La 07 (Lotería) y la 11 (lo que cambia en 2027) son noticias de calendario: el reel las anuncia y el feed las explica.
- Los reels R1-R7 del plan de 30 días (1 por semana, con voz) quedan **sustituidos** por el reel diario; sus plantillas dato-animado y mito-vs-realidad pasan a ser formatos del plan B.

**Cambios técnicos y de calendario (todos requieren OK de Diego; no se ha tocado nada)**
1. `calendario.json`: la clave `reels` pasa a ser una regla (`reel_diario: {dias: "lun-vie", hora: "09:00", genera: "21:00 día anterior", plantilla: "noticia-texto"}`) más las entradas de Diego (`plantilla: "diego"`, `tema`, `fecha`); se retiran R1-R7 (marcar `descartado`, no borrar).
2. Plantilla nueva `noticia-texto` en `plantillas-reel.js`: 5 escenas (hoy `noticia-30s` tiene 4: gancho, puntos, texto, cierre) y pie de fuente fijo. `reel.js`: modo **sin voz** (sin edge-tts, duración por palabras/3 + 2 s) y sin etiqueta «Voz generada con IA». Desarrollador: se pide en el informe.
3. **Tope de 1 publicación al día** (salvaguarda del ciclo): con 5 reels + 3,5 piezas de feed por semana no cabe. Pasarlo a **2 al día (1 reel a las 09:00 + 1 pieza de feed a las 20:00)**. Es cambio de programación: OK de Diego.
4. `fuentes-noticias.json`: activar INE, BdE, AEAT, SEPE (hoy desactivadas por RSS no verificado); mientras, la búsqueda web de `generar.js` cubre la fuente oficial.
5. Reel de Diego: el flujo no publica vídeos propios aún; hasta entonces, Diego programa el reel desde Meta Business Suite (OK suyo) o se añade una entrada manual en la cola.
6. Cola de explicadores: crear `contenido/explicadores.json` (tema, módulo del curso, estado) con los 15 temas de §1.
7. Actualizar `brand-profile.md` (cadencia: 5 reels + feed) y [[../curso/temario]] enlazado en los CTA; registrar en log.

**Arranque propuesto**: 3 días de prueba con `--simulado` y revisión de Diego antes del primer reel real. Si el desarrollo no llega al 13-12, el primer reel real sería el lunes 28-12 (evita semana de exámenes 14-19).

**Carga de Diego**: 0 obligatoria al día (el veto es opcional, aviso 🟢 a las 21:00); ~30 min/semana revisando los 5 reels el domingo en la revisión semanal; 30 min de grabación + 10 min de revisión de subtítulos cada tanda de 4 (≈ 1 h/mes extra). En exámenes: solo el veto de emergencia.

## 6. Límites
- **CNMV**: se explica, nunca se recomienda un producto, entidad o activo concretos. Nada de «compra», «vende», «es buen momento»; sin predicciones de precios ni de tipos. Una acción de §1 escena 4 es comprobar o entender, no operar. Cripto: educar sí, recomendar nunca.
- **No alarmismo ni política partidista**: describir y comparar con cifras; sin culpar a nadie (con vivienda, paro o deudas, con empatía). No se critica a gobiernos ni partidos.
- **Veracidad**: El agente `verificador-financiero` (comprobación de cifras, fecha y fuente contra el organismo oficial) pasa antes de publicar cada reel; lo BLOQUEADO nunca sale. Un dato caducado se corrige públicamente y se fecha.
- **Veto de 12 h**: modo `veto`, la pieza generada a las 21:00 sale a las 09:00 si Diego no la rechaza o aplaza. Sin pasar la verificación, no sale.
- **Menores (16-17)**: solo educación, sin invitar a abrir cuentas ni pedir datos, sin sorteos.
- **Privacidad y tono**: sin nombrar a otros creadores, sin datos reales de seguidores, sin la empresa familiar.

## Decisiones de Diego (2026-12-09, tarde)
- Ritmo: «una cosa por la mañana y otra por la tarde, o una sola cosa al día alternando». Pendiente de elegir una de las dos.
- Peso de las noticias: «algo simbólico, un plus más que otra cosa». > [!warning] Contradicción: choca con la idea inicial de un reel de noticias cada día de lunes a viernes. La propuesta de un tope de noticias solo en el feed queda descartada. Hay que redefinir el reel diario (por ejemplo, explicadores cotidianos la mayoría de los días y la noticia solo 1-2 veces por semana).

## Decisiones de Diego (2026-12-09, cierre) y qué ha quedado implementado
- Una sola pieza al día, alternando reel y post (tope de 1 publicación/día intacto). Reels mayoritariamente «finanzas cotidianas» (explicadores del curso, cola de 18 en `contenido/explicadores.json`); noticia simbólica: como mucho 1 por semana, con fuente oficial y fecha en pantalla. Sin voz, sin coste. Reel de Diego en cámara: hueco el sábado, se salta si no hay vídeo.
> [!warning] Contradicción resuelta: lo anterior sustituye al reel de noticia lun-vie, a las 2 publicaciones/día y al tope solo para el feed (§1, §5). El tope pasa a ser 1 noticia por semana natural entre reels y carruseles.
- Implementado y **desactivado** tras `REELS_ACTIVOS=0`; detalles y activación en [[tecnologia/reel-ciclo]]. Pendiente de Diego: activarlo y vigilar la primera publicación real.
