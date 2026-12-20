# Brief para diseñador (Gemini Pro) — Flota de 6 autos de Top Car Racing

Contexto: juego de carreras arcade 3D en navegador (Three.js), cámara
de persecución, estilo Retro-Modern Rally según
`docs/01-biblia-de-diseno-de-vehiculos.md`. Los autos se modelarán de
forma procedural desde tablas de dimensiones, así que el diseño debe
entregarse como planos medibles, no solo como ilustraciones.

## Decisiones ya cerradas (no reabrir)

- Flota de 6 autos: Hot Hatch #7, Coupé Ligero #3, GT Europeo #5,
  Sedán Turbo AWD #9, Muscle Car de Rally #12 y Superauto en Cuña #2.
- Paleta del Hot Hatch según la biblia: base blanco puro, franjas
  verde esmeralda y rojo vivo, rines multipalo blancos, faldones rojos.
  El plano arena/verde anterior es solo referencia de silueta.
- ADN común: batería de 4 faros auxiliares, faldones de contraste,
  interior de competición insinuado, parasol con equipo, dorsal blanco
  en puertas y patrocinadores técnicos pequeños.
- Regla de color 60% base / 30% franjas / 10% acentos, pinturas
  sólidas de alto contraste, sin degradados ni metálicos complejos
  (salvo el dorado del Superauto, a resolver como color sólido).

## Observaciones sobre el plano actual del Hot Hatch

- Las vistas no comparten escala ni alineación: frontal, lateral,
  superior y 3/4 deben ser ortográficas, alineadas y a la misma
  escala, con la vista 3/4 solo como ilustración de apoyo.
- Faltan medidas: diámetro y ancho de neumático, ancho de vía
  delantero/trasero, altura libre al suelo, voladizos delantero y
  trasero por separado, altura del alerón sobre el techo y posición
  de la base del parabrisas.
- Hay marcas reales y referencias a franquicias ajenas: fuera todo
  emblema, patrocinador real y nombre de franquicia. Equipo y
  patrocinadores ficticios, con tipografía retro legible y sin texto
  inventado o ilegible en las calcomanías pequeñas.
- Los modelos de referencia son inspiración de silueta, no copia:
  nada de insignias, parrillas ni firmas de faros reconocibles de una
  marca concreta.
- La toma de aire del techo, el alerón de doble plano y los faldones
  deben verse consistentes en las cuatro vistas, no aparecer en unas
  y desaparecer en otras.

## Qué entregar por cada auto

- Hoja de diseño con vistas ortográficas alineadas: lateral, frontal,
  trasera y superior, más una 3/4 de apoyo.
- Tabla de medidas en milímetros: largo, ancho, alto, distancia entre
  ejes, voladizos, vías, neumáticos, altura libre y altura de alerón.
- Paleta con códigos hex exactos de base, franjas y acentos, y color
  de rines, faldones, cristales y faros.
- Silueta diferenciada de los otros cinco sin depender del color:
  batalla, línea de techo, voladizos y postura propios por rol.
- Librea por zonas separables (base / franjas / acentos) para poder
  aplicar cualquier paleta a cualquier chasis con máscaras.
- Dorsal, parasol y patrocinadores ficticios en su jerarquía, con
  nombres inventados y legibles a distancia de cámara de persecución.
- Interior solo insinuado: jaula, asientos y arneses como silueta
  tras cristales oscuros, sin detalle de cabina.
- Nota de qué piezas son comunes a toda la flota y cuáles son únicas
  del modelo, para reutilizar geometría y materiales.

## Criterio de aceptación

- Cada auto se reconoce por silueta en gris, sin color ni dorsal.
- Las medidas de la tabla coinciden con las vistas ortográficas.
- Ninguna marca real ni referencia a franquicia ajena en la hoja.
- La librea se lee a distancia de persecución: dorsal, franjas y
  firma de faros traseros claros; el detalle pequeño es prescindible.
