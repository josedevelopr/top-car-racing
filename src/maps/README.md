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
- La ruta es punto a punto. Un circuito cerrado (M01) requiere rutas en bucle.
- El arroyo y la nieve de `route.js` aún usan distancias fijas.
