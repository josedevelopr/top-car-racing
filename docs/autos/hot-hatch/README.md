# Vehículo 01 — El Hot Hatch #7

Compacto rally AWD, clase **Compact** (D-09), auto inicial equilibrado.
Estilo: Retro-Modern Rally (Grupo B / Grupo A), semi realista PBR (D-03).

![Plano de referencia](referencia/plano-hot-hatch.png)

## Referencia visual

- [`referencia/plano-hot-hatch.png`](referencia/plano-hot-hatch.png) —
  hoja de diseño del director: vistas superior, lateral, frontal,
  trasera y 3/4. Es la referencia de **silueta, proporciones y
  equipamiento** para lograr el estilo realista del auto.
- La **paleta vigente es la de la biblia** (D-04): blanco `#F4F4F0`,
  verde esmeralda `#00916E`, rojo vivo `#D7263D`, rines blancos,
  faldones rojos. La librea arena del plano no se usa.
- Sin marcas reales ni referencias de franquicias ajenas: dorsal,
  banner y patrocinadores serán ficticios (pendiente del diseñador).

## Medidas (fuente: vehiculos-y-balance.md)

| Medida | Valor |
|---|---|
| Largo / ancho / alto | 3995 / 1875 / 1465 mm |
| Batalla | 2560 mm |
| Voladizos delantero / trasero | 720 / 715 mm |
| Despeje | 140 mm |
| Rueda | 660 × 245 mm |

## Rasgos a reproducir del plano

- Pasos de rueda ensanchados tipo caja (box flares) en las 4 ruedas.
- Pod de 4 faros auxiliares sobre el paragolpes delantero.
- Toma de aire en el techo y alerón trasero de doble plano con
  placas laterales.
- Faldones guardabarros de goma en rojo, rines multipalo blancos.
- Cabina hatchback con luneta inclinada, pilares en color carrocería
  y cristal oscuro; interior solo como silueta (sin cabina en el MVP).
- Splitter delantero, canards, difusor trasero con aletas y doble
  escape; dorsal blanco #7 en puertas y cola.

## Modelado procedural

Implementación en `src/vehicles/view/buildVehicleMesh.js`: carrocería
y cabina por **loft de estaciones** (secciones transversales a lo
largo del auto, proporciones tomadas del plano), pintura con barniz
(clearcoat), cristal PBR y detalle de paneles/ADN encima. La misma
función genera los otros 5 autos desde su `VehicleDef`; las estaciones
específicas por auto se ajustan cuando cada uno tenga su referencia.

Presupuesto: LOD0 del jugador ≤ 40k triángulos (arquitectura §14);
la malla actual queda muy por debajo, verificado en
`tests/vehicle-mesh.test.js`.

## Pendiente

- Nombre de equipo y patrocinadores ficticios (diseñador).
- Librea por máscara RGB y LOD1/LOD2 para rivales.
- Revisión visual del director en movimiento, desde la cámara de
  persecución real, antes de cerrar la v1.
