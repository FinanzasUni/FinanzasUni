---
tipo: sintesis
fecha_creacion: 2026-12-09
fecha_actualizacion: 2026-12-09
fuentes: [blog.duolingo.com (ruta, Practice Hub, energía), arXiv 2203.16175 (CHI 2022), PCWorld, Android Authority, código de finstreak/src a 2026-12-09]
---

# FinStreak frente a Duolingo: qué copiar y qué evitar

Contexto: el curso «Finanzas para Empezar» va en formato Duolingo dentro de FinStreak ([[temario-ampliado]]). /learn de Duolingo exige sesión; análisis hecho con fuentes públicas el 2026-12-09.

## Lo que ya tiene FinStreak (código, 2026-12-09)
Ruta de lecciones (`/ruta`), 6 tipos de ejercicio, XP con control en servidor (`completar_leccion`), racha (`StreakBadge`), retos, calculadoras, amigos, PWA. `/repaso` saca **15 ejercicios al azar** de lecciones hechas (sin fallos ni repetición espaciada). Sin meta diaria, sin protector de racha, sin ligas, sin vidas. Notificaciones de racha preparadas pero apagadas.

## Puntos fuertes de Duolingo (copiar)
1. **Ruta única y lineal**: secciones → unidades → niveles; siempre hay un "siguiente paso" obvio.
2. **Unidades con objetivo práctico** ("pedir en un restaurante"). En finanzas: "entender tu nómina", "hacer tu primer presupuesto".
3. **Repetición espaciada dentro de la ruta**: niveles de práctica intercalados que vuelven sobre lo anterior.
4. **Repaso de fallos** y práctica diaria personalizada (Practice Hub).
5. **Lecciones muy cortas** (2-5 min) y feedback inmediato con sonido y animación.
6. **Racha + protector de racha** y recordatorio diario: el hábito es el producto.
7. **Mini-unidades** para intermedios: bloques más cortos cuando el contenido se complica.
8. **Nivel «Legendario»** opcional: reto difícil sin ayudas para quien quiere dominar.

## Puntos débiles (evitar)
1. **Gamificación que sustituye al aprendizaje**: estudio CHI 2022 sobre foros de usuarios: gente obsesionada con XP y ligas que elige lo fácil y aprende menos.
2. **Ansiedad por la racha**: cuanto más larga, más duele perderla; motiva por miedo.
3. **Ligas que premian volumen**, no comprensión (farmear XP repitiendo lecciones fáciles).
4. **Energía/vidas como freno de pago**: en 2025 cambió vidas por energía que se gasta en cada ejercicio, acierte o no; quejas y peticiones masivas. Castiga al que quiere estudiar más.
5. **Muro de pago para el repaso bueno** (Practice Hub solo en Super).
6. **Poca profundidad y poca transferencia**: ejercicios de reconocimiento; cuesta pasar a usarlo en la vida real.
7. **Notificaciones agresivas** (culpa, búho insistente): con menores de 16-17 es mala idea.

## Propuestas para FinStreak (propuesta, pendiente de Diego)
| # | Mejora | Por qué | Esfuerzo |
|---|---|---|---|
| 1 | **Repaso inteligente**: guardar fallos por ejercicio y priorizarlos en `/repaso` con intervalos (1, 3, 7, 21 días) | Lo mejor de Duolingo, y gratis (su punto débil) | Medio: tabla `exercise_attempts` + lógica |
| 2 | **Nodos de repaso en la ruta** cada 4-5 lecciones | Repetición espaciada sin depender de que el usuario vaya a `/repaso` | Bajo |
| 3 | **Meta diaria elegible** (1, 2 o 3 lecciones / 5-15 min) y **protector de racha** (1 por semana, gratis) | Hábito sin ansiedad | Bajo |
| 4 | **Sin vidas ni energía**: errores sin castigo; el fallo programa un repaso | Diferencia clara frente a Duolingo y encaja con educación | Ninguno |
| 5 | **XP por dominio**, no por volumen: repetir una lección ya dominada da poco XP; el repaso de fallos da más | Evita farmear | Bajo (en `completar_leccion`) |
| 6 | **Misión práctica al cerrar cada unidad**: aplicar a tu vida (calcular tu neto con la calculadora, hacer tu presupuesto) | Transferencia real: el punto débil de Duolingo | Medio (contenido) |
| 7 | **«Legendario»** opcional por módulo: examen sin pistas, insignia | Profundidad para los avanzados | Medio |
| 8 | **Ligas solo entre amigos y opt-in**, o no ponerlas | Competencia sana; nada de rankings públicos con menores | Medio |
| 9 | **Notificaciones amables** y con tope: 1/día, sin culpa, desactivables; nunca de noche | Menores y bienestar | Ya preparadas |
| 10 | **Prueba de nivel** para saltar módulos | Quien ya sabe lo básico no se aburre | Medio |

Prioridad sugerida: 1 + 2 + 3 + 5 primero (núcleo de aprendizaje y hábito), después 6, y ligas al final o nunca.

## Implementado 2026-12-09

Propuestas 1, 2, 3, 4 y 5 aprobadas por Diego e implementadas en la rama local `aprendizaje-v2` del repo de FinStreak (sin push ni deploy). Build y lint pasan.
- **1 Repaso inteligente:** cada respuesta se registra; lo fallado se repite a 1, 3, 7 y 21 días (fallo: vuelve a 1). `/repaso` prioriza vencidos y más fallados y rellena con sorteo; el dashboard dice cuántos tocan hoy.
- **2 Nodos de repaso:** uno cada 5 lecciones en `/ruta`, generado en la UI (no toca `content/curso`).
- **3 Meta diaria y protector:** meta de 1-3 lecciones en `/profile`, progreso visible en dashboard y ruta; 1 protector gratis por semana (se recarga el lunes), visible junto a la racha. La lógica vive en SQL.
- **4 Sin vidas + XP por dominio:** no hay vidas ni energía. Repetir una lección da el 20 % (una vez al día por lección); repaso: 4 XP por vencido acertado, 1 por refuerzo, tope 50/día.
- **SQL pendiente:** `supabase/aprendizaje-v2.sql`, el último en aplicar (tras `seguridad-xp.sql` y `newsletter-consentimiento.sql`). Lo pega Diego en Supabase; hasta entonces la app funciona sin esas funciones.
- **Riesgo conocido:** el ejercicio se identifica por lección + índice de bloque; reordenar bloques de una lección desajusta sus repasos pendientes.
