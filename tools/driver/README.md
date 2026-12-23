# Piloto y suelo del garaje

Genera `public/driver/`, que usa `src/showroom.js`.

| Archivo | Contenido |
|---|---|
| `driver.bin` | Piloto en tres poses, una por carrocería (22 570 triángulos) |
| `suit.webp`, `folds.webp` | Mono: tono, zonas de acento y brillo; pliegues (normal) |
| `asphalt.webp`, `marks.webp` | Suelo: grano y normal; huellas, grietas y manchas |

1. Pon en `temp/pilot-src/` el avatar `Construction_Male_05` de
   [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT):
   el FBX como `m.fbx` y las texturas `body_color.tga`, `body_normal.tga` y
   `body_specular.tga`. No se versionan.
2. `Blender -b --factory-startup --python-exit-code 3 --python tools/driver/build.py --`
   escribe `driver.bin` y deja las texturas en `temp/driver/`. Con `test=1` hace además tres
   imágenes de prueba.
3. `python3 -I tools/driver/floor.py temp/driver` (con numpy; sirve el Python de Blender) crea el suelo en
   `temp/driver/` a partir de `worn_asphalt` (CC0).
4. Comprime los PNG con `cwebp` y cópialos a `public/driver/`.

Los colores del mono y del casco no están en las texturas: son la lista `outfits` de
`src/showroom.js`.
