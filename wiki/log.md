# Log

Registro cronológico, solo-escritura. `grep "^## \[" wiki/log.md | tail -5` para ver las últimas entradas.

## [2026-07-29] setup | Creación inicial del wiki (metodología Karpathy)
Se inicializó el repositorio git y la estructura `wiki/` + `CLAUDE.md`. Se hizo la
primera ingesta retroactiva de todo el trabajo previo de Diego, encontrado ya en la
carpeta al empezar: plan estratégico, perfil de Instagram, Bloque 01 (5 posts + Post 0,
con imágenes finales), Bloque 02 (5 posts, solo copy), y el agente IA. Se crearon 18
páginas de wiki cubriendo marca, estrategia, 8 conceptos financieros, 2 bloques de
contenido, tecnología y el registro de fuentes.

## [2026-07-29] ingesta | Estrategia-Arquitectura-Financiera-2026.docx
Plan de 3 fases (Lanzamiento, Crecimiento, Monetización), 15 objetivos SMART, KPIs y
4 principios rectores. → [[estrategia/plan-2026]], [[estrategia/kpis]], [[estrategia/principios]]

## [2026-07-29] ingesta | branding/perfil-instagram.txt
Bio, checklist de lanzamiento y caption del Post 0. → [[marca/arquitectura-financiera]]

## [2026-07-29] ingesta | files/arquitectura-financiera-5posts.html
Copy completo de Post 0 + Bloque 01 (posts 01-05). → [[contenido/bloque-01-cimientos]]
y 5 páginas de conceptos nuevas.

## [2026-07-29] ingesta | files/arquitectura-financiera-bloque02.html
Copy completo del Bloque 02 (posts 06-10, aunque solo se extrajeron en detalle 06-08).
→ [[contenido/bloque-02-ahorro-real]] y 3 páginas de conceptos nuevas. Pendiente:
extraer detalle de posts 09 y 10 en una próxima sesión.

## [2026-07-29] ingesta | arquitectura-financiera-agent/CLAUDE.md
Stack técnico, 7 endpoints, contexto de marca embebido en prompts, roadmap.
→ [[tecnologia/agente-ia]]

## [2026-07-29] revision | Resolución de huecos: posts/ vs posts-instagram/, estado Bloque 02
Diego confirmó que el último post publicado es "Ingresos vs Gastos" (Post 03). Se
comparó visualmente `posts/` vs `posts-instagram/` para el Post 04: `posts-instagram/`
es la versión canónica (tipografía coincide con el logo, handle grabado). Se corrigió
el estado del Bloque 02: SÍ tiene imágenes finales completas para los 10 posts, no
estaba a medias — la nota anterior de esta wiki era incorrecta. Se detectó una
contradicción real y sin resolver: el handle grabado en las imágenes
(`@arquitectura_financieralife`) no coincide con el de `branding/perfil-instagram.txt`
(`@arquitecturafinanciera`). Se crearon páginas de concepto para Posts 09 y 10
([[conceptos/dinero-muerto]], [[conceptos/plan-de-ahorro]]) que faltaban.
→ [[contenido/bloque-01-cimientos]], [[contenido/bloque-02-ahorro-real]], [[fuentes/registro]]

## [2026-07-29] resolucion | Handle de Instagram confirmado
Diego confirmó que el handle oficial de la cuenta es `@arquitectura_financieralife`.
Se corrigió `branding/perfil-instagram.txt` (tenía `@arquitecturafinanciera` por error)
y se actualizaron todas las páginas del wiki que señalaban la contradicción.
→ [[marca/arquitectura-financiera]], [[fuentes/registro]]

## [2026-07-29] entrega | Post 04 — La regla 50/30/20 (siguiente a publicar)
Empaquetado para publicar: 5 slides de `posts-instagram/post-04-regla-502030/`, caption
y hashtags de `files/arquitectura-financiera-5posts.html`. Es el siguiente post en la
cola tras "Ingresos vs Gastos" (Post 03). → [[contenido/bloque-01-cimientos]],
[[conceptos/regla-50-30-20]]

## [2026-07-29] publicacion | Post 04 — La regla 50/30/20
Confirmado publicado en Instagram por Diego. Siguiente en cola: Post 05 (gastos
hormiga). → [[contenido/bloque-01-cimientos]]

## [2026-07-29] ingesta | Entrevista a Ramiro (ex-Wall Street, Crescenta) — YouTube
Primera fuente externa (no producida por Diego) ingerida en el wiki. Se extrajeron dos
ideas reutilizables: por qué el day trading no funciona a largo plazo (testimonio
personal) y cómo funciona el ciclo privado→bolsa de una empresa (ejemplo SpaceX). Se
descartó explícitamente el tramo publicitario de la entrevista (fondo de private
equity Crescenta, ticket 10.000€) por no encajar con la audiencia ni con el principio
de "sin promesas de rentabilidad". → [[conceptos/por-que-no-funciona-el-day-trading]],
[[conceptos/mercado-privado-vs-bolsa]], [[fuentes/registro]]

## [2026-07-29] ingesta | Entrevista a economista "Joan" sobre dinero e inversión
Segunda fuente externa. Se extrajeron 5 conceptos reutilizables: "fuck you money"
(utilidad inversa del dinero), los tres escalones de ahorro 1.000/10.000/100.000€
(candidato fuerte como puente entre Bloque 02 y Bloque 03), deuda buena vs. mala (tema
nuevo, sin cubrir todavía), tipos de interés explicados, y cartera 60/40 con
indexación (ETFs, MSCI World, Bogle/Vanguard — muy directo para Bloque 03). Se descartó
el tramo publicitario de la app "Imagine" por la misma razón que con Crescenta.
→ [[conceptos/fuck-you-money]], [[conceptos/los-tres-escalones-de-ahorro]],
[[conceptos/deuda-buena-vs-deuda-mala]], [[conceptos/tipos-de-interes-explicados]],
[[conceptos/cartera-60-40-e-indexacion]], [[fuentes/registro]]

## [2026-07-29] ingesta | Entrevista a experto en Bitcoin/regulación cripto ("Sergi")
Tercera fuente externa, la primera enfocada en cripto — encaja con el Bloque 04 (Cripto
sin Hype). Se extrajeron 4 conceptos técnicos/educativos: Bitcoin como activo no
mutable (narrativa oro digital), el ciclo de adopción retail→institucional, la
regulación MiCA y stablecoins (UE vs. EE.UU.), y una señal práctica para detectar
exageraciones sobre compras tempranas de Bitcoin. ⚠️ Esta fuente es marcadamente
alcista/opinativa (predicciones de precio, framing de "momento de comprar") pese a
decir "no es consejo de inversión" — se descartó explícitamente todo ese framing por
contradecir el principio de marca "sin hype, sin promesas de rentabilidad". →
[[conceptos/bitcoin-activo-no-mutable]], [[conceptos/institucional-vs-retail-bitcoin]],
[[conceptos/mica-regulacion-cripto]], [[conceptos/como-detectar-estafas-cripto]],
[[fuentes/registro]]

## [2026-07-29] programacion | Post 05 — Los gastos hormiga
Programado para publicarse hoy a las 18:00. Es el último post del Bloque 01 — al
confirmarse en vivo, el bloque queda completo (6 de 6 posts). Siguiente decisión
pendiente con Diego: empezar a publicar el Bloque 02 (ya completo) o preparar primero
un reel corto a partir de un concepto de fuente externa (candidatos:
[[conceptos/fuck-you-money]] o [[conceptos/los-tres-escalones-de-ahorro]]).
→ [[contenido/bloque-01-cimientos]]

## [2026-07-29] entrega | Guion del reel "El dinero no es para comprar. Es para decir que no."
Diego eligió el ángulo de [[conceptos/fuck-you-money]] entre 4 opciones presentadas
(deuda buena/mala, fuck you money, tres escalones de ahorro, day trading) por conectar
mejor con la audiencia joven. Guion completo escrito con hook, estructura de 4 partes y
caption. Reencuadra el fondo de emergencia ya publicado como "tu no guardado en una
cuenta". Pendiente: grabar y decidir si lleva overlays de texto en HTML.
→ [[contenido/reel-fuck-you-money]], [[conceptos/fuck-you-money]]

## [2026-08-07] estrategia | Arranque de FinanzasUni (expansión a web)
Diego anuncia el siguiente paso: convertir el proyecto en una marca paraguas
"FinanzasUni" con varias ramas (Instagram + web), con blog de conceptos, sección de
actualidad económica (curación de medios + IA), comparativas de bancos con afiliación,
y AdSense a futuro. Posible cambio de nombre de la cuenta de Instagram — dejado como
decisión abierta, no ejecutada (los posts ya publicados llevan el handle actual grabado
en las imágenes). Se construyó un prototipo real de la home en `web/index.html`,
reutilizando 4 conceptos ya escritos en el wiki como artículos destacados. Pendiente:
recibir la presentación que Diego mencionó pero no llegó a compartir.
→ [[estrategia/finanzasuni]], [[tecnologia/web-finanzasuni]]

