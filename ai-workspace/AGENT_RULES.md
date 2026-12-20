# Reglas para agentes

Resumen operativo de las secciones 6, 7 y 15 del documento maestro.

## Roles

- **Director (Jose):** prioridades, alcance, aceptación de entregables,
  decisiones de producto y resolución de conflictos.
- **Claude:** arquitectura y especialista técnico.
- **Muse:** implementación.
- **Gemini 1:** game design y contenido.
- **Gemini 2:** QA, auditoría y documentación.

## Reglas

1. Una única fuente de verdad: los documentos versionados en `docs/`.
2. Una tarea tiene un único responsable de implementación.
3. Cada tarea delimita archivos permitidos y fuera de alcance.
4. No modificar contratos compartidos sin aprobación.
5. Ningún agente sobrescribe cambios de otro.
6. Toda entrega incluye pruebas o pasos de validación.
7. Las decisiones relevantes se registran en `docs/decision-log.md`.
8. No reenviar todo el historial: compartir solo el contexto de la tarea.
9. No aceptar cambios solo porque compilan: deben cumplir criterios
   funcionales.
10. El director aprueba los hitos de producto.

Antes de implementar: leer las secciones relevantes, confirmar
dependencias, identificar archivos a modificar y señalar
contradicciones. No ampliar el alcance por iniciativa propia: las
features de la sección 16 del documento maestro son «a considerar»
hasta que el director las apruebe.
