# Autos

Cada auto es un archivo de esta carpeta. `registry.js` es la única lista.

| Quiero… | Qué hacer |
| --- | --- |
| Actualizar el manejo o la ficha | Editar el archivo del auto |
| Agregar un estilo especial | Crear un archivo con `defineVariant(base,{id,info,chassis})` y sumarlo al final de `CARS` |
| Quitar un auto del garaje | `hidden:true` en su definición |
| Eliminar una variante | Borrar su archivo y su línea en `registry.js` |

Límites actuales:

- `shell` elige una de las 3 carrocerías existentes (con su cabina y sonido).
  Una carrocería nueva todavía requiere los pipelines de Blender y de audio.
- Los tres autos base no se pueden borrar: el tráfico y los rivales los usan.
- El modo dúo solo admite las carrocerías base.
- Los guardados referencian autos por posición: agregue siempre al final.
