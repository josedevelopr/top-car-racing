# IA de rivales

**Estado:** definición inicial del documento maestro, sección 4.4.

Cinco rivales por carrera, basados en waypoints o en la línea de
carrera derivada del spline del circuito. Cada rival tiene: velocidad
objetivo, distancia de frenado, tolerancia a la desviación, preferencia
de adelantamiento, tiempo de reacción, probabilidad limitada de error
y capacidad de recuperación.

**Regla de justicia:** nada de comportamientos injustos, como
aceleraciones artificiales repentinas para alcanzar al jugador. La
clasificación se calcula por progreso real en el circuito, no por
distancia euclidiana al siguiente waypoint.
