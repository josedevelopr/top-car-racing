# Vehículos y balance

**Estado:** clases definidas, valores pendientes de la tabla de balance
tras el primer controlador (documento maestro, sección 3.2).

| Clase | Perfil | Fortaleza | Compromiso |
|---|---|---|---|
| Compact | Equilibrado | Fácil de controlar | Sin atributo sobresaliente |
| Muscle | Potente | Aceleración y velocidad | Manejo más exigente |
| Rally | Adaptable | Rendimiento en tierra | Menor velocidad punta |
| Sport | Preciso | Manejo y velocidad | Menor tolerancia a errores |

Atributos configurables por vehículo: `maxSpeed`, `acceleration`,
`braking`, `handling`, `grip`, `driftControl`, `nitroCapacity`.

## Flota y asignación de clases (D-02 revisada, 2026-12-20)

La [biblia](01-biblia-de-diseno-de-vehiculos.md) define 6 chasis; el
maestro original prometía 4. **Decisión del director: el MVP incluye
los 6, todos seleccionables desde el inicio.** Las clases del maestro
(Compact, Muscle, Rally, Sport) son perfiles de atributos, no estilos
visuales; todos los autos comparten el ADN visual rally. Sport agrupa
tres autos.

| # | Auto | Dorsal | Clase | MVP | Rol en pista |
|---|---|---|---|---|---|
| 1 | Hot Hatch | #7 | Compact | Sí (inicial) | Fácil de controlar, ágil en curva cerrada |
| 2 | Coupé Ligero | #3 | Sport | Sí | Mejor `handling`; castiga los errores |
| 3 | GT Europeo | #5 | Sport (variante) | Sí | Punta alta y derrapes largos |
| 4 | Sedán Turbo AWD | #9 | Rally | Sí | Estable en tierra y cambios de rasante |
| 5 | Muscle Car de rally | #12 | Muscle | Sí | Potencia en recta; frenar con antelación |
| 6 | Superauto en cuña | #2 | Sport (élite) | Sí | Máximo rendimiento, exigente |

Referencias reales de la biblia (modelos, marcas, patrocinadores) son
solo inspiración interna: el juego usa nombres, logos y patrocinadores
ficticios.

## Tabla de balance

Este documento es el único dueño de estos números; el código los lee
desde `src/data/vehicles/`. Los **tiers 1–5 son hipótesis de diseño**
para arrancar TASK-004; los valores físicos concretos se derivan de
ellos con `deriveParams` (ver [arquitectura](arquitectura-tecnica.md)
§8) y se confirman en TASK-005 y la pasada de balance (TASK-046).

| Auto (clase) | maxSpeed | acceleration | braking | handling | grip | driftControl | nitroCapacity | Suma |
|---|---|---|---|---|---|---|---|---|
| Hot Hatch (Compact) | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 25 |
| Coupé Ligero (Sport) | 4 | 4 | 4 | 5 | 4 | 2 | 3 | 26 |
| Sedán AWD (Rally) | 2 | 3 | 4 | 3 | 5 | 4 | 3 | 24 |
| Muscle (Muscle) | 5 | 5 | 2 | 2 | 3 | 2 | 4 | 23 |
| GT Europeo (Sport) | 4 | 4 | 3 | 4 | 3 | 5 | 3 | 26 |
| Cuña (Sport élite) | 5 | 5 | 3 | 4 | 3 | 2 | 5 | 27 |

Reglas de balance:

- **Ningún auto domina:** la suma se mantiene en 23–27; el auto
  inicial no es el mejor en ningún atributo (resuelve el choque entre
  «excelente aceleración» de la biblia y «sin atributo sobresaliente»
  del maestro).
- **Compensaciones fuera de la tabla:** `Muscle` tiene más masa
  (ventaja en empujes y resistencia a impactos); `Rally` reduce a la
  mitad la penalización de tierra y se recupera mejor fuera de pista;
  `Sport` tiene menos tolerancia al error (ventana de derrape
  estrecha).
- **Riesgo conocido:** en Pacific Coast (solo asfalto) `Rally` puede
  quedar estrictamente peor. Vigilar en la pasada de balance; las
  compensaciones anteriores deben mantenerlo competitivo, no ganador.
- **Mejoras:** +5–8 % por nivel en el atributo asociado, con tope; no
  deben alterar el orden de clases con el mismo nivel de mejora.
- **Fuerza de empuje y masa** por clase: parámetro `mass` (Muscle 1,15;
  Compact/Rally 1,0; Sport 0,92), usado por la colisión auto–auto.

Esquema de dato por auto (extracto; el constructor procedural lo
consume, ver arquitectura §10.1):

```js
{ id:'hot-hatch', class:'compact', number:7,
  dims:{ length:3.995, wheelbase:2.560, width:1.875, height:1.465,
         tireRadius:0.33, tireWidth:0.245, halfTrack:0.80, clearance:0.14 },
  tiers:{ maxSpeed:3, acceleration:4, braking:3, handling:4, grip:4, driftControl:4, nitroCapacity:3 },
  mass:1.0, surfaceAffinity:{ dirt:1.0 },
  dna:{ lightPods:{count:4, mount:'hood'}, mudflaps:true, rollCage:true,
        windshieldBanner:true, doorNumber:7 },
  palette:{ base:'#f4f4f0', stripe:'#00916e', accent:'#d7263d' },   // D-04 aprobada
  livery:{ team:'<ficticio>', sponsors:['<ficticio>'] } }
```

## Vehículo 01 — «El Hot Hatch» (borrador, 2026-12-19)

Compacto de rally AWD, retro-moderno Grupo B / Grupo A, dorsal #7.
Plano de referencia: `assets-source/vehiculos/01-hot-hatch-plano-borrador.png`.
Método y alcance: documento maestro, sección 17. Clase Compact según la biblia de diseño
(`docs/01-biblia-de-diseno-de-vehiculos.md`), confirmada (D-09).

### Puntos duros del plano

| Medida | Valor |
|---|---|
| Largo total | 3,995 m |
| Distancia entre ejes | 2,560 m |
| Ancho total | 1,875 m |
| Alto total | 1,465 m |

### Valores iniciales propuestos (a validar en revisión visual)

El plano no trae estas medidas; se proponen para poder construir la
v0 y se corrigen contra capturas, no contra el dibujo:

| Medida | Valor inicial |
|---|---|
| Radio de neumático | 0,33 m |
| Ancho de neumático | 0,245 m |
| Semivía (centro de rueda a eje longitudinal) | 0,80 m |
| Altura libre al suelo | 0,14 m |
| Voladizo delantero / trasero | 0,72 m / 0,715 m |
| Ejes respecto al centro (delantero / trasero) | +1,28 m / −1,28 m |

Convención: metros, +Y arriba, +Z hacia el morro, origen en el centro
del auto a ras de suelo.

### Identidad visual a conservar

Pasos de rueda ensanchados tipo caja, alerón trasero de doble plano,
batería de 4 faros auxiliares, toma de aire en el techo, faldones de
goma y rines multipalo blancos. Paleta vigente por decisión del
director (2026-12-19): la de la biblia — base blanco puro, franjas
verde esmeralda y rojo vivo, faldones rojos — y dorsal #7. La paleta
arena/verde del plano queda descartada como color y el plano se
conserva solo como referencia de silueta y equipamiento. Emblemas, patrocinadores y referencias
de franquicias ajenas del borrador se sustituyen por equipo y
patrocinadores ficticios propios.
