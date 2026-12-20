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
| Horquilla | 12–15 m (ficha técnica; M01: 13 m) | ~13–15 m/s | Máximo 1 por circuito |

Reglas generales:

- Una **recta larga** (≥ 350 m) por circuito para dar sentido al
  nitro y a los adelantamientos.
- Visibilidad de salida de curva: la señalización anuncia la curva
  con ≥ 150 m de antelación.
- Ancho: Pacific 15–20 m (ver M01; 10,5 m en la Ruta B), Canyon 12 m.
  Tramos técnicos de 10–12 m según la ficha técnica.
- Pendientes ≤ 11 % (ficha técnica: 12–15 % como tope absoluto) y
  peraltes del 8–10 % para que la física 2D con altura tomada de la
  pista siga siendo fiable.
- Tiempo por vuelta objetivo: Pacific ~70 s, Canyon ~90 s con el auto
  de referencia.

## Pacific Coast — introductorio

**Definición vigente: Mapa 01, Blueprint B** («Enlace de Bahía con
Atajo Técnico»), en
[docs/mapas/M01](mapas/M01/M01_track_spec_pacific_coast_blueprint_b.md);
plan de desarrollo en
[plan-desarrollo-m01.md](mapas/M01/plan-desarrollo-m01.md). Medidas
registradas (aprobadas el 2026-12-20): vuelta de ~2 520 m por la Ruta A;
ancho 20 m en la salida (16 m al entrar en la Curva de Playa), 15 m en la
Ruta A, 10,5 m en la Ruta B y 11,5 m en la horquilla; bermas de 2–2,5 m;
Curva de Playa R ≈ 34 m, horquilla R = 13 m, curva final peraltada R ≈ 48 m;
bajada del 10 %, subida del 11 %, peralte 8–10 %; gálibo de la pérgola
≥ 6 m; parrilla 3 × 4 (MVP: 6 plazas). Facetas de esta sección que se
mantienen: dificultad fácil, soleado, 3 vueltas.

- **Trazado:** cuatro sectores: S1 salida y Curva de Playa, S2
  bifurcación Ruta A / Ruta B, S3 bajada, horquilla y subida, S4 curva
  final peraltada hacia la meta.
- **Ruta alternativa (Ruta B):** atajo costero estrecho (10,5 m) pegado
  al acantilado, bajo una pérgola; más corta pero castiga el error.
  La ventaja objetivo es de ~1–2 s con ejecución limpia, sin
  potenciadores en su interior.
- **Obstáculos:** balizas flexibles en la punta de la bifurcación y
  rocas decorativas fuera de la calzada.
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
