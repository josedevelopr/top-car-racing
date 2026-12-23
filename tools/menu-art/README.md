# Arte del menú

Genera las imágenes de `public/menu/` y copia la tipografía a `public/fonts/`.
El marcado está en `src/ui/home.js` y la composición en `src/menu.css`.

```sh
node tools/menu-art/build.mjs             # todo (unos minutos con GPU)
node tools/menu-art/build.mjs ink web     # solo esas etapas
```

| Etapa | Script | Qué hace |
|---|---|---|
| `ink` | `ink.py` | Panel de rodadura, brochazos, marcos, salpicaduras y grano. Solo numpy, sin Blender |
| `icons` | `icons.py` | Iconos 3D: neumático, trofeo, turbo, engranaje, casco… |
| `hero` | `hero.py` | Foto de portada: el Strale 82 derrapando en tierra, con polvo volumétrico |
| `grit` | `hero.py pass=grit` | Grava que salta delante del polvo, con transparencia |
| `grade` | `grade.py` | Une la foto y la grava y la etalona. Corre sola tras `hero` o `grit` |
| `cards` | `cards.py` | Fotos de las noticias y miniaturas del garaje. `only=tops`: autos vistos desde arriba para los resultados |
| `web` | `build.mjs` | Convierte `temp/menu` a WebP |

Hacen falta Blender 5.2 (`BLENDER_APP` si no está en `/Applications`), `cwebp` y
`art/Verona.blend`, que no está en git. Lo intermedio queda en `temp/menu/`; si
esa carpeta se borra, hay que rehacer todas las etapas antes de `web`.

## Cambios habituales

- **Noticias:** la lista `news` de `src/ui/home.js`. Cada una abre un auto del
  garaje (`car`) o una pista (`map`).
- **Mapa nuevo:** guarda una captura 16:9 del juego en
  `temp/menu/tracks/<id>.jpg` y corre la etapa `web`. Sin ella falla la prueba
  «Every news card and track has its picture».
- **Carrocería nueva:** añádela a `CARS` en `common.py`, corre `cards web` y
  suma su nombre a `shells` en `src/ui/home.js`.

Las miniaturas son dos capas, pintura negra y luz de la pintura; el CSS tiñe la
segunda, así que sirven para cualquier color.
