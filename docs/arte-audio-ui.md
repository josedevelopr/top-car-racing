# Arte, audio e interfaz

**Estado:** v0.3. Aprobados: estilo semi realista (D-03) y cámara
híbrida (D-01). Abiertos, en el [GDD](GDD.md) §16: control inicial
(D-05) y política de assets (D-08).

## Dirección artística (D-03, aprobada 2026-12-20: semi realista)

**Semi realista:** iluminación y materiales físicamente creíbles,
proporciones reales, pintura **sólida con barniz** y detalle moderado.
Convive con la [biblia de vehículos](01-biblia-de-diseno-de-vehiculos.md)
(«sin degradados ni metálicos complejos», regla 60/30/10): la pintura
es de color sólido, sin flakes ni degradados, pero recibe luz, reflejos
y sombras reales. El realismo es **visual**; la conducción es arcade.

Nivel de detalle del MVP (a confirmar en el vertical slice, G5):

| Sí | No (en el MVP) |
|---|---|
| Materiales PBR (`MeshStandardMaterial`; barniz en carrocería) | Texturas fotográficas por auto |
| Luz solar direccional + entorno (IBL) por circuito | Suciedad, rayones y desgaste dinámicos |
| Sombras de los autos y del entorno cercano | Daño visual (v0.3) |
| Cristales con reflejo, faros con lente y emisión | Interior modelado en detalle (siluetas tras cristales) |
| Rines, neumáticos con dibujo ligero, pinzas y discos | Reflejos de espejo en tiempo real |
| Corrección de color y tone mapping fílmico | Efectos de postproceso pesados |

- **Estilo retro-moderno de la flota:** tipografía deportiva gruesa y
  cursiva en dorsales, parasol y patrocinadores (marcas **ficticias**).
- **Entornos:** Pacific Coast con luz tropical de tarde (cian, verde
  palma, arena, cielo claro); Red Canyon con luz dura de desierto,
  ocres y rojizos, polvo en suspensión y acentos industriales.
- **Silueta primero:** cada vehículo debe leerse a 30 m con la cámara
  de persecución antes de añadir detalle, y el realismo no puede
  restar legibilidad (contraste de pista, bordes y señalización).
- **Rendimiento primero:** presupuestos en arquitectura §14; si el
  detalle compromete 60 FPS, se recorta calidad visual antes que
  conducción (resolución dinámica, sombras, partículas).

### Vehículos

Ver [vehiculos-y-balance.md](vehiculos-y-balance.md) y arquitectura
§10.1. Reglas de la biblia convertidas a criterio de aceptación:

- [ ] Batería de faros (4) en la posición definida por el auto.
- [ ] Faldones (mudflaps) de color de contraste.
- [ ] Interior como silueta: jaula, asientos y arneses insinuados tras
      cristales oscuros.
- [ ] Parasol, dorsal en cuadrado blanco y patrocinadores técnicos
      ficticios en parachoques, guardabarros y faldones.
- [ ] Paleta aplicada por máscara RGB (Base 60 %, Franjas 30 %, Acentos
      10 %) sobre material PBR de pintura sólida con barniz; las 6
      paletas funcionan en cualquier chasis.
- [ ] Proporciones creíbles frente al plano (largo, batalla, ancho,
      alto, radio de neumático) y pasos de rueda sin interpenetración.
- [ ] Capturas frontal, lateral, trasera y 3/4 comparadas con el plano.

### Procedencia de assets (Propuesta D-08)

Preferir assets procedurales o generados dentro del proyecto. Con el
estilo semi realista, los mapas de entorno (HDRI), texturas de asfalto
y tierra, y sonidos de motor son los candidatos naturales a venir de
fuera: cada uno se registra con licencia y origen en `assets-source/`
antes de entrar al runtime. Nada con marcas reales.

## Cámara

Especificación completa en el [GDD](GDD.md) §5. Resumen: persecución
híbrida con mirada adelantada, resorte críticamente amortiguado, FOV
62°→78° con la velocidad (+6° con nitro), sacudida mínima, reducción de
distancia en túneles. Ajustable en altura, distancia, sensibilidad y
sacudida.

## HUD y menús

Sin acoplar el HUD a objetos internos de Three.js: lee un `RaceReadModel`
plano. HUD en DOM/CSS sobre el canvas; el minimapa en un `<canvas>` 2D
dibujado desde los datos baked del circuito.

### HUD de carrera

