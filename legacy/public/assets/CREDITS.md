# Procedencia de assets de terceros

Política (D-08): solo licencia **CC0** o MIT (código). Cada archivo externo
se registra aquí con fuente, licencia y fecha. Poly Haven publica todo
su contenido bajo CC0 1.0 (https://docs.polyhaven.com/en/faq): uso
comercial permitido, sin atribución obligatoria; no se puede reclamar
autoría ni relicenciar. Los archivos no se modifican al descargarlos
(md5 y tamaño verificados contra la API de Poly Haven).

Descarga: 2026-12-20, desde `dl.polyhaven.org`, por la API pública.

## Mapa 01

Sus texturas y el HDRI se movieron a la base nueva: `public/assets/m01/` y
`public/assets/CREDITS.md`, en la raíz del repositorio. La vista de `legacy/`
se ve con colores planos sin ellos.

## Código de terceros

- three.js (`three`, incluidos `Sky`, `Water`, `GLTFLoader`, `KTX2Loader`, pases de
  post-proceso): MIT.

## Vehículos

- Hot Hatch por defecto (`vehicles/hot-hatch-strada.glb`): modelo propio de
  Top Car Racing; su pipeline de generación adapta técnicas de
  **STRADA — Passo Sera** de Leon Lin (@LexnLin),
  https://github.com/Leonxlnx/Strada, licencia MIT (Copyright (c) 2026
  Leonxlnx and Strada contributors). Texto completo de la licencia en
  `assets-source/hot-hatch-strada/CREDITS.md`. Sin assets ni música de Strada.
- `vehicles/hot-hatch.glb` (referencia, no es el modelo por defecto):
  "Rally Hatchback" by vinish.dev (https://vinish.dev/free-3d-models/),
  CC BY 4.0, modificado.