## [2026-08-07] revision | Rediseño visual de la web FinanzasUni
Diego rechazó la paleta navy/dorado (heredada de Instagram) por no sentirla profesional
ni original. Rediseño completo: fondo crema cálido, coral como acento principal,
violeta/mostaza/menta como acentos secundarios con color por categoría de artículo,
tipografía Fraunces (serif expresiva) + Sora (sans), formas orgánicas de fondo. Decisión
consciente de desacoplar la identidad visual de la web de la de Instagram.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-07] revision | Fusion de estilos v3: oscuro elegante + color + movimiento
Diego pidio una mezcla de las dos versiones anteriores: elegante, cercano, moderno,
con transiciones y video de fondo. Se volvio a la base oscura casi negra-violeta (mas
elegante que el crema) pero manteniendo la paleta multicolor por categoria (dorado
como color lider + coral/violeta/menta/mostaza). Se anadio scroll-reveal real
(IntersectionObserver) y un fondo animado en el hero que simula movimiento tipo video
mediante gradientes animados, con el codigo ya preparado para sustituirse por un
video real cuando Diego tenga grabacion propia.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-07] desarrollo | Infraestructura real de la web: articulos, noticias RSS, deploy
Diego pidio profundizar en el funcionamiento: publicar gratis, enlaces que funcionen,
noticias automaticas diarias, sincronizacion con Instagram y newsletter. Decisiones:
RSS gratuitos (no API de pago), Instagram manual por ahora (no automatizado), Beehiiv
para newsletter. Se construyo: CSS compartido, 4 articulos reales con contenido
completo, paginas legales borrador, sistema de noticias dinamico (noticias.json +
fetch JS + script Node de RSS + GitHub Action diaria), y el workflow de despliegue a
GitHub Pages. Pendiente de Diego: confirmar/crear cuenta de GitHub, crear el
repositorio remoto y activar Pages.
→ [[tecnologia/web-finanzasuni]], [[estrategia/finanzasuni]]

## [2026-08-07] publicacion | Post 05 confirmado — Bloque 01 completo
Diego confirma que el Post 05 (gastos hormiga) se publico correctamente a las 18:00.
Bloque 01 queda cerrado: 6/6 posts publicados. → [[contenido/bloque-01-cimientos]]

## [2026-08-07] diseno | Estructura del Bloque 03 — Inversion Indexada
Se disena la secuencia de 7 posts (11-17) combinando 4 conceptos ya ingeridos de
fuentes externas (tres escalones de ahorro, day trading, cartera 60/40 e indexacion,
mercado privado vs bolsa) con 3 temas nuevos por desarrollar (ETFs y fondos indexados,
comparativa DEGIRO vs MyInvestor, IRPF e inversiones). Orden pensado para ir de lo
psicologico (limpiar mitos de trading) a lo tecnico (vehiculos de inversion) a lo
practico (broker espanol, fiscalidad). Sin copy de posts todavia — siguiente paso es
crear las 3 paginas de concepto que faltan.
→ [[contenido/bloque-03-inversion-indexada]], [[estrategia/pilares-contenido]]

## [2026-08-08] fix | Feeds RSS rotos en la primera ejecucion real
Primera ejecucion del workflow en GitHub Actions revelo que 2 de los 3 feeds RSS
fallaban: Cinco Dias (404, URL ya no existe) y El Economista (403, bloqueo anti-bot).
Expansion funciono correctamente. Sustituidos los dos rotos por busquedas de Google
News (verificadas como validas), mas resistentes a bloqueos que depender de que cada
medio mantenga su URL de RSS estable. La ejecucion tambien mostro "Error: The
operation was canceled" tras escribir noticias.json — causa no confirmada, pendiente
de reintentar tras el fix y revisar el log completo si vuelve a pasar.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-08] verificacion | Web publicada y confirmada funcionando en produccion
Verificado en vivo (fetch real a la URL publica, no solo revision de codigo):
https://diegomorenov44-dotcom.github.io/FinanzasUni/ carga correctamente. Home,
articulos/ (4 paginas completas con enlaces cruzados funcionando), legal/
(paginas con aviso de borrador visible) y data/noticias.json (9 noticias reales,
generadas automaticamente por el workflow) confirmados operativos. El sistema de
noticias automaticas diarias funciona en produccion, no solo en teoria.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-08] contenido | Bloque 03 completo a nivel de concepto
Creados los 3 conceptos que faltaban: ETFs y fondos indexados (nivel basico, decidido
con Diego), comparativa DEGIRO/MyInvestor/Trade Republic (incluye Trade Republic por
decision de Diego, marcado para reutilizar tambien en la seccion Comparativas de la
web), e IRPF e inversiones (deliberadamente sin cifras/tramos exactos, decidido con
Diego para evitar publicar datos fiscales que caduquen). Los 7 posts del Bloque 03
tienen ya su concepto completo — el bloque esta listo para pasar a redactar copy y
generar slides, mismo proceso que Bloque 01/02.
→ [[contenido/bloque-03-inversion-indexada]], [[conceptos/etfs-y-fondos-indexados]],
[[conceptos/brokers-espana-comparativa]], [[conceptos/irpf-e-inversiones]]

## [2026-08-08] infraestructura | Traslado a organizacion de GitHub, URL sin usuario personal
Diego traslado el repositorio a la organizacion "finanzasuni". Nueva URL confirmada
en vivo: https://finanzasuni.github.io/FinanzasUni/ (ya no aparece el usuario
personal diegomorenov44-dotcom). Pendiente opcional: renombrar el repo dentro de la
organizacion a exactamente "finanzasuni.github.io" para eliminar tambien el sufijo
"/FinanzasUni/" y quedarse con la URL raiz limpia. Remoto de git local actualizado.
Bio de Instagram (branding/perfil-instagram.txt) actualizada con el enlace real.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-08] diseno | Logos de FinanzasUni: monograma + 4 conceptos universitarios
Diego pidio logos para FinanzasUni con estetica de comunidad universitaria (aprender +
conocer gente, ambiente de jovenes emprendedores). Sin herramienta de generacion de
imagenes disponible, se construyeron en SVG (vectorial): primero un monograma "Fu" con
chispa (coral/dorado, conectado con la paleta de la web, ya usado como favicon en las
9 paginas), y despues 4 conceptos alternativos con paletas distintas e imagineria
universitaria real (birrete, libro con flecha de crecimiento, columnas clasicas,
skyline de campus con bandera). Sin decision tomada — pendiente de que Diego elija.
→ [[marca/logo-finanzasuni]]

## [2026-08-08] diseno | Elegido concepto 4 (Campus moderno), sin bandera
Diego elige el concepto 4 de los 4 propuestos (turquesa+coral, skyline de campus) y
pide quitar la bandera del edificio central. Aplicado. Pendiente: decidir si se
convierte en el logo/favicon definitivo (sustituyendo al monograma "Fu" actual).
→ [[marca/logo-finanzasuni]]

## [2026-08-08] diseno | Concepto 4 (Campus) confirmado como logo oficial definitivo
Diego confirma: el concepto 4 (campus turquesa+coral, sin bandera) sustituye al
monograma "Fu" como logo oficial de FinanzasUni. icon.svg y logo-horizontal.svg
actualizados a esta version; favicon de las 9 paginas de web/ reemplazado.
→ [[marca/logo-finanzasuni]]

## [2026-08-08] copy | Descripcion oficial de FinanzasUni elegida
Diego elige la version larga de las 3 propuestas para la descripcion de la
newsletter/publicacion en Beehiiv. Guardada como copy oficial reutilizable en
cualquier perfil futuro (web "Sobre mi", Beehiiv, etc.).
→ [[estrategia/finanzasuni]]

## [2026-08-08] tecnico | Anadidas etiquetas Open Graph / Twitter Card
La web no tenia meta tags de vista previa social — al compartir el enlace en
WhatsApp/Twitter/Facebook no aparecia tarjeta con imagen ni descripcion. Anadidas
etiquetas og:* y twitter:* en index.html, usando de imagen provisional el PNG del
logo que Diego ya habia exportado (web/social-preview.png, formato vertical, no
ideal 1200x630 pero funcional). Pendiente: crear una tarjeta social apaisada
propiamente dimensionada como mejora futura.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-08] mantenimiento | Limpieza de wiki/tecnologia/web-finanzasuni.md
La pagina tenia informacion desactualizada (URL antigua, seccion "pendiente" que ya
no reflejaba el trabajo real hecho: traslado de organizacion, logo, favicon, OG tags,
fix de RSS). Consolidado en una seccion de estado actual y una lista de pendientes
real y vigente.
→ [[tecnologia/web-finanzasuni]]

## [2026-08-08] contenido | Comparativas de la web completadas con datos reales
Rellenada la seccion "Comparativas" de web/index.html con las 3 entidades ya
documentadas en wiki/conceptos/brokers-espana-comparativa.md (MyInvestor, DEGIRO,
Trade Republic), enlaces reales a cada web oficial (sin afiliacion todavia — texto de
transparencia corregido para no afirmar afiliacion que no existe), y el checklist de
que mirar antes de elegir. Tambien se confirmo que el sistema de noticias automaticas
si esta funcionando (commits del bot cada vez que se hace push; el cron diario aun no
ha tenido su primera ejecucion real porque el workflow se creo hoy).
→ [[tecnologia/web-finanzasuni]], [[conceptos/brokers-espana-comparativa]]

## [2026-08-08] contenido | Anadida Imagine a Comparativas (en evaluacion)
Diego pide anadir la app "Imagine" a las Comparativas de la web de cara a una posible
colaboracion de afiliacion futura. Anadida como 4a tarjeta, marcada explicitamente
"en evaluacion", sin reutilizar el codigo promocional del anuncio del podcast ni
cifras no verificadas de forma independiente — solo lo que se puede describir con
honestidad (que es una app de inversion con formacion previa). Actualizada la nota
de fuentes/registro.md que originalmente restringia reutilizar esta mencion.
→ [[tecnologia/web-finanzasuni]], [[fuentes/registro]]

## [2026-08-08] fix | Correccion: era "imagin" (CaixaBank), no "Imagine" (app del podcast)
Error de esta sesion: se anadio por error la tarjeta de Comparativas asumiendo que
Diego se referia a "Imagine", la app del anuncio patrocinado en una entrevista
ingerida. Diego se referia en realidad a "imagin" (sin e), la marca digital de
CaixaBank para jovenes — entidad real, publica, sin relacion con el anuncio.
Corregido el contenido de la tarjeta en web/index.html y la nota en
wiki/fuentes/registro.md que aplicaba mal la restriccion de esa fuente.
→ [[tecnologia/web-finanzasuni]], [[fuentes/registro]]

