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
- `line` y `grid`: dónde está la meta y cómo forma la parrilla.
- `scenery`: el decorado (ver abajo).
- `dry` y `traffic: false`: sin lluvia ni tráfico.

## Decorado de un circuito

El M01 lo declara en `pacific-coast/scenery.js`, con coordenadas de mundo
(x este, z sur) o distancias de vuelta. El mundo se construye con la
vegetación, el cielo, la roca y los materiales de Strada.

| Claves | Qué coloca |
|---|---|
| `coast`, `beaches`, `lagoons`, `stacks`, `headlands` | Costa, playas, cala interior, farallones y cabos lejanos |
| `hills`, `terraces`, `clearings`, `aprons` | Relieve, claros de la selva y franjas llanas junto a la pista |
| `cliffs`, `walls`, `spines`, `arch` | Acantilados, paredes junto a la pista, espinas de roca y arco natural |
| `pit`, `stands`, `crowds`, `viewpoints`, `marshals` | Boxes, gradas, público, miradores y comisarios |
| `roads`, `paths`, `parked` | Caminos de servicio, explanada y coches aparcados |
| `barriers`, `fences`, `curbs`, `sandVerges`, `gores`, `arrows`, `chevrons` | Cierres, mallas, pianos, arenas y pintura |
| `boards`, `turns`, `banners`, `beachBanner`, `overheadA` | Carteles, flechas de curva y vallas (patrocinadores ficticios) |

Nada del decorado puede quedar dentro de las barreras ni sobre el asfalto del
ramal. `tests/clearance.test.js` monta el mundo del M01 y revisa cada vértice
hasta 4,5 m de altura: `npm test` falla e indica qué pieza invade y dónde. Un
circuito nuevo necesita la misma revisión con su `TCR_MAP`.

## M02 Red Canyon

`theme: 'canyon'` cambia el decorado por el de `src/circuit/canyon/`, y `fork`
declara una segunda ruta que se conduce (la Ruta B del túnel). Su trazado se
genera con `npm run gen:m02` y su decorado está en `red-canyon/scenery.js`.
`rocks` y `pickups` añaden obstáculos y potenciadores. Estado y límites:
`docs/mapas/M02/estado-m02.md`.

## Límites actuales

- **M01:** la Ruta B se ve, pero está cerrada; la física solo conoce la vuelta
  principal. El mar no se ve detrás de los boxes en la salida: en este trazado
  ese lado queda tierra adentro.
- Los rivales usan una franja de unos 5,7 m de la calzada, que es más ancha.
- El mundo de circuito comparte la cadena Optics de Strada (TAA, bloom,
  desenfoque de movimiento y PhotoLens, ver `src/circuit/renderer.js`), pero
  no tiene lluvia ni cambio de hora, y los perfiles de detalle todavía no
  reducen la densidad del decorado: la calidad cambia resolución, sombra y
  sonda de reflejos. La lista de pulido del M01 vive en
  `docs/mapas/M01/pulido-realista.md`.
- Los pueblos, puentes, túneles, hitos y costa lejana de Strada siguen fijos
  para Passo Sera: un segundo mapa punto a punto no los puede reutilizar.
- El arroyo y la nieve de `route.js` aún usan distancias fijas.
