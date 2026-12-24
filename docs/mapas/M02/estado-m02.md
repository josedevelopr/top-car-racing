# M02 Red Canyon — estado de la implementación

Fecha: 2026-12-22. Rama: `feat/m02-red-canyon`.

## Verlo

```bash
npm run dev
```

Abre `http://127.0.0.1:5173/?map=red-canyon`, o usa **Pausa → Map**.
El nitro se dispara con **Shift** (mando: LB en automático o R3; táctil:
botón N₂O). Se sale con una carga y las bombonas reponen hasta dos; el
nitro empuja también sin acelerador y se nota en el FOV, en la barra del
HUD y en el escape: llama con atlas de sprites de fuego de Kenney (CC0,
`public/assets/nitro/flame-atlas.webp`) en planos cruzados, núcleo casi
blanco con raíz azulada, amarillo y punta naranja, más un brillo contenido
en la boca del escape (referencia de Jose: Rumble Racing), también en los
rivales. La cámara se aleja apenas, abre el FOV y vibra leve. Entra de
golpe y se apaga seco.

## Qué hay

- **Circuito:** vuelta cerrada de 2 980 m, 3 vueltas, trazada desde el plano
  (`npm run gen:m02`; `node tools/m02/preview.js salida.svg` la dibuja).
  Parrilla 3×4; la carrera usa 6 autos.
- **Rutas:** A por el cañón (tierra, con rocas y potenciadores) y B de 873 m
  con túnel minero de 169 m que empieza a unos 125 m de la separación. Las dos
  se conducen y la IA usa ambas.
- **Superficies:** asfalto 1,00 · túnel 0,95 · tierra 0,78. Fuera de la calzada
  rigen las reglas de arcén del juego; los pianos no tienen agarre propio.
- **Potenciadores:** 2 nitros y 1 escudo en la Ruta A, 1 nitro a la salida
  del túnel en la Ruta B y 1 nitro tras el puente. Cada uno se recoge solo
  yendo por su ruta. En Pacific Coast los rombos pintados también recogen
  (3 nitros y 1 escudo).
- **Decorado** (`src/circuit/canyon/`): cañón estratificado, complejo minero y
  silos, boxes, gradas y público, bifurcación, galería, puente reticulado,
  matorral, polvo al rodar por tierra.

## Referencias: adaptaciones

| Punto | Qué se hizo | Motivo |
|---|---|---|
| Lado del túnel | A la derecha, carteles invertidos | El plano lo pone a la derecha; la imagen del sector 2, a la izquierda |
| Boca del túnel | A unos 125 m de la separación, a la vista | Adelantada respecto al plano, como piden la imagen y la sección 8 |
| Potenciadores | 4 nitros y 1 escudo | Sección 7 (la sección 3 solo cita 2 puntos); el cuarto nitro va en la Ruta B para que el atajo también reponga |
| Checkpoints | En orden de vuelta | CP5 y CP6 vienen invertidos en la especificación |

## Pendiente y límites

- **Mini-turbo por derrape** (S3): no existe en el juego.
- **12 autos en pista:** solo se prueba que la parrilla los admite.
- **Cactus y yucas** (opcionales): no hay.
- **Sala privada de dos jugadores:** el rival se dibuja en la Ruta A aunque vaya
  por la B.
- **Rendimiento:** la especificación pide 120–150 llamadas de dibujo. La pasada
  principal hace 53–177, más unas 30 de sombra y una cara de reflejo por cuadro.
  Son entre 0,5 y 2 millones de triángulos. No se ha probado en un equipo
  modesto.

## Pruebas

- `tests/red-canyon.test.js`: 3 vueltas, túnel, 5 rivales, rocas, escudo,
  nitro (carga inicial, empuje sin gas, pickup del atajo), continuidad de
  cámara en la bifurcación y parrilla.
- `tests/pacific-pickups.test.js`: los rombos de Pacific Coast recogen.
- `tests/red-canyon-clearance.test.js`: ningún decorado dentro de la pista ni
  del túnel.
- `tests/shader-samplers.test.js`: límite de 16 texturas por sombreador.