## [2026-08-08] fix | Corregidos datos de imagin en la tarjeta (verificados en imagin.com)
Diego senalo que la tarjeta de imagin no correspondia con el banco real (se habia
inventado "imaginCafe", que no existe). Verificado directamente contra imagin.com:
es una marca operada por imaginersGen S.A. como agente de CaixaBank (cubierta por
FGD), con cuenta sin comisiones, tarjetas gratis, Bizum, cuentas imaginTeens/imaginKids
y el programa imaginPlanet. Corregido el contenido de la tarjeta en la web y anadida
seccion en wiki/conceptos/brokers-espana-comparativa.md con los datos verificados.
→ [[tecnologia/web-finanzasuni]], [[conceptos/brokers-espana-comparativa]]

## [2026-08-08] decision | Resuelta la decision de marca: dos ramas independientes
Diego decide: Arquitectura Financiera (Instagram) sigue como su marca personal en
solitario. FinanzasUni pasa a ser un proyecto conjunto con un amigo, de mayor
ambicion: web + newsletter + foro universitario de entrevistas, inspirado en el
formato FEEC (Foro Economico Empresarial Caminos) de la Escuela de Caminos, con
intencion de expandirlo a otras universidades de Madrid. No es fusion de marcas, son
dos proyectos distintos. Pendiente: cerrar acuerdo de socios con el amigo, conseguir
contacto de profesor dentro de alguna universidad para el lanzamiento institucional.
→ [[estrategia/finanzasuni]]

## [2026-08-08] estrategia | FinanzasUni como foro universitario (formato FEEC)
Diego desarrolla el alcance de FinanzasUni: entrevistas/foro con profesionales de
distintos sectores (finanzas, ingenieria, derecho, sanidad) para estudiantes,
inspirado en el FEEC (Foro Economico Empresarial Caminos), con intencion de
expandirlo a otras universidades de Madrid. Aclaracion importante de Diego: aunque
es un proyecto conjunto con un amigo, "la voz cantante la tengo porque la idea ha
sido mia" — tratar a Diego como lider/decisor del proyecto, no como socio 50/50 por
defecto. Documentados: puntos a cerrar con el socio antes de arrancar, como abordar
el contacto universitario, 3 candidatos con conexion ya existente (Ramiro, Sergi
Andres, economista "Joan"), brainstorm de nombres por sector (sin confirmar), y
temas de conversacion propuestos por sector. Pendiente: resultado de la conversacion
de Diego con su amigo esta tarde.
→ [[estrategia/feec-finanzasuni]], [[estrategia/finanzasuni]]

## [2026-08-09] decision | Marca personal "Diego Moreno" como paraguas; AF pasa a pilar
Diego comparte una conversacion completa de otra sesion de Claude proponiendo un
"sistema de exito" generico (negocio de servicios B2B + marca personal). Tras
analisis critico en esta sesion (mezclaba dos sistemas de feedback distintos,
contradecia su propio "no tires lo construido" con el "olvidate de todo" inicial de
Diego, y el patron de pivotar constantemente es justo lo que el propio documento
identifica como causa de fracaso), se aclararon los hechos reales: FinanzasUni con
el amigo no tenia nada cerrado en firme (queda en pausa, no cancelado, pendiente de
avisar al amigo); Diego quiere que Arquitectura Financiera siga existiendo; prioriza
la marca personal de contenido sobre el negocio de servicios, el dinero no es
prioridad ahora.

Decision final: marca personal con el nombre real de Diego ("Diego Moreno"), con
Arquitectura Financiera absorbida como el pilar "Criterio" (no eliminada, sigue
publicando su propio plan de bloques). Se renombra la cuenta de Instagram existente
@arquitectura_financieralife en vez de crear una nueva (se conservan seguidores e
historial). Tres pilares: Criterio, Herramientas, Caracter. Cuatro formatos fijos:
"Lo que aprendi esta semana", "Las cuentas de verdad", "Conversaciones" (converge con
la ambicion del foro FEEC), "Construyendo en abierto". Presupuesto real: 3-5h/semana.
Instagram como canal principal, YouTube satelite, newsletter en Beehiiv (se corrigio
una asuncion erronea de la conversacion importada que mencionaba Substack, que no
existe en este proyecto).

Pendiente inmediato: confirmar handle de Instagram nuevo (candidatos propuestos:
@diegomorenov, @soydiegomoreno, @diegomoreno.build), decidir si el Beehiiv se
comparte con FinanzasUni o es independiente, y que Diego avise a su amigo de la
pausa de FinanzasUni.
→ [[marca/diego-moreno]], [[marca/arquitectura-financiera]], [[estrategia/finanzasuni]]

## [2026-08-09] entrega | Handle confirmado (@soydiegomoreno) + post de presentacion + guion de entrevista
Diego confirma el handle nuevo: @soydiegomoreno. Actualizado wiki/marca/diego-moreno.md.
Creado branding/perfil-diego-moreno.txt con el checklist de renombrado (bio, foto de
perfil pendiente de decidir, categoria, destacadas) — branding/perfil-instagram.txt se
marca como historico/superado, no se borra. Entregados los dos siguientes pasos
prometidos: post de presentacion de la semana 1 (carrusel 5 slides + caption completa)
y guion generico de la primera entrevista del formato "Conversaciones" (estructura de
45 min, pregunta central "que harias distinto", que anotar para los clips). Pendiente:
elegir invitado real para la primera entrevista y decidir foto de perfil nueva.
→ [[marca/diego-moreno]], [[contenido/post-presentacion-diego-moreno]],
[[contenido/guion-primera-entrevista]]

