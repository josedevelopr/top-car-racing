# IA de rivales

**Estado:** definición ampliada (v0.2) sobre la sección 4.4 del
documento maestro. Dueño del diseño de comportamiento; la arquitectura
(línea de carrera, perfil de velocidad, sensores) está en
[arquitectura-tecnica.md](arquitectura-tecnica.md) §9.

## Principio: mismas reglas que el jugador

Cinco rivales por carrera, basados en la línea de carrera derivada del
spline. **Cada rival produce el mismo `InputFrame` que un jugador y
mueve su auto con el mismo `VehicleController`.** Sin bonos de
velocidad, sin teletransporte, sin catch-up dentro de la carrera.
Nada de aceleraciones artificiales repentinas para alcanzar al jugador.
La clasificación se calcula por progreso real en el circuito, no por
distancia euclidiana al siguiente waypoint.

## Parámetros de cada rival

| Parámetro | Significado | Rango semilla |
|---|---|---|
| `skill` | Fracción del techo físico que usa (velocidad en curva y frenada) | 0,85–1,0 |
| `brakeDistance` | Antelación de frenada | ±15 % de la óptima |
| `lineTolerance` | Desviación lateral aceptada de la línea | 0,5–2,0 m |
| `overtakeBias` | Disposición a adelantar por fuera / por dentro | 0–1 |
| `reactionTime` | Retraso ante un obstáculo o auto delante | 0,15–0,45 s |
| `errorRate` | Probabilidad de error por curva cerrada | 0–4 % |
| `recovery` | Rapidez para corregir tras un error | 0–1 |
| `aggression` | Tolerancia a contacto y empuje | 0–1 |

`skill` es constante dentro de la carrera. Solo cambia entre carreras
mediante dificultad adaptativa (si se aprueba 16.3).

## Rivales de la parrilla

Cada parrilla toma 5 perfiles de un pool de 6–8 definidos en datos.
Se diseñan con arquetipos reconocibles:

| Arquetipo | Carácter | Efecto en carrera |
|---|---|---|
| El Metrónomo | Constante, casi sin errores | Rival de ritmo |
| El Kamikaze | Agresivo, adelanta por dentro, comete errores | Genera caos controlado |
| El Frenador Tardío | Rápido en recta, frena tarde | Fácil de adelantar en curva |
| El Especialista de Tierra | Mejora en superficies sueltas | Dominio de Red Canyon |
| El Defensor | Cierra la línea | Enseña a adelantar |
| El Novato | Errático | Parrillas fáciles |

## Comportamiento

1. **Seguimiento de línea:** punto adelantado proporcional a la
   velocidad → `steer`; control de velocidad contra el perfil por
   clase → `throttle/brake`.
2. **Adelantamiento:** sensores en coordenadas de pista; el
   desplazamiento lateral objetivo se mueve al lado libre, con
   `overtakeBias` decidiendo por dónde.
3. **Evasión de obstáculos y autos:** dentro de la ventana
   `[s, s + L]` según el tiempo de reacción.
4. **Rutas alternativas:** probabilidad de tomarlas según `skill` y
   tiempo relativo; tienen su propio perfil.
5. **Nitro y escudo:** usan los mismos recursos y reglas; el nitro se
   usa en rectas y tras salir de curva, con límite de uso por vuelta.
6. **Errores:** una probabilidad por curva cerrada (frenar tarde, abrir
   la trazada); la `recovery` define cuánto tardan en recuperarse.
7. **Atasco:** si la velocidad es < umbral durante N s o están fuera de
   pista un tiempo prolongado, `RespawnSystem` los repone en el último
   checkpoint.

## Dificultad adaptativa (candidata 16.3, Propuesta)

Después de cada carrera se actualiza `difficulty.skill` ∈ [0,2; 0,95]
con regla simple: podio +0,03, posiciones 5–6 −0,04, resto sin cambio.
Se interpola entre los extremos de cada parámetro de los rivales. El
jugador puede elegir un nivel fijo en Ajustes (decisión abierta si
también se mantiene el modo adaptativo silencioso).

## Personalidad (candidata 16.1)

Cada rival tiene `identity`: nombre, color, y un **gesto firma barato**
(celebrar al cruzar la meta, provocar al adelantar, imitar un derrape
del jugador). La memoria de rivalidad registra quién chocó o adelantó
al jugador y lo marca como «rival a batir» con una recompensa menor.
Presentación en Fase 5; la memoria puede adelantarse a Fase 3 si resulta
barata. Decisión: ¿nombres e identidad ya en el MVP?

## Validación

- **Headless:** 6 IA × 3 vueltas × 2 circuitos × N semillas: todas
  terminan, sin atascos ni salidas largas.
- **Equidad:** ninguna IA supera el techo físico de su clase; la
  velocidad media de cualquier IA no excede en más de 3 % a una vuelta
  de referencia ejecutada por la propia lógica con `skill = 1`.
- **Percepción (QA):** playtests donde el jugador no detecte
  «elástico»: la distancia a los rivales no debe contraerse
  sistemáticamente tras un error del jugador.
