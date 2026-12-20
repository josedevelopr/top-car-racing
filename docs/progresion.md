# Progresión y economía

**Estado:** modelo semilla (v0.2) **propuesto**. El modelo definitivo es
una decisión abierta del director (D-06, sección 13 del documento
maestro). Los números son punto de partida para balancear en
playtest; viven en `src/data/economy.js`.

Definido por el maestro: recompensas tras cada carrera, mejoras básicas
comprables, campeonato corto y guardado local. El jugador debe percibir
progreso entre carreras.

## Moneda y recompensas

Una sola moneda: **créditos**.

| Origen | Créditos (base) |
|---|---|
| 1.º / 2.º / 3.º / 4.º / 5.º / 6.º | 1000 / 650 / 450 / 300 / 200 / 120 |
| Vuelta rápida de la carrera | +150 |
| Carrera limpia (sin tocar barreras) | +100 |
| Adelantamientos (por cada uno, máx. 5) | +20 |
| Rival a batir superado (16.1) | +80 |

Multiplicador por circuito: Pacific ×1,0 y Red Canyon ×1,3. Terminar
siempre da algo: no hay carreras con cero recompensa.

## Mejoras

Cuatro categorías por auto, 3 niveles cada una.

| Categoría | Efecto por nivel | Atributos |
|---|---|---|
| Motor | +6 % | `acceleration`, `maxSpeed` |
| Neumáticos | +6 % | `grip`, `handling` |
| Frenos | +8 % | `braking` |
| Nitro | +10 % | `nitroCapacity` |

Precio por nivel: 800 / 1600 / 3200 (5600 por categoría). Un auto
totalmente mejorado cuesta **22 400** créditos (4 × 5600). Con ~600
créditos de media por carrera son ~37 carreras para completarlo: unas
2,5–3 horas de juego, adecuado para un MVP.

Reglas:

- Las mejoras son por auto; cambiar de auto obliga a decidir.
- El efecto está acotado para no alterar el orden de clases con el mismo
  nivel de mejora (ver [vehiculos-y-balance.md](vehiculos-y-balance.md)).
- **Representación visual:** decisión abierta (16.5): ¿las mejoras del
  MVP llevan un cambio visible mínimo (alerón, rines) para no rehacer
  el sistema en la v0.2? El constructor de vehículos deja ranuras de
  pieza como gancho.
- Una mejora de escape/motor cambia el sonido del auto (16.6, candidata).

## Campeonato corto

4 rondas sobre los 2 circuitos (orden propuesto: Pacific Coast, Red
Canyon, Pacific Coast, Red Canyon; las rondas 3 y 4 pueden invertir el
sentido solo si el coste de señalización y de IA lo permite).

- Puntos por posición: 10-7-5-3-2-1.
- Se puede **abandonar y retomar** sin perder progreso (16.6).
- Premio de campeonato: bonus de créditos y un hito de largo plazo.

## Metas en tres horizontes (candidata 16.7)

La pantalla de Resultados y el Garaje muestran siempre una meta de
cada horizonte:

| Horizonte | Ejemplo |
|---|---|
| Sesión (esta carrera) | Podio en Red Canyon |
| Varias sesiones | Ahorrar para la mejora de nitro |
| Largo plazo | Completar el campeonato sin salirte de pista |

Decisión abierta: recompensa de largo plazo del MVP con solo 2
circuitos y 6 autos libres desde el inicio (candidatas: librea especial,
paleta exclusiva de la biblia o un reto de campeonato con carrera
limpia; ya no hay autos que desbloquear).

## Desbloqueos (candidata 16.8)

Decidido (D-02 revisada): los 6 autos están disponibles desde el
inicio. El guardado mantiene `unlockedCars` como gancho (con los 6 por
defecto) por si una versión posterior introduce desbloqueos sin rehacer
el sistema. Con la flota completa libre, el valor económico del juego
recae en las mejoras, no en comprar autos.

## Datos de guardado

Esquema de `Profile` en [arquitectura-tecnica.md](arquitectura-tecnica.md)
§11. Recuperar el progreso tras recargar es criterio de aceptación del
MVP.
