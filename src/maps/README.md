# Mapas

Un mapa es un archivo de datos: longitud, trazado, elevación, sectores y zonas
(túneles, puentes, pueblos, arroyos, bosques). `route.js` genera la geometría a
partir del mapa activo (`registry.js`).

Editar una zona o la elevación cambia la física y el terreno. **Los decorados no
se mueven solos:** pueblos, puentes, túneles, hitos, costa lejana, el fantasma de
referencia y los binarios de `public/` están generados para Passo Sera
(ver la matriz de regeneración en `docs/strada-arquitectura.md`, §7.2).

## Elegir mapa

El juego carga un mapa por página: `?map=pacific-coast` en el navegador, o
**Pausa → Map**, que recarga con el siguiente. En Node se usa `TCR_MAP`. La
mejor vuelta y los parciales se guardan por mapa.

## Circuitos

Un mapa con `world: 'circuit'` es una vuelta cerrada que dibuja
`src/circuit/renderer.js`, con los autos, cámaras y efectos de Strada. Además de
lo anterior declara:

- `loop`: la longitud de la vuelta y los puntos de la spline.
- `road`: `half(d)` (media calzada), `rail(d, side)` (distancia a la barrera) y
  `bank(d)` (peralte).
- `circuit`: la definición que usa el decorado (anchos, pianos, zonas, ramales,
  señales y parrilla). La del M01 se genera con `npm run gen:m01`, y
  `node tools/m01/preview.js salida.svg` dibuja el trazado.
- `dry` y `traffic: false`: sin lluvia ni tráfico.

## Límites actuales

- **M01:** la Ruta B se ve, pero está cerrada; la física solo conoce la vuelta
  principal.
- Los rivales usan una franja de unos 5,7 m de la calzada, que es más ancha.
- El mundo de circuito no tiene TAA, bloom, profundidad de campo, lluvia ni
  cambio de hora, y todavía no aplica los perfiles de detalle: la calidad solo
  cambia la resolución.
- Los pueblos, puentes, túneles, hitos y costa lejana de Strada siguen fijos
  para Passo Sera: un segundo mapa punto a punto no los puede reutilizar.
- El arroyo y la nieve de `route.js` aún usan distancias fijas.
