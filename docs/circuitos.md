# Circuitos

**Estado:** definición funcional ampliada (v0.2) sobre las secciones 3.3
y 3.4 del documento maestro. Las longitudes son objetivos de diseño, no
medidas definitivas. Dueño del diseño de pistas; el formato de datos y
el bake viven en [arquitectura-tecnica.md](arquitectura-tecnica.md) §6.

## Vocabulario de diseño (derivado de la escala del GDD §4.3)

Velocidad punta de referencia ~55 m/s; adherencia lateral ~1,4 g.

| Tipo de curva | Radio | Velocidad de paso | Uso |
|---|---|---|---|
| Abierta | ≥ 120 m | 40–55 m/s (sin frenar o soltar gas) | Fluye, premia el nitro |
| Media | 70–120 m | 30–40 m/s | Frenada ligera |
| Cerrada | 50–70 m | 25–30 m/s | Frenada fuerte, derrape |
| Horquilla | 30–50 m | 18–24 m/s | Máximo 1 por circuito |

Reglas generales:

- Una **recta larga** (≥ 350 m) por circuito para dar sentido al
  nitro y a los adelantamientos.
- Visibilidad de salida de curva: la señalización anuncia la curva
  con ≥ 150 m de antelación.
- Ancho: Pacific 14 m (3 autos en paralelo), Canyon 12 m.
  Estrechamientos puntuales mínimo de 9 m.
- Pendientes ≤ 8 % y peraltes ≤ 10° para que la física 2D con altura
  tomada de la pista siga siendo fiable.
- Tiempo por vuelta objetivo: Pacific ~70 s, Canyon ~90 s con el auto
  de referencia.

## Pacific Coast — introductorio

Costa tropical, asfalto, soleado. ~2,5 km, dificultad fácil, ancho
14 m.

- **Trazado:** circuito cerrado con curvas abiertas y 3–4 curvas
  cerradas; una recta de meta larga paralela al mar.
- **Ruta alternativa:** camino costero secundario de ~150 m en tierra
  compacta; entra por una curva media y sale a la recta trasera.
  Ahorra ~1,5 s al auto que lo toma limpio; fuera de la línea es más
  lento.
- **Obstáculos:** conos y barriles agrupados en 2–3 puntos con espacio
  para esquivar.
- **Enseña:** aceleración y frenado, giro, uso del nitro, recuperación
  tras salirse (arcén amplio y perdonador), checkpoints y vueltas.
- **Pickups:** 2 cápsulas de nitro por vuelta (una en la ruta
  alternativa), 1 escudo.
- **Ambiente:** palmeras, mar a un costado, cielo claro; mucha
  referencia visual para señalizar curvas (rompeolas, casetas, muros
  pintados).

## Red Canyon — dificultad media

Desierto, cañones y estructuras industriales; asfalto y tierra. ~3 km,
ancho 12 m, polvo ambiental ligero.

- **Trazado:** curvas cerradas encadenadas, desniveles (cresta ciega
  suave) y cambios de asfalto a tierra y de vuelta; una horquilla.
- **Rutas alternativas:**
  - **Túnel minero** (rama con techo, ~200 m, estrecho y exigente,
    ventaja ~2 s si se ejecuta limpio).
  - **Desvío secundario** de tierra que corta una curva cerrada.
- **Obstáculos:** rocas en el borde y, opcionalmente, un evento de
  caída de rocas telegrafiado en una zona fija (aviso ~1,5 s).
- **Enseña:** control del derrape, ajuste de velocidad antes de curvas,
  elección de rutas, adaptación a superficies.
- **Cámara:** el túnel exige reducir distancia de cámara (arquitectura
  §10.3).
- **Pickups:** 3 cápsulas de nitro por vuelta, 1 escudo.

## Señalización del trazado (candidata 16.2)

Cada curva cerrada y cada empalme de ruta alternativa tiene señal
integrada al entorno, sin carteles intrusivos: peralte hacia el giro,
marcas de frenado en el asfalto, bordillos pintados, vegetación o roca
que «apunta» la curva, luz y color en el ramal alternativo. Es criterio
de aceptación visual de cada mapa (TASK-043) y se define en datos
(`signage`) para generarla automáticamente. Requiere aprobar la
dirección artística (D-03, aprobada: semi realista).

## Datos que cada circuito debe proporcionar

Puntos de control del spline, ancho de pista, geometría de superficie,
límites y zonas fuera de pista, checkpoints ordenados, posiciones de
salida, waypoints de IA, superficie por segmento, rutas alternativas,
elementos ambientales y obstáculos. La geometría visual va separada de
los datos de navegación, colisiones y clasificación.

Esquema de `TrackDef` (extracto, ver arquitectura §6):

```js
{ id:'pacific-coast', name:'Pacific Coast', targetLength:2500,
  closed:true, width:14,
  controlPoints:[ {x,y,z,width?,banking?}, ... ],       // CatmullRom
  surfaces:[ {from:0, to:2500, side:'center', id:'asphalt'}, ... ],
  gates:[ {s:0, required:true}, {s:410, required:true}, ... ],
  branches:[ {id:'coast-road', enterS:1180, exitS:1330, controlPoints:[...], surfaceId:'dirt'} ],
  startGrid:{ s:-18, rows:3, spacing:9 },
  pickups:[ {type:'nitro', s:820, d:0}, ... ],
  obstacles:[ {type:'cone', s:640, d:-3.5}, ... ],
  signage:[ {kind:'brake-marks', s:560, side:'both'}, ... ],
  environment:{ sky:'tropical', fog:{near:200, far:700}, ambient:'surf' } }
```

## Criterios de aceptación de un circuito

- [ ] Longitud dentro de ±10 % del objetivo (prueba automática).
- [ ] Puertas ordenadas y cobertura completa; ninguna vuelta válida sin
      cruzarlas.
- [ ] 6 IA completan 3 vueltas en Node sin atascos ni salidas largas.
- [ ] Ventaja de rutas alternativas entre 1 y 2 s con ejecución limpia.
- [ ] Todas las curvas cerradas señalizadas ≥ 150 m antes.
- [ ] Sin zonas donde el auto quede atrapado (prueba de reubicación).
- [ ] ≤ 250 draw calls y ≤ 400 k triángulos en la vista más pesada.