| Elemento | Posición | Notas |
|---|---|---|
| Posición `n/6` | Arriba izquierda | Animación breve al cambiar |
| Vuelta `n/3` y tiempos | Arriba derecha | Vuelta actual, última y mejor |
| Velocímetro | Abajo derecha | km/h mostrados |
| Barra de nitro | Abajo centro | Se llena con cápsulas; color de aviso al agotarse |
| Hueco de ítem | Abajo izquierda | Escudo con tiempo restante |
| Indicador de derrape | Junto al auto o barra | Solo si se aprueba 16.10 |
| Minimapa | Lateral | Autos como puntos; el jugador resaltado |
| Avisos | Centro | Cuenta regresiva, sentido contrario, vuelta final |

Reglas de legibilidad: contraste suficiente sobre cielo y asfalto, tamaño
de texto adaptable, nada que tape la trayectoria delante del auto.

### Menús y pantallas

Menú principal, selección de vehículo (modelo 3D girando con paleta
elegible y barras de tiers), selección de circuito (longitud,
dificultad, récord), Garaje (mejoras y precio), pausa (continuar,
reiniciar, ajustes, abandonar), ajustes (cámara, controles,
volumen, calidad) y Resultados.

**Aspecto (2026-12-23).** Sigue la imagen de referencia de Jose: panel rojo de
rodadura rasgada a la izquierda, filas como brochazos negros con icono en placa
dorada, noticias en la franja inferior y la foto de un derrape en tierra a la
derecha. La fila elegida pasa a rojo. Letra: Noto Sans, cursiva y muy gruesa.

- **Portada:** Race, Multiplayer, Customize, Settings y Quit. Con las letras del
  mando: Ⓐ elegir, Ⓑ noticias, Ⓨ amigos y Ⓧ tienda.
- **Carrera, avisos y pantalla de carga:** la misma foto y el mismo panel.
- **Pausa y parrilla:** el panel rojo tiñe la escena 3D, sin foto.
- **Medidas:** la composición es de 2000 × 1125 y `--u` es uno de sus píxeles
  (`src/menu.css`). Hay variantes para vertical y para teléfono apaisado.
- **Garaje:** escena 3D propia (`src/showroom.js`), igual en todas las pistas: asfalto rojo
  con el nombre pintado, el auto elegido y un piloto cuyo mono cambia al azar en cada arranque.
  Al arrastrar giran auto y piloto; el nombre se queda. Carrera y contrarreloj pasan antes por aquí.
  [Comparación con la referencia](menu/garaje-referencia-y-ahora.jpg).
- **Nombre del jugador:** se pide antes del menú la primera vez (14 caracteres), se guarda con
  los ajustes y se cambia desde el garaje (tecla N) o en Settings → Driving.
- **Arte:** se genera con [tools/menu-art](../tools/menu-art/README.md).

### Resultados

**Hecho (2026-12-23).** Fondo negro con rojo y huellas, y una banda por piloto del color de su
auto: el auto visto desde arriba, la posición (oro, plata y bronce para el podio), nombre, auto
y tiempo o distancia, y el escudo de un equipo ficticio. La fila del jugador lleva marco blanco.
Ⓐ Continuar (elegir otra carrera), Ⓧ Repetir, Ⓨ Detalles (sectores), Ⓟ Foto y Ⓑ Salir.
[Comparación con la referencia](menu/resultados-referencia-y-ahora.jpg).

Previsto para la progresión: tabla de posiciones, tiempos, créditos ganados con desglose y **las tres
metas siguientes** (sesión, varias sesiones, largo plazo; candidata
16.7). Botones: Reintentar, Garaje, Siguiente ronda, Menú. «Reintentar»
siempre a un clic.

### Accesibilidad básica

Sacudida desactivable, reducción de efectos de velocidad, controles
reasignables, no depender solo del color para información (iconos y
formas en indicadores).

## Audio

Web Audio API para efectos y audio dinámico; Howler.js solo si aporta
valor concreto (carga/streaming de música); decisión en Fase 5.

- **Motor:** síntesis o loops con cambio de tono y volumen por velocidad
  y carga; sin marchas explícitas (se simula con una curva).
- **Eventos:** derrape (neumático), nitro, recogida, escudo, impactos
  de muro/obstáculo/auto, cuenta regresiva, vuelta final.
- **Ambiente por circuito:** oleaje y gaviotas en Pacific Coast; viento
  y eco industrial en Red Canyon (reverberación en el túnel).
- **Música:** una pista por circuito y una de menú; ritmo que sube en la
  última vuelta.
- **Gancho 16.6:** parámetros del motor ligados al nivel de mejora de
  motor/escape.
- **Mezcla:** volúmenes separados (música, efectos, interfaz); sonido
  solo tras la primera interacción del usuario (política de autoplay).