## [2026-10-07] ingesta | Sistema de ingresos semipasivos v1.0
Tras dos meses sin actualizar el wiki, Diego comparte su plan maestro actual: marca
personal + productos digitales (plantilla IRPF, pack primer piso, Notion de estudio,
guia de la renta) + talleres pagados, objetivo 1.000 EUR/mes en 12-18 meses, 3-5
h/semana, fases con puerta, backlog puntuado. Guardado como fuente inmutable en la
raiz y resumido en [[estrategia/sistema-ingresos]]. Seis contradicciones con el wiki
anterior marcadas sin resolver: identidad de marca (Diego Moreno vs AF/"Finanzas para
Empezar"), Substack vs Beehiiv, linea roja "nunca cripto" vs Bloque 04 planificado,
78 posts vs 17 documentados, FinanzasUni ausente pero con la web viva, y entidades
desconocidas (DCAL, FOLIO, APEX, ETN, Notion de estudio, plantilla IRPF).
-> [[estrategia/sistema-ingresos]], [[marca/diego-moreno]], [[estrategia/pilares-contenido]]

## [2026-10-07] decision | Resueltas las 6 contradicciones del sistema de ingresos
Diego aclara: (1) la cuenta sigue siendo Arquitectura Financiera, el renombrado a
@soydiegomoreno se abandona sin haberse ejecutado; (2) la newsletter no se llego a
lanzar, plataforma por decidir; (3) el Bloque 04 de cripto se mantiene — se matiza la
linea roja del plan: educar sobre cripto si, recomendar/vender/afiliar nunca; (4) los
~61 posts que faltan para 78 no existen, quedan por elaborar; (5) FinanzasUni se
apaga: workflow sin ejecucion automatica (solo manual), codigo conservado, falta
desactivar GitHub Pages a mano; (6) DCAL, FOLIO, APEX y ETN fuera de alcance.
Corregidos los perfiles de Instagram en branding/ (el vigente vuelve a ser
perfil-instagram.txt).
-> [[estrategia/sistema-ingresos]], [[marca/arquitectura-financiera]], [[estrategia/finanzasuni]]

## [2026-10-07] decision | Newsletter en Substack
Diego elige Substack para la newsletter (lo que preveia el sistema de ingresos).
Beehiiv queda sin uso. Preparada la configuracion completa y los textos (descripcion,
pagina "acerca de", email de bienvenida con pregunta para captar problemas reales) y
como incrustar el formulario en el Notion de estudio. Pendiente: que Diego cree la
cuenta y confirme la URL.
-> [[tecnologia/newsletter-substack]], [[estrategia/sistema-ingresos]]

## [2026-10-15] contenido | Calendario oct-nov y serie de reels 01
Diego retoma la publicacion en Instagram. Montado el calendario de 5 semanas (19 oct
- 19 nov): lunes carrusel del Bloque 02 (posts 06-10, imagenes ya hechas), jueves
reel. Captions del Bloque 02 extraidos de la fuente y corregidos (2 hashtags mal
escritos, cifra de TAE caducada en el Post 10). Detectado que la slide 3 del Post 08
dice "Comparativa 2025" con TAE de mayo: hay que verificar y regenerar antes de
publicar. Escritos 5 guiones de reel (decir que no, el dia que cobro, inflacion,
deuda buena/mala, por que no hago trading) con tiempos, texto en pantalla y caption;
el ultimo hace de puente al Bloque 03. Recordatorio: el enlace de la bio apunta a
FinanzasUni, ya apagado.
-> [[contenido/calendario-oct-nov-2026]], [[contenido/serie-reels-01]]

## [2026-10-15] marca | Perfil de marca consolidado (brand-profile.md)
Creado `brand-profile.md` en la raiz a partir del wiki (voz, audiencia, sistema de
ingresos, posts publicados) mas cuatro decisiones de Diego: publico prioritario este
trimestre = universitarios (18-23), por delante del primer sueldo (que es quien mas
compra; el puente entre ambos es "prepararte para lo que viene"); tono "amigo que
sabe"; textos con IA sin etiquetar, nunca avatar ni voz sintetica; ensena porcentajes
propios, nunca cantidades. Recogidos los guardrails legales (CNMV, sin promesas de
rentabilidad, cripto solo educativo, cifras fiscales verificadas en la AEAT). Hashtags
del calendario recortados a 5 por post. Pendiente: porcentajes reales de Diego,
seguidores actuales y confirmar los posts de referencia.
-> brand-profile.md, [[marca/audiencia]], [[contenido/calendario-oct-nov-2026]]

## [2026-10-15] marca | Perfil de marca completado con datos reales y alcance ampliado
Diego aporta sus datos: ahorra el 20-30 % de sus ingresos, tiene 4 meses de colchon y
ha pausado la inversion para ampliarlo; la cuenta tiene 4 seguidores; confirma los
posts publicados como referencia. Se incorpora al perfil el alcance ampliado que Diego
anadio en CLAUDE.md (crecimiento personal, reflexiones, entrevistas, valores y fe
presentes sin ser titular, empresa familiar fuera). Unificado wiki/marca/voz-y-tono.md
con el perfil: la unica contradiccion era el numero de hashtags (10 -> maximo 5).
Idea de contenido detectada: "He dejado de invertir (por ahora)" como historia de
aprender en publico.
-> brand-profile.md, [[marca/voz-y-tono]]

## [2026-10-15] revision | El agente IA ya tiene conexion con Instagram (sin configurar)
Al estudiar si construir un agente que gestione la cuenta, se descubre que
arquitectura-financiera-agent/server.js ya incluye endpoints de la Instagram Graph API
(perfil, posts, comentarios, responder) y un historial local, no documentados en el
wiki. Nunca se ha configurado (sin .env). Prompt de marca desfasado respecto a
brand-profile.md y modelo antiguo. Corregida la pagina del agente.
-> [[tecnologia/agente-ia]]

## [2026-10-15] tecnico | Agente IA: fase 1 terminada
El agente lee brand-profile.md en cada peticion (sin marca escrita en el codigo), usa
claude-opus-5-5 con esfuerzo medium (configurable), SDK actualizado a 0.134 y fallback
del servidor activada. Nuevo panel "Pack de la semana" que prepara la carga en Meta
Business Suite desde el calendario, los guiones y las imagenes. Prompts ajustados al
perfil (5 hashtags, Substack, sin inventar datos). Errores visibles en la interfaz.
Probado sin clave real: falta la primera prueba con la clave de Diego.
-> [[tecnologia/agente-ia]]

## [2026-10-15] decision | Agentes propios, sin agente gestionado en platform.claude.com
Diego decide trabajar con sus propios agentes (el agente local de
arquitectura-financiera-agent/ y los de Claude Code). La opcion de un agente gestionado
en la plataforma de Anthropic queda descartada por ahora. Diego retomara la
configuracion (clave de Anthropic en .env, primera prueba del pack semanal) mas
adelante.
-> [[tecnologia/agente-ia]]


## [2026-11-12] contenido | Campaña de Instagram del ciclo «La importancia de invertir»
Diego lanza un ciclo de 4 charlas presenciales y gratuitas para jóvenes (amigos scouts
y compañeros de universidad), preparado en su proyecto de Claude. Creada la campaña:
carrusel ciclo 01 (presentación) y ciclo 02 (los 10.000 € del cajón, adelanto de la
sesión 1), con imágenes en posts-instagram/post-ciclo-01-presentacion y
post-ciclo-02-diez-mil-cajon y fuentes en slides/c1-* y c2-*; 3 guiones de reel,
stories y calendario propuesto (retrasa dos semanas el Bloque 03). Serie aparte
(post-ciclo-NN) para no pisar la numeración del Bloque 03. Sin fechas ni sitio todavía:
la llamada a la acción es comentar «CHARLAS». Dato que caduca: IPC adelantado de
octubre (4,9 %), revisar con el definitivo del 13 de noviembre.
-> [[contenido/ciclo-la-importancia-de-invertir]]

## [2026-12-09] curso | Temario de «Finanzas para Empezar» y módulo 1
Temario de 14 módulos y 100 h en [[temario]]; indice.json y modulo-01.json (16 lecciones, 240 min) en finstreak/content/curso/. Pendiente de verificador-financiero.

## [2026-12-09] estrategia | Relanzamiento de Arquitectura Financiera (propuesta)
Encargo de la sesión principal. Auditoría (sin constancia de publicación de los posts 06-10 ni de la campaña de charlas; log parado desde el 2026-11-12), imagen renovada (bio en 3 variantes, destacadas, pilares, criterios visuales), plan de 30 días con 15 piezas (11 dic – 8 ene) y 4 borradores en `posts/post-18..21`. Añadida sección `(propuesta 2026-12-09)` a `brand-profile.md` (segmento 16-17, cadencia, curso). Contradicciones señaladas sin resolver: dos handles (`@arquitectura_financieralife` frente a `@arquitecturafinanciera` en el CLAUDE.md de la carpeta), 2 posts/semana frente a 1 cada 2 días, curso FinStreak frente al mini-curso de 49/79 €. Nada publicado, cuenta sin tocar.
→ [[estrategia/relanzamiento-2026-12]], [[marca/imagen-renovada-2026-12]], [[contenido/relanzamiento-piezas-01-04]]

## [2026-12-09] decision | Relanzamiento: decisiones de Diego aplicadas
Cuenta = `@arquitectura_financieralife` (`@arquitecturafinanciera` queda como dato caducado, anotado en el CLAUDE.md sin borrar). Paso 1: pasar a cuenta Creador (Educación) y vincular Facebook. Curso «Finanzas para Empezar» gratis dentro de FinStreak; cursos de pago más adelante; enlace de bio a la app y la newsletter (fila nueva en §1 de `sistema-ingresos-marca-personal.md`). Ritmo: una pieza cada 2 días, también en exámenes. Propuestos 3 usuarios de correo.
→ [[estrategia/relanzamiento-2026-12]] §5, [[marca/imagen-renovada-2026-12]]

## [2026-12-09] curso | Módulos 2 (Presupuesto y 50/30/20) y 6 (Leer tu nómina)
modulo-02.json (24 lecciones, 420 min = 7 h) y modulo-06.json (27 lecciones, 480 min = 8 h) en finstreak/content/curso/. M6 con cifras 2026 comprobadas en BOE (Orden PJC/297/2026 y RD 126/2026); `[VERIFICAR]` en cotización de becarios, autónomos, Estatuto de los Trabajadores y herramienta AEAT. Sin ejecutar `node` (la sesión no tenía Bash): estructura y minutos revisados a mano. Pendiente de verificador-financiero.
→ [[modulo-02]], [[modulo-06]]

## [2026-12-09] curso | Correcciones del verificador en el módulo 6
modulo-06.json: aplicadas las 9 correcciones (mínimas por grupo, simulador AEAT, SMI 2027, menores, prácticas, ET); sin `[VERIFICAR]`. Pendiente de nueva revisión.

## [2026-12-09] decision | Relanzamiento: nada publicado, reserva, pilar noticias, reels
D3: la cuenta no tiene ninguna publicación (corrección: el Bloque 01 no salió; avisos añadidos en bloque-01, bloque-02, brand-profile). Posts 00-10 como reserva de piezas. D5: charlas en pausa. D4: FinStreak usa la paleta de AF (tokens exactos en la página de imagen). D7: 16-17 aprobado. Pilar nuevo «La noticia y tu bolsillo» (máx. 1/3). 1 reel semanal hecho por Claude con 3 plantillas. Calendario ampliado a 25 piezas + reels hasta el 28 ene y `calendario.json` del flujo actualizado. Choque abierto D8: voz sintética frente a la política de IA del brand-profile.
→ [[estrategia/relanzamiento-2026-12]] §6, [[marca/imagen-renovada-2026-12]] §5-6

## [2026-12-09] curso | Módulos 3 (Cuentas, bancos y medios de pago) y 7 (La renta)
modulo-03.json (20 lecciones, 360 min = 6 h) y modulo-07.json (30 lecciones, 540 min = 9 h) en finstreak/content/curso/. Cifras: FGD 100.000 € (Banco de España), obligación de declarar Renta 2025 y mínimo/gastos (AEAT), calendario (Orden HAC/277/2026, BOE). Varias marcas `[VERIFICAR]` (ver modulo-07.md). Horas acumuladas: 34 de 100. Sin ejecutar `node` (sin Bash): estructura y minutos revisados con grep. Pendiente de verificador-financiero.
→ [[modulo-03]], [[modulo-07]]

## [2026-12-09] curso | Módulos 4 (Fondo de emergencia) y 5 (Fraudes y estafas)
modulo-04.json (21 lecciones, 360 min = 6 h) y modulo-05.json (23 lecciones, 360 min = 6 h) en finstreak/content/curso/. M5 con fuentes CNMV (Advertencias), Banco de España (portal fraude), RDL 19/2018 (BOE, 13 meses) e INCIBE 017; `[VERIFICAR]` en registro cripto y denuncia online. Horas acumuladas: 46 de 100. Sin ejecutar `node` (sin Bash): minutos sumados con grep, comillas revisadas por regex. Pendiente de verificador-financiero.
→ [[modulo-04]], [[modulo-05]]

## [2026-12-09] curso | Correcciones del verificador en M3 y M7
Aplicadas las 15 correcciones (FGD con RD 2606/1996, Bizum y menores, becas, reducción art. 20, fraccionamiento 60/40, devolución, prescripción); sin `[VERIFICAR]` en los dos JSON. Pendiente de nueva revisión.

## [2026-12-09] curso | Correcciones del verificador en M4 y M5
FGD con fuente fgd.es, MiCA/CNMV en cripto, arts. 43 y 45 RDL 19/2018, atribuciones BdE/CNMV recortadas, cuenta de menores en general; sin `[VERIFICAR]` en los JSON.

## [2026-12-09] curso | Módulos 8 (Deuda y crédito) y 9 (Alquilar e independizarte)
modulo-08.json y modulo-09.json (31 lecciones y 480 min = 8 h cada uno) en finstreak/content/curso/. M8: Ley 16/2011 (BOE), jurisprudencia del Supremo sobre usura en revolving (2015, 2020, 2022), CIRBE (Banco de España). M9: LAU arts. 9, 10, 11, 18, 20, 36 (BOE consolidado) y Ley 12/2023. `[VERIFICAR]`: 3 en M8 y 5 en M9 (ver modulo-08.md y modulo-09.md). Horas acumuladas: 62 de 100. Sin Bash: minutos y estructura comprobados con grep. Pendiente de verificador-financiero.
→ [[modulo-08]], [[modulo-09]]

## [2026-12-09] marca | Correo de la marca creado
arquitecturafinancieralife@outlook.es. Puesto en FinStreak (NEXT_PUBLIC_CONTACTO_EMAIL) y en el flujo (CONTACTO_EMAIL, .env creado desde .env.example).

## [2026-12-09] curso | Módulo 11 (Invertir paso a paso)
modulo-11.json (48 lecciones x 15 min = 720 min = 12 h, quizzes con la correcta repartida 12/12/12/12) en finstreak/content/curso/. Fuentes: INE (IPC dic 2025), AEAT Manual Renta 2025 (art. 66.2 LIRPF, escala 19-30 %), CNMV (ficha FOGAIN), Reglamento (UE) 2023/1114. Sin productos, gestoras ni brókers nombrados. Muchos `[VERIFICAR]` (ver modulo-11.md). Horas acumuladas: 74 de 100 (M1-M9 + M11). Sin Bash: sumas y reparto comprobados con grep. Pendiente de verificador-financiero.
→ [[modulo-11]]

## [2026-12-09] curso | Corrección M8 y M9 (LAU tras RDL 29/2026, usura, CIRBE)
modulo-08.json y modulo-09.json corregidos sin `[VERIFICAR]`; LAU citada como texto vigente a 9-12-2026 (arts. 9, 10, 11, 17.6, 18, 20, 21, 36 leídos en el BOE consolidado). Pendiente de verificador-financiero. Ver modulo-08.md y modulo-09.md.

## [2026-12-09] curso | Módulos 10 (Inflación e interés compuesto) y 13 (Pensiones y largo plazo)
modulo-10.json (31 lecciones, 420 min = 7 h) y modulo-13.json (24 lecciones, 300 min = 5 h) en finstreak/content/curso/; indice.json ya los recogía con esas horas. Quizzes con la correcta repartida 8/8/7/8 (M10) y 6/6/6/6 (M13). Fuentes: INE (IPC dic 2025, 2,9 %), Seguridad Social, BOE (Ley 27/2011, LGSS, Ley 35/2006); todo visto solo en resultados de búsqueda, así que M13 lleva muchos `[VERIFICAR]` (edad 2027, base reguladora 2026, MEI, límites de planes, rescate). Sin productos ni entidades. Horas acumuladas: 86 de 100 (M1-M11 y M13). Sin Bash: sumas y reparto comprobados con grep. Pendiente de verificador-financiero.
→ [[modulo-10]] · [[modulo-13]]

## [2026-12-09] curso | Correcciones del verificador en M11
13 correcciones aplicadas en modulo-11.json y modulo-11.md (CFD/ESMA, MiCA, FOGAIN, escala del ahorro con arts. 66.1 y 76.1, compensación, recompra, art. 94.1.a, caídas del S&P sin cifra exacta, SPIVA). Sin `[VERIFICAR]` restantes. Horas sin cambios (12).

## [2026-12-09] curso | Módulos 12 (Pedir una hipoteca) y 14 (Proyecto final)
modulo-12.json (37 lecciones, 540 min = 9 h; correcta 10/9/9/9) y modulo-14.json (21 lecciones, 300 min = 5 h; correcta 6/5/5/5) en finstreak/content/curso/; indice.json ya los recogía con esas horas. Fuentes: Ley 5/2019 (art. 14.1.e y art. 23.5 y 23.7 leídos en el BOE consolidado), Banco de España (gastos, RDL 17/2018), BOE-A-2026-14404 (aval ICO hasta 31-12-2027, PDF no abierto). Con `[VERIFICAR]` en M12: ITP/IVA/AJD, euríbor, arts. 14-15, FiAE, subrogación, edad y porcentaje del aval. M14 sin cifras normativas. Las 5 calculadoras se usan en M14. Horas acumuladas: 100 de 100, curso completo. Sin Bash: sumas y reparto comprobados con grep. Pendiente de verificador-financiero.
→ [[modulo-12]] · [[modulo-14]]

## [2026-12-09] curso | Módulo 2 reescrito en formato Duolingo
modulo-02.json: mismas 24 lecciones e id, ahora 4-5 textos cortos y 14-16 ejercicios por lección (quiz, vf, huecos, ordenar, parejas, numero), con repaso de lecciones previas al final. 256 min = 4,3 h (antes 7 h); indice.json actualizado en esa línea. Sin cifras normativas. Pendiente de verificador-financiero.
→ [[modulo-02]]

## [2026-12-09] curso | Módulo 1 reescrito en formato Duolingo (piloto)
modulo-01.json: mismas 16 lecciones, id, orden y xp; 5 textos de 40-80 palabras y 15 ejercicios por lección (240 en total), 11 min cada una = 176 min = 2,9 h (antes 4 h). indice.json: m01 2,9 h y horas_totales 96,2 (con M2 en 4,3). Única cifra normativa: 2 % del BCE (julio de 2021). Creada la página modulo-01.md. Pendiente de validación con node y de verificador-financiero.
→ [[modulo-01]]

## [2026-12-09] curso | Módulo 4 reescrito en formato Duolingo
modulo-04.json: mismas 21 lecciones, id, orden y xp; 4-5 textos y 12-14 ejercicios por lección (6 tipos), repasos al final desde l02. 192 min = 3,2 h (antes 6 h); indice.json solo m04 (horas_totales sin tocar). Única cifra normativa: FGD 100.000 € por titular y entidad (Banco de España, consultado 2026-12-09). Pendiente de verificador-financiero.
→ [[modulo-04]]

## [2026-12-09] curso | Módulo 3 reescrito en formato Duolingo
modulo-03.json: mismas 20 lecciones, id, orden y xp; 4-5 textos y 12-16 ejercicios por lección (6 tipos), repasos al final. 195 min = 3,3 h (antes 6 h); indice.json solo m03 (horas_totales sin tocar). Normativa: FGD 100.000 € (RD 2606/1996), RDL 19/2017 (cuenta de pago básica) y RDL 19/2018 (PSD2), sin cifras de comisión. Pendiente de verificador-financiero.
→ [[modulo-03]]

## [2026-12-09] curso | Temario ampliado (propuesta)
Nueva página temario-ampliado.md: 26 módulos (m01-m14 + 12 nuevos m15-m26 en tres bloques: Inversión a fondo, Bolsa y empresas, Vida adulta y patrimonio), 658 lecciones y ~100,6 h; M5-M14 a 25-28 lecciones; m14 queda último. Propuesta pendiente de OK de Diego; no se tocaron indice.json ni los modulo-XX.json.
→ [[temario-ampliado]]

## [2026-12-09] curso | Módulo 5 (Fraudes y estafas) reescrito en formato Duolingo
modulo-05.json: 26 lecciones con ids del temario ampliado (l01-l26), 240 min = 4 h (antes 23 lecciones y 6 h), 4-5 textos y 12-14 ejercicios de 6 tipos por lección. Normativa: RDL 19/2018 arts. 43, 45 y 46 (13 meses, devolución al final del día hábil siguiente, 50 euros), leída en el texto consolidado de boe.es el 2026-12-09. Los ids antiguos se movieron (mapa en modulo-05.md). indice.json sin tocar (aún 6 h y 23 lecciones). Pendiente de verificador-financiero.
→ [[modulo-05]]

## [2026-12-09] curso | Módulo 15 (ETFs y fondos indexados), nuevo, formato Duolingo
modulo-15.json: 26 lecciones de 9 min = 234 min = 3,9 h; 104 textos y 337 ejercicios (6 tipos), 4 retos y 2 calculadoras (interes-compuesto). Sin productos, gestoras ni brókers nombrados (índices solo como ejemplo); menores: «cuando cumplas 18». Fuentes: SPIVA Europa (cierres 2024 y 2025), ESMA (informe 2025), LIRPF art. 94 y Ley 11/2021 (AEAT). indice.json sin tocar. Pendiente de verificador-financiero.
→ [[modulo-15]]

## [2026-12-09] curso | Módulo 16 (Diversificación y riesgo), nuevo, formato Duolingo
modulo-16.json: 25 lecciones de 9 min = 225 min = 3,75 h; 100 textos, 329 ejercicios (6 tipos), 2 retos, sin calculadoras. Sin productos ni entidades; carteras de ejemplo ficticias; menores: «cuando cumplas 18». Fuentes: Banco de España (FGD 100.000 €), CNMV ficha GR14 (FOGAIN), caídas del S&P 500 en 2007-2009, 2020 y 2022 (redondeadas, marcadas [VERIFICAR]). `n` = 13 según temario. indice.json sin tocar. Pendiente de verificador-financiero.
→ [[modulo-16]]

## [2026-12-09] curso | Módulo 6 (Leer tu nómina), reescrito en formato Duolingo
modulo-06.json: 26 lecciones = 240 min = 4,0 h (antes 27 lecciones de 15 min y 8 h); 104 textos y 334 ejercicios (6 tipos), 5 retos y 1 calculadora (nomina-neta). Ejemplos de nómina ficticios, sin productos ni entidades; menores: <16 no pueden trabajar, 16-17 con límites, paro y autónomo «cuando empieces a trabajar». Fuentes: Orden PJC/297/2026 y tablas de seg-social.es (cotizaciones y bases 2026), RD 126/2026 y RD 1013/2026 (SMI 2026 y 2027), Estatuto de los Trabajadores (BOE, arts. 6, 11, 14, 31, 34, 35, 38, 49, 53, 56, 59), SEPE (paro). Ids antiguos no mapeables (archivo sobrescrito). indice.json sin tocar (horas a alinear). Verificado por verificador-financiero con cambios aplicados (2026-12-09): sin [VERIFICAR]; confirmados en fuente oficial retención mínima 2 % (RIRPF 86.2), IT 60/75 % y empresa días 4-15 (seg-social.es) y escala de paro 120/180 días (SEPE); tarifa plana sin cifra; mes con extra 2.660,15 €.
→ [[modulo-06]]

## [2026-12-09] query | FinStreak frente a Duolingo
Análisis con fuentes públicas (blog de Duolingo, CHI 2022, prensa sobre energía 2025) y el código de FinStreak: 8 puntos fuertes, 7 débiles y 10 mejoras (propuesta). Hallazgo: /repaso es aleatorio, sin fallos ni repetición espaciada.
→ [[finstreak-vs-duolingo]]
## [2026-12-09] sesion | FinStreak aprendizaje v2: repaso espaciado, nodos, meta diaria, protector de racha, XP por dominio (rama aprendizaje-v2, SQL sin aplicar)

## [2026-12-09] sesion | FinStreak: SQL aprendizaje-v2 aplicado en producción
Aplicado por Claude desde el SQL Editor de Supabase (proyecto finstreak, main), en una transacción BEGIN/COMMIT. Verificado: 3 columnas en profiles, 4 tablas, registrar_respuestas y mi_estado_aprendizaje creadas; _dar_xp y completar_leccion en versión v2. Nota: el traductor de Chrome rompe el panel de Supabase (desactivarlo en esa web). Falta: probar la rama aprendizaje-v2, merge y deploy.

## [2026-12-09] curso | Módulo 17 (Renta fija y bonos), nuevo, formato Duolingo
modulo-17.json: 25 lecciones de 9 min = 225 min = 3,75 h (24 del temario más un repaso final); 100 textos, 301 ejercicios (6 tipos), 2 retos y 1 calculadora (interes-compuesto). Sin productos, emisores privados, gestoras ni brókers nombrados; ejemplos ficticios; menores: «cuando cumplas 18». Fuentes: CNMV (renta fija pública y documentos sobre preferentes), Banco de España y Tesoro (subastas, cuentas directas, FGD), AEAT Manual de Renta 2025 (Letras sin retención, cupones con retención, base del ahorro). 3 marcas [VERIFICAR] iniciales. `n` = 14 según temario. indice.json sin tocar.
→ [[modulo-17]]

## [2026-12-09] curso | Correcciones del verificador en M17 (verificado con cambios aplicados)
Veredicto CAMBIOS aplicado: tramos del ahorro completos y retención del cupón al 19 % (LIRPF 66.2, 76 y 101.4), Letras sin retención salvo cuentas basadas en Letras (RIRPF 75.3.b), obligaciones a 7-50 años (tesoro.es), obligaciones indexadas vigentes, 2022 sin cifra, FGD a fgd.es, vf del mercado regulado, l16 y l17 suavizadas. Sin [VERIFICAR]. Última revisión de la versión BOE de cifras fiscales: 21/12/2024.
→ [[modulo-17]]

## [2026-12-09] curso | Módulo 18 (Fiscalidad de las inversiones), nuevo, formato Duolingo
modulo-18.json: 24 lecciones de 9 min = 216 min = 3,6 h (las 24 listadas en el temario; la tabla decía 26); 96 textos, 312 ejercicios (6 tipos), 2 retos, sin calculadoras. Sin productos, entidades ni brókers nombrados; ejemplos ficticios con aviso educativo; menores: «cuando cumplas 18». Fuentes (ejercicio 2025, consultadas el 09-12-2026): LIRPF arts. 25, 33.5, 35, 37, 46, 49, 80, 94 y 101.4 (BOE-A-2006-20764), AEAT Manual de Renta 2025 y cuadro de retenciones 2025, AEAT modelo 720, AEAT ficha de EE. UU., AEAT Manual de Patrimonio 2025 e IRS (W-8BEN). 8 marcas [VERIFICAR] en el texto (recompra en fondos, exceso de retención en origen, vigencia del W-8BEN, modelo 721, intercambio de información, conversión de divisa, Sucesiones y Donaciones, rectificación). `n` = 15 según temario. indice.json sin tocar. Pendiente de verificador-financiero.
→ [[modulo-18]]

## [2026-12-09] curso | Correcciones del verificador en el módulo 18
Veredicto CAMBIOS aplicado (C1-C11 y extras): tramos citados como arts. 74 y 76; recompra de fondos a 1 año y valores admitidos a 2 meses; modelo 721 confirmado (Orden HFP/886/2023); retirados el intercambio de información, la reclamación en origen, el tipo de cambio por fecha, la exención de vivienda de Patrimonio y las referencias a F2 y anexo C; pensiones con el límite del 30 %; corrección por declaración complementaria o sustitutiva (art. 122 LGT). Sin marcas [VERIFICAR]. m13: resumen con el 30 %. Estado: verificado con cambios aplicados.
→ [[modulo-18]]

## [2026-12-09] curso | M17 verificado (segunda vuelta)
Verificador: tramos del ahorro y retenciones OK. Aplicadas por la sesión principal las correcciones de citas: plazos de obligaciones atribuidos a las subastas del Tesoro 2026 (no a la CNMV), sin «IPC» como índice de los indexados, sin citas al Manual de Renta no abierto (sustituidas por LIRPF 66.2, 76, 101.4 y RIRPF 75.3.b), sin atribuir a folletos de la CNMV lo de preferentes. Listo para sync.

## [2026-12-09] curso | Tanda M6, M17 y M18 cerrada
Los tres verificados y corregidos (M17 en dos vueltas). Decisión de la sesión principal en M6: 16-17 años trabajan con consentimiento o autorización de padres o tutores (art. 7.b ET), no «solo si viven de forma independiente». indice.json: m06 a 4 h, m17 y m18 añadidos (n 14 y 15), horas_totales 99,7. sync-curso: 486 lecciones; el SQL borra m06-l27 del catálogo. Build OK. Commit 82bc332 en la rama aprendizaje-v2 (sin push).

## [2026-12-09] sesion | Catálogo de lecciones aplicado en Supabase
Aplicado por Claude (transacción). Verificado: 486 lecciones, m17 = 25, m18 = 24, m06 = 26, m06-l27 eliminada. Falta probar la rama aprendizaje-v2, merge y deploy.

## [2026-12-09] sesion | FinStreak publicado: aprendizaje v2 + M6, M17 y M18
main avanzado a 82bc332 (fast-forward desde aprendizaje-v2) y push a GitHub por orden de Diego; Vercel desplegó OK. /, /login, /ruta y /repaso responden 200. Pendiente: prueba con usuario real (amigo de Diego) de lección, repaso, meta y protector.

## [2026-12-09] curso | Minutos reales en M7-M14 y tanda final lanzada
Las lecciones antiguas de M7-M14 (2-3 bloques) decían 12-18 min; recalculados (2-4 min) y horas del índice ajustadas: total del curso 45,8 h. Publicado (main 699c402, Vercel OK). Lanzados 8 agentes disenador-curso para rehacer M7-M14 en formato Duolingo.

## [2026-12-09] curso | Módulo 14 (Proyecto final: tu plan financiero) reescrito en formato Duolingo
`finstreak/content/curso/modulo-14.json` rehecho: 24 lecciones de 9 min (216 min = 3,6 h; antes 21 lecciones y 0,88 h en el JSON), 96 textos, 325 ejercicios de 6 tipos, 24 retos y las 5 calculadoras (una vez cada una). `correcta` de quizzes 24/24/24/24. Casos ficticios (Nora, Hugo, Álex, Lucía); sin cifras normativas nuevas (solo FGD 100.000 €, ya verificada en M4/M16). Sin `[VERIFICAR]`. `indice.json` sin tocar (m14 sigue con 5 h: reconciliar al sincronizar). Wiki: `wiki/curso/modulo-14.md` (con la lista de ids antiguos) e `index.md`. Pendiente de verificador-financiero.

## [2026-12-09] curso | Módulo 13 (Pensiones y largo plazo) reescrito en formato Duolingo
`finstreak/content/curso/modulo-13.json` rehecho: 25 lecciones de 9 min (225 min = 3,75 h; antes 24 lecciones y 5 h en la página), 100 textos, 325 ejercicios de 6 tipos, 3 retos y 2 calculadoras `interes-compuesto`. `correcta` de quizzes 25/25/25/25. Cifras de fuentes oficiales con fecha: LGSS arts. 205, 207, 209, 210 (BOE consolidado 25-11-2026), LIRPF arts. 51 y 52 (límite 1.500 € o 30 % de rendimientos netos si es menor, +8.500 € de empresa), MEI 0,9 % 2026 (Orden PJC/297/2026). Sin gestoras ni productos; menores con «cuando empieces a trabajar» o «cuando cumplas 18». Sin `[VERIFICAR]`; quedan sin abrir en BOE el art. 208 (anticipada voluntaria), el art. 58 (revalorización), el RDL 1/2002 y el RDL 13/2022: a confirmar. `indice.json` sin tocar (m13 sigue con 5 h: reconciliar al sincronizar). Wiki: `wiki/curso/modulo-13.md` (con la lista de ids antiguos) e `index.md`. Pendiente de verificador-financiero.

## [2026-12-09] curso | Módulo 13 verificado con cambios aplicados
Veredicto CAMBIOS de verificador-financiero aplicado en `modulo-13.json`: l01 (arts. 369.1 y 363, residencia), l07 (arts. 207.1.d, 208.1.c y 210.2 con 2 % por 6 meses), l17 (art. 209.1.b), l11 (tope conjunto 8.500 €), l15 (art. 8.8 y 8.6 RDL 1/2002; retirado el calendario 2025), l16 (condiciones PIAS), l03 (menores, ET arts. 6.1 y 7.b), l23 (42 años: 162.280 €), l22 («ayuda»). Sin `[VERIFICAR]`. `indice.json` sin tocar (m13 3,75 h frente a 5 h del índice).

## [2026-12-09] curso | Módulo 11 (Invertir paso a paso) rehecho en formato Duolingo
`finstreak/content/curso/modulo-11.json` rehecho según el temario ampliado: 28 lecciones de 9 min (252 min = 4,2 h; antes 48 lecciones de 15 min), 112 textos, 364 ejercicios de 6 tipos, 9 retos y calculadoras fondo-emergencia, interés compuesto (x2) y 50/30/20. `correcta` de quizzes 28/28/28/28. Fuentes oficiales con fecha: CNMV (FOGAIN 100.000 €, test de conveniencia e idoneidad MiFID), Banco de España (FGD 100.000 € por titular y entidad), ESMA 27-03-2018 (CFD), BOE (Código Civil art. 315; LGT art. 66). Sin productos ni cripto; menores: «cuando cumplas 18». Sin `[VERIFICAR]`. `indice.json` sin tocar (m11 sigue con 12 h: reconciliar a 4,2 al sincronizar). Wiki: `wiki/curso/modulo-11.md` (con la lista de ids antiguos) e `index.md`. Verificado con cambios aplicados (verificador-financiero, 2026-12-09, CAMBIOS sin bloqueos): l03 horizontes como convención didáctica, l10 IBEX 35 (BME), l14 LIRPF arts. 66 y 76, l18 explicación ESMA, l20 representantes legales y Código Civil sin número de artículo.

## [2026-12-09] curso | Módulo 8 (Deuda y crédito) rehecho en formato Duolingo
`finstreak/content/curso/modulo-08.json` rehecho según el temario ampliado: 24 lecciones (22 de 9 min y 2 casos de 11 = 220 min = 3,7 h; antes 31 lecciones y 8 h), 96 textos, 312 ejercicios de 6 tipos, 2 retos (l12, l20) y calculadoras `cuota-hipoteca` (l04) e `interes-compuesto` (l07). `correcta` de quizzes 24/24/24/24. Fuentes oficiales con fecha 09-12-2026: Ley 16/2011 (BOE-A-2011-10970: arts. 3.c, 6, 10, 14, 20, 28, 29, 30, 32), RDL 44/2026 (BOE 25-11-2026, BOE-A-2026-24702; en vigor el 25-01-2027, sustituye a la Ley 16/2011; límite transitorio de TAE del 22 % según su preámbulo), Ley de usura de 1908 (BOE-A-1908-5579, arts. 1 y 3), LOPDGDD (BOE-A-2018-16673, art. 20.1 y DA 6ª), Código Civil (arts. 1822 y 1830), TRLC (BOE-A-2020-4859, arts. 486 y ss.) y Banco de España (Portal del Cliente Bancario y CIRBE). Sin entidades, marcas ni productos; menores con «cuando cumplas 18». Sin `[VERIFICAR]`. `indice.json` sin tocar (m08 sigue con 8 h: reconciliar al sincronizar). Se perdió el listado de ids antiguos (sobrescrito sin copia). Wiki: `wiki/curso/modulo-08.md` e `index.md`. Pendiente de verificador-financiero.

## [2026-12-09] curso | Módulo 10 (Inflación e interés compuesto) rehecho en formato Duolingo
`finstreak/content/curso/modulo-10.json` rehecho según el temario ampliado: 26 lecciones de 9 min (234 min = 3,9 h; antes 31 lecciones y 7 h en la página, 1,13 h en el JSON), 104 textos, 319 ejercicios de 6 tipos, 6 retos y 4 calculadoras `interes-compuesto`. `correcta` de quizzes 13/14/14/14 y de huecos repartida en 0-2. Cálculos de compuesto, regla del 72, TAE, deudas y comisiones comprobados a mano. Fuentes oficiales con fecha: INE (indicador adelantado IPC noviembre 2026: 4,1 % general y 2,6 % subyacente, nota del 27-11-2026; media anual 2025: 2,7 %), BCE (objetivo simétrico del 2 %, estrategia 30-06-2025), AEAT/LIRPF (primer tramo del ahorro 19 % hasta 6.000 €, ejercicio 2025). Sin productos ni entidades; menores: «cuando cumplas 18». Sin `[VERIFICAR]`. `indice.json` sin tocar (m10 sigue con 1,13 h: reconciliar a 3,9 al sincronizar). Wiki: `wiki/curso/modulo-10.md` (con la lista de ids antiguos) e `index.md`. Verificado con cambios aplicados (verificador-financiero, 2026-12-09): LIRPF arts. 66 y 76 (19 % = 9,5 % + 9,5 %, territorio común) en l18 y l25, Philip Cagan, 1,82 con tolerancia 0,01 (l20), 26,82 % (l16) y «sin riesgo de mercado» (l22).

## [2026-12-09] curso | Módulo 12 (Pedir una hipoteca) rehecho en formato Duolingo
`finstreak/content/curso/modulo-12.json` rehecho según el temario ampliado: 24 lecciones de 9 min (216 min = 3,6 h; antes 37 lecciones y 9 h en la página, 1,33 h en el índice), 96 textos, 312 ejercicios de 6 tipos, 2 retos y 1 calculadora `cuota-hipoteca`. `correcta` de quizzes 24/24/24/24 y de huecos repartida en 0-2. Cuotas del sistema francés comprobadas a mano (100.000 € al 3 % a 25 años: 474,21 €; mes 1: 250 € de intereses y 224,21 € de capital). Fuentes oficiales con fecha: Ley 5/2019 (BOE consolidado, actualización 25-11-2026: arts. 12, 14, 15, 17, 23, 24, 25), euríbor a un año noviembre 2026 = 3,314 % (Resolución BdE de 1-12-2026, BOE-A-2026-25354), aval público (BOE-A-2026-14404, adenda: plazo 31-12-2027, 35 años, patrimonio 150.000 €), Ley 38/1999 (arts. 19 y 20, disp. adic. 1.ª), Portal del Cliente Bancario y Guía BdE 2013 (80 % de la tasación como práctica habitual). ITP, IVA y AJD solo como existencia, sin tipos. Sin bancos ni productos; menores: «cuando cumplas 18». Sin `[VERIFICAR]`. Dudas: el porcentaje del aval (20 %/25 %) sale de una nota de La Moncloa de 2024 citada con fecha; la lectura del art. 23 y del art. 2 de la Ley 2/1994 fue parcial. `indice.json` sin tocar (m12 sigue con 1,33 h: reconciliar a 3,6 al sincronizar). Wiki: `wiki/curso/modulo-12.md` (con la lista de ids antiguos) e `index.md`. Pendiente de verificador-financiero.

## [2026-12-09] curso | Módulo 12 corregido tras el verificador
AJD del préstamo atribuido al RDL 17/2018 (art. 29 TR ITPAJD, BOE-A-1993-25359), no a la Ley 5/2019 (l04 quiz y texto, objetivo 3). Aval 20 %/25 % y 100 % como «nota del Gobierno de 23-10-2024, comprueba en el ICO». Art. 23: retirada la mención a suspensión (queda «comprueba en el BOE cambios recientes»). Revisadas l08-l24: todas las cuotas y numéricos recalculados y correctos; suavizadas afirmaciones sin fuente. JSON sin tocar en estructura; `correcta` sigue 24/24/24/24. Pendiente de verificador-financiero.

## [2026-12-09] curso | Módulo 12 verificado con cambios aplicados (segunda verificación)
l04: «desde noviembre de 2018». l15: retirado «tope de la pérdida financiera» (sin artículo citado). l21: Ley 2/1994 art. 2 modificado por la DF 3.ª de la Ley 5/2019 (orden corregido) y retirados los plazos de 15 y 7 días. l22: V/F de la demora como «remuneratorio más tres puntos (art. 25)». l18-l19: aval 20 %/25 %/100 % como «nota del Gobierno de 23-10-2024; confirma en el ICO». Estado: verificado con cambios aplicados; sin `[VERIFICAR]`.

## [2026-12-09] curso | Correcciones del verificador en el módulo 14 (verificado con cambios aplicados)
`modulo-14.json`: Nora con colchón de 2.000 € y gastos de 1.160 € (l16: faltan 250 €/mes, aguanta 8 meses; l18: 2.000 ÷ 236 ≈ 8,5 meses y texto «poco margen»); l22 «unos 22» meses con 3.000 €; l15 el 30 % se declara «criterio propio, no norma»; l14 aclara «5 % nominal anual, capitalización mensual». Sin más usos de 1.100 € o 11,4 de Nora (los 2.700 € restantes son del ejemplo genérico de 900 € de gastos). JSON revisado de nuevo.

## [2026-12-09] curso | Módulo 9 (Alquilar e independizarte) rehecho en formato Duolingo
`finstreak/content/curso/modulo-09.json` rehecho según el temario ampliado: 25 lecciones de 9 min (225 min = 3,75 h; antes 31 lecciones y 8 h), 100 textos, 325 ejercicios de 6 tipos, 6 retos y calculadoras `50-30-20` (l02) y `fondo-emergencia` (l06). `correcta` de quizzes 25/25/25/25. Fuentes oficiales consultadas el 2026-12-09: LAU (BOE-A-1994-26003, actualizada 7-10-2026 y 13-11-2026: arts. 2, 5, 8, 9, 10, 11, 17.6, 18, 20, 21, 25, 36, 37), Ley 12/2023 art. 18 (zonas tensionadas, 30 % y 3 puntos sobre IPC, 3 años), Ley 7/1985 arts. 15 y 16 (padrón), La Moncloa 17-9-2025 (Plan Estatal de Vivienda 2026-2030, solo existencia) y AEAT Manual Renta 2025 (deducción transitoria). Ayudas y deducciones sin cifras; IRAV sin valor. Sin portales, agencias ni entidades; menores: «cuando cumplas 18». Sin `[VERIFICAR]`. Dudas: art. 8 (subarriendo), art. 5 (turístico, con notas de modificación contradictorias), art. 25 (retracto), art. 21 (obras de más de 20 días) y la deducción por alquiler tras el RDL 29/2026 (el PDF de novedades de la AEAT no se pudo leer). `indice.json` sin tocar (m09 sigue con 8 h: reconciliar a 3,75 al sincronizar). Wiki: `wiki/curso/modulo-09.md` (con la lista de ids antiguos) e `index.md`. Pendiente de verificador-financiero.

## [2026-12-09] curso | Módulo 7 (La renta: tu primera declaración) rehecho en formato Duolingo
`finstreak/content/curso/modulo-07.json` rehecho según el temario ampliado: 28 lecciones (257 min = 4,3 h; antes 30 lecciones y 9 h), 112 textos, 364 ejercicios de 6 tipos (quizzes `correcta` 28/28/28/28), 6 retos y calculadoras `nomina-neta` (l20) y `fondo-emergencia` (l22). Fuentes consultadas el 2026-12-09, todas de la AEAT (Manual Renta 2025, campaña y avisos) y la LIRPF: obligación de declarar (22.000 €, 15.876 €, 1.600 €, 1.000 €), campaña 8-4 a 30-6-2026 (Orden HAC/277/2026), escala estatal art. 63.1.1.º, mínimos (5.550 € y descendientes), reducción art. 20 (7.302 €), deducción de 340 € (D.A. 61.ª), becas art. 7.j, 60/40 y 5-11-2026, rectificativa. Sin tramos autonómicos ni importes de comunidades; la deducción estatal por alquiler del RDL 29/2026 queda sin cifras y con aviso de comprobar (informes contradictorios sobre su convalidación). Sin `[VERIFICAR]`; ejemplos ficticios (Álex, Marta, Dani, Lía); menores: «cuando cumplas 18 / cuando empieces a trabajar». Dudas para el verificador: arts. 12, 17, 19.2.f, 45-46, 56-61, 82 y LGT 66 no abiertos hoy en el BOE; «menor de 25» y paro como rendimiento del trabajo. `indice.json` sin tocar (m07 sigue con 9 h y 30 lecciones: reconciliar a 4,3 al sincronizar). Wiki: `wiki/curso/modulo-07.md` (con los ids antiguos) e `index.md`. Pendiente de verificador-financiero.

## [2026-12-09] curso | Correcciones tras el verificador en el módulo 9
`modulo-09.json`: l21 reescrita sin cifras ni vigencia (RDL 29/2026: comprobar en la AEAT; transitorio pre-2015; autonómicas solo existencia; retirado el ejemplo de 780 €). l18 art. 21.5 (15 días naturales) y 21.3 (urgencia). l19 art. 5.e (31 días) y temporada (arts. 2.3 y 9 bis). l12 art. 20.2 según RDL 29/2026 (BOE-A-2026-20823). l09 fianza según comunidad. l20 sin reparto 60/40. Extras: l24 art. 36.7, l06 art. 20.1, l07 contrato verbal válido, l05 suavizado. `correcta` de quizzes sigue 25/25/25/25. Pendiente de verificador-financiero.

## [2026-12-09] sesion | Curso: M7-M14 rehechos en formato Duolingo y verificados
- Los 8 módulos antiguos (lecciones de 1-3 min) se han reescrito con lecciones de ~9 min y han pasado por verificador-financiero. Correcciones relevantes: M7, la reducción del art. 20 LIRPF se calcula sin los 2.000 € de la letra f (Marta pasa de «a devolver» a «a ingresar 196,50 €»); M8, el RDL 44/2026 sustituye a la Ley 16/2011 por fases (25-01, 25-02 y 25-05-2027) y se retira el límite TAE del 22 % no verificado; M9, sin cifras de la deducción estatal por alquiler (RDL 29/2026 sin confirmar).
- indice.json: 437 lecciones, 67,45 h. sync-curso y build OK. Commit local 3359e0c en finstreak (sin push; 60aa271 también pendiente). Falta aplicar el catálogo en Supabase con el OK de Diego.

## [2026-12-09] sesion | Curso M7-M14 publicado
- Con OK de Diego: catálogo de 437 lecciones aplicado en Supabase (count verificado) y push de 60aa271 + 3359e0c; Vercel desplegado con éxito.

## [2026-12-09] marca | Reel diario «La noticia y tu bolsillo» (propuesta)
- Nueva página [[estrategia/reel-diario]]: reel lun-vie sin voz (5 escenas, 30-45 s, ≤95 palabras), elección de noticia con fuentes oficiales y puntuación, plan B de 15 explicadores, guion de ejemplo con el IPC adelantado de nov 2026 (INE, 27-11-2026: 4,1 %, octubre 4,9 %), caption/CTA, 4 reels de Diego (tanda 22-23 dic) y cambios al calendario.
- Contradicción anotada: la decisión «sin voz» sustituye a la política de voz sintética para este reel. Pendiente de OK: tope de publicaciones de 1 a 2 al día, modo sin voz en `reel.js`, plantilla de 5 escenas, tope de noticias solo para el feed (D8), reglas de `calendario.json`. No se ha publicado ni programado nada.

## [2026-12-09] video | reel-plantilla
- Plantilla Remotion del reel «La noticia y tu bolsillo» en `arquitectura-financiera-agent/reels/` (`npm run reel -- <json>`), JSON de ejemplo marcado EJEMPLO y MP4 de prueba en `reels/output/` (33,2 s, 1080x1920, H.264+AAC, verificado con ffprobe). Runbook: [[tecnologia/reel-plantilla]]. No se ha publicado nada; falta integrar en el ciclo, URL pública y publicación como REELS.

## [2026-12-09] sesion | FinStreak: saltar niveles + diseño del reel diario
- Decisiones de Diego (2026-12-09): reel diario lun-vie sin voz (gratis), 1 reel semanal con Diego en cámara; FinStreak debe permitir saltar al nivel de cada uno.
- FinStreak: examen de salto (12 preguntas, aprueba con 10, corrección en Supabase con soluciones ocultas, 3 intentos/día, 25 XP por salto, lecciones convalidadas que siguen en el repaso). Aviso «¿Ya sabes de finanzas?» y «Saltar aquí» por módulo. Probado en Supabase dentro de una transacción revertida (suspenso 9/12, aprobado 11/12 → 106 lecciones convalidadas). Commit local en finstreak; falta aplicar saltar-nivel.sql + catálogo y push (OK de Diego).
- Reel diario: formato en [[reel-diario]] y plantilla Remotion en [[reel-plantilla]] (reel de prueba renderizado). Pendiente: decisiones de Diego (tope 2 publicaciones/día, D8) e integración en el ciclo (JSON, hosting del MP4, publicar REELS).

## [2026-12-09] sesion | Saltar niveles aplicado en Supabase
- Con OK de Diego: saltar-nivel.sql + catálogo con examen_banco aplicados (437 lecciones con orden, 4.738 soluciones, RPC saltar_a_modulo). Front-end en commit local 5ab7fdf, sin push. Decisiones sobre el reel registradas en [[reel-diario]] (noticias solo simbólicas).

## [2026-12-09] sesion | Saltar niveles publicado
- Push de 5ab7fdf con OK de Diego; Vercel desplegado. Reel: Diego aprueba una pieza al día alternando reel/post, mayoría explicadores cotidianos y noticia máx. 1/semana; integración en el ciclo en curso, desactivada por defecto (REELS_ACTIVOS=0).

## [2026-12-09] sesion | Reels sin voz integrados en el ciclo (desactivados)
- `reel-texto.js` + cambios en generar/verificar/publicar/ciclo; explicadores.json (18); esquema de la plantilla con escena `base` y `tipo` explicador|noticia. Todo tras `REELS_ACTIVOS` (0 por defecto, .env sin tocar, nada publicado). Pruebas: explicador y noticia (INE IPC adelantado nov 2026) renderizados y verificados en `pruebas-reels/cola/`. Runbook: [[tecnologia/reel-ciclo]]; decisiones en [[estrategia/reel-diario]].

## [2026-12-09] sesion | Newsletter con MailerLite encendida + reels integrados
- Con OK de Diego: NEWSLETTER_ENVIO=1. FinStreak recupera la casilla de consentimiento del registro y el interruptor del perfil (revert de 40e0eb2, main d3c8fce). El agente sincroniza altas/bajas con el grupo «Newsletter» de MailerLite en cada ciclo (src/suscriptores.js; solo recuentos en el log) y no programa campaña si el grupo está vacío; el aviso de veto adjunta también substack.html. Dominio con SPF, DKIM y DMARC correctos.
- Reels sin voz en el ciclo (commit 8f74ae9 del agente), desactivados con REELS_ACTIVOS=0; pruebas en pruebas-reels/cola/ (explicador del café y noticia del IPC de noviembre). Ver [[reel-ciclo]].

## [2026-12-09] sesion | Reels encendidos
- Con OK de Diego: REELS_ACTIVOS=1 en el .env del agente tras un ciclo en seco con cola aparte (generó y verificó un reel de prueba). Hoy ya se publicó el post del fondo de emergencia, así que la próxima pieza la genera el ciclo según la alternancia. Vigilar la primera subida real de un reel (cover JPEG y espera a FINISHED).

## [2026-12-09] sesion | Arreglos de app, newsletter, dominio y wiki
- FinStreak: portada sin «contenido premium»; página pública /newsletter (RPC alta_newsletter + tabla newsletter_altas, aplicada en Supabase; main 7551669); el agente pasa esas altas a MailerLite (commit fcdb257).
- reels/node_modules movido a %LOCALAPPDATA%\af-reels con unión (fuera de OneDrive); render comprobado.
- brand-profile: política de voz actualizada (reels sin voz + 1 de Diego); relanzamiento marcado como sustituido; handle corregido en CLAUDE.md.
- Vercel: app.arquitecturafinancieralife.es (producción) y arquitecturafinancieralife.es (redirección 307 a app). Supabase: redirect URL del dominio nuevo añadida (Site URL sin cambiar hasta que el DNS funcione). PENDIENTE de Diego en DonDominio: A @ 216.198.79.1 (sustituye 31.214.178.55) y CNAME app ff7e6052b7a9780f.vercel-dns-017.com. Sin tocar MX ni TXT.
- Pendiente: SMTP propio (Brevo) para los correos de Supabase; elegir un único canal de newsletter cuando MailerLite tenga suscriptores. Amigo: 3 lecciones hechas, 0 exámenes de salto.
