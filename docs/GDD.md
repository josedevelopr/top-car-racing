# GDD — nascar-top

**Estado:** borrador inicial, derivado del documento maestro MVP 0.1.
**Alcance, arquitectura y proceso:** ver
[00-documento-maestro.md](00-documento-maestro.md). Este documento es
dueño del diseño del juego; no duplica la arquitectura ni el roadmap.

## 1. Visión y pilares

Carreras arcade accesibles, precisas y divertidas: carreras cortas,
rivales IA, circuitos memorables, rutas alternativas y progresión de
vehículos. No es un simulador realista.

| Pilar | Referencia | Aplicación |
|---|---|---|
| Progresión | Top Gear 2 | Campeonatos, recompensas y mejoras |
| Velocidad | Top Gear 2 | Aceleración, velocidad punta y nitro |
| Caos controlado | NASCAR Rumble | Obstáculos, potenciadores, imprevistos |
| Dominio del circuito | Ambas | Curvas, atajos y rutas alternativas |
| Identidad | Diseño propio | Vehículos, escenarios y rivales con personalidad |

**Principio rector:** validar primero la sensación de conducción.

## 2. Loop de juego

Menú → elegir vehículo → carrera de 3 vueltas contra 5 rivales IA
(3 a 5 minutos) → resultados y recompensa → comprar mejoras → volver a
correr. Modos del MVP: carrera individual y campeonato corto.
Progreso guardado localmente.

## 3. Conducción

Controlador arcade propio: aceleración, frenado, giro dependiente de
la velocidad, adherencia por superficie, derrape controlable, nitro y
colisiones simplificadas y predecibles. Controles fáciles de aprender
con margen para mejorar.

_Pendiente de definir en playtest: valores concretos de la tabla de
balance (ver [vehiculos-y-balance.md](vehiculos-y-balance.md))._

## 4. Potenciadores

MVP: **nitro** (impulso temporal) y **escudo** (protección temporal).
Posteriores: turbo instantáneo, trampas temporales y otros de
interacción.

## 5. Vehículos

Seis autos diferenciados por rol y atributos, no por controles
distintos: Hot Hatch (equilibrado), Coupé Ligero (manejo), GT Europeo
(drift y velocidad), Sedán Turbo AWD (todoterreno), Muscle Car de
Rally (fuerza bruta) y Superauto en Cuña (extremo). Diseño visual en
la biblia de vehículos; detalle y atributos en
[vehiculos-y-balance.md](vehiculos-y-balance.md).

## 6. Circuitos

Dos circuitos del MVP: **Pacific Coast** (introductorio, costa
tropical, ruta costera alternativa) y **Red Canyon** (dificultad media,
desierto, asfalto y tierra, túnel minero). Detalle en
[circuitos.md](circuitos.md).

## 7. Rivales e IA

Cinco rivales por carrera, basados en waypoints / línea de carrera del
spline. Compiten sin trampas evidentes: nada de aceleraciones
artificiales para alcanzar al jugador. Detalle en
[ia-rivales.md](ia-rivales.md).

## 8. Progresión

Recompensas por carrera, mejoras comprables y campeonato corto. El
jugador debe percibir progreso entre carreras. Detalle en
[progresion.md](progresion.md).

## 9. Interfaz y HUD

Menús, selección de vehículo, HUD de carrera (posición, vueltas,
cronómetro, nitro) y pantalla de resultados. Detalle en
[arte-audio-ui.md](arte-audio-ui.md).

## 10. Arte y audio

_Pendiente de decisión: estilo artístico (low-poly, estilizado,
semi-realista) y dirección de audio. Ver
[arte-audio-ui.md](arte-audio-ui.md) y las decisiones pendientes del
documento maestro._

## 11. Fuera de alcance del MVP

Simulación física realista, multijugador online, daños mecánicos
complejos, mundo abierto, clima dinámico avanzado, personalización
visual profunda, destrucción física de escenarios y economía compleja
o monetización.

## 12. Features a considerar

Las 10 ideas de investigación externa están registradas en la sección
16 del [documento maestro](00-documento-maestro.md). Una feature pasa a
este GDD solo cuando el director la aprueba; mientras tanto no es
alcance.
