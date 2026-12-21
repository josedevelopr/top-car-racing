# Brief técnico — diseño exacto Hot Hatch #7 (para el diseñador)

Objetivo: entregar las referencias que faltan para modelar el Hot
Hatch **exacto** en Blender/carKit y exportarlo a GLB para el juego.
El plano ilustrado actual y la spec de producción
(`spec-de-desarrollo.md`) son la base; este brief pide lo que la spec
no cierra. Completar las plantillas de `plantillas-diseno/` (01–07)
y devolverlas en PNG o PDF a la misma escala, sin recortar las cotas.

## Datos ya cerrados (no cambiar)

| Parámetro | Valor |
|---|---:|
| Largo | 3995 mm |
| Ancho con box flares (sin espejos) | 1875 mm |
| Alto al techo (sin toma) | 1465 mm |
| Batalla | 2560 mm |
| Voladizos del./tras. | 720 / 715 mm |
| Vía (centro a centro) | 1594 mm |
| Despeje | 140 mm |
| Rueda | 660 × 245 mm |
| Dorsal | #7 |
| Librea principal | Sunagakure: arena #D8C39E, oliva #2F5241, negro mate #1E1E1E, rojo #C8232C, rines blancos #F4F4F4 |
| Librea alternativa | Tricolor: blanco #F4F4F0, esmeralda #00916E, rojo #D7263D |
| Textos | SUNAGAKURE RACING (banner), KAZEKAGE (lateral trasero) |
| Emblema | Reloj de arena en capó y portón |

## Entregables obligatorios

1. **01 Vista lateral ortográfica** — silueta exacta sobre la
   plantilla, con alturas desde el suelo de: morro, capó, base y cima
   de parabrisas, techo, portón, alerón (ambos planos), línea de
   cintura y hombro en cada eje. Posición z de pod, toma de techo y
   pasos de rueda.
2. **02 Vista frontal ortográfica** — ancho con espejos, faros, pod de
   4 faros, parrilla, splitter, flares, altura de cada elemento.
3. **03 Vista trasera ortográfica** — alerón doble con ancho/alto de
   cada plano y soportes, faros, difusor, escapes, dorsal y emblema.
4. **04 Vista superior ortográfica** — planta, capó, techo con dorsal,
   toma de techo, alerón, conicidad (ancho por estación).
5. **05 Tabla de estaciones** — semiancho, altura de hombro, cintura
   y techo y radio de borde en las 15 estaciones indicadas.
6. **06 Librea y decals** — zonas 60-30-10 pintadas en lateral,
   frontal, trasera, techo y capó; posición y tamaño de dorsal #7,
   KAZEKAGE, banner, emblema y patrocinadores ficticios (sin marcas
   reales ni texto ilegible).
7. **07 Kit rally con cotas** — cada pieza dibujada con medidas en mm.
8. **Arte de decals** — emblema, dorsal, banner y textos en PNG con
   transparencia (mín. 1024 px de ancho) o vector.

## Reglas de dibujo

- Ortográfico real: sin perspectiva, ruedas rectas, suelo como línea
  de referencia, misma escala en las 4 vistas.
- Toda cota en mm; si un valor es estimación, marcarlo con ~.
- Silueta reconocible en gris sin color; sin marcas, emblemas ni
  franquicias reales.
- Interior solo como silueta tras cristal tintado: jaula, buckets y
  arneses; sin tablero detallado.
- Entregar también las vistas 3/4 frontal y trasera del mismo diseño
  como apoyo (no sustituyen las ortográficas).

## Criterio de aceptación

- Las 4 vistas calzan entre sí y con las medidas cerradas.
- La tabla de estaciones permite reconstruir la carrocería sin
  adivinar secciones.
- El kit tiene cotas completas y la librea cubre las 5 superficies.
- Con eso se modela en Blender/carKit, se exporta GLB con pivotes de
  la spec y se valida contra estas vistas antes de entrar al juego.
