# Mapas

Un mapa es un archivo de datos: longitud, trazado, elevación, sectores y zonas
(túneles, puentes, pueblos, arroyos, bosques). `route.js` genera la geometría a
partir del mapa activo (`registry.js`).

Editar una zona o la elevación cambia la física y el terreno. **Los decorados no
se mueven solos:** pueblos, puentes, túneles, hitos, costa lejana, el fantasma de
referencia y los binarios de `public/` están generados para Passo Sera
(ver la matriz de regeneración en `docs/strada-arquitectura.md`, §7.2).

Límites actuales, necesarios para un segundo mapa:

- Los módulos de decorado tienen posiciones propias de Passo Sera y hay que
  activarlos por mapa.
- El M01 (`pacific-coast.js`) es un circuito cerrado que ya corre en la
  simulación (`TCR_MAP=pacific-coast`, ver `tests/loop.test.js`), pero **no se
  puede jugar**: no tiene mundo dibujado. Le faltan además el ancho variable (usa
  los 8,5 m de calzada de Strada), la Ruta B y su peralte propio.
- El arroyo y la nieve de `route.js` aún usan distancias fijas.
