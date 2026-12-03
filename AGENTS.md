# Instrucciones para agentes — Principal Accelerator

## Fuentes y precedencia

- Antes de editar, leer este archivo, inspeccionar `git status` y preservar los cambios existentes.
- Para crear, migrar o corregir una sesión `PA-S00X`, leer en este orden: `contracts/01-html-semantic-contract.md` y `contracts/02-ui-normalization-contract.md`. Leer también `docs/PA-S001-BUILD.md` y las Project Sources pertinentes.
- Las Project Sources gobiernan el currículo; Git gobierna el código. No inventar contenido, métricas ni evidencia de dominio.
- `PA-S004` en español e inglés es el **Golden Master estructural** para las sesiones. Usar sus fuentes canónicas y rutas generadas como referencia de composición, jerarquía y paridad ES/EN. El Contrato 01 rige la semántica y el Contrato 02 rige la presentación e interacción compartidas; sus referencias a PA-S001 no desplazan a PA-S004 como patrón estructural.

## Implementación de sesiones

- Ejecutar cada sesión nueva `PA-S00X` en una conversación o hilo limpio: **1 sesión = 1 hilo**, sin contexto heredado de sesiones anteriores.
- Inventariar y preservar íntegramente texto, código, tablas, ejercicios, ejemplos, diagramas y enlaces suministrados. La normalización puede cambiar el marcado, nunca reescribir el contenido del alumno.
- Conservar literalmente el contenido fuente en español. Crear la versión inglesa por separado y verificar equivalencia de contenido, estructura e interacciones entre locales.
- Antes de crear nuevas sesiones, poblar `site/shared/components/` extrayendo los componentes canónicos de `PA-S004` y las especificaciones del Contrato 02.
- Consumir **todos los componentes cerrados del Contrato 02 exclusivamente mediante las etiquetas declarativas registradas en `site/shared/components/`**. Si falta una etiqueta necesaria, definirla en ese registro compartido antes de usar el componente. No escribir marcado estructural crudo de esos componentes ni estilos o scripts inline por sesión. Conservar la presentación actual de los componentes marcados como pendientes.
- Reutilizar el shell, los activos y el comportamiento compartidos; registrar cada ruta en los índices y la navegación ES/EN. Verificar semántica, anclas, referencias ARIA, teclado, móvil y paridad entre locales según ambos contratos.

## Responsabilidades y entrega

- CODEX-OWNED: andamiaje, renderizado, rutas, herramientas y transcripción editorial. LEARNER-OWNED: decisiones ADR, razonamiento, diagnóstico de fallos, dominio y trade-offs. No resolver tareas del alumno ni marcar una sesión como completada sin evidencia.
- No debilitar lint, tipos ni pruebas; mantener separadas las variantes de arquitectura.
- **Antes de finalizar cualquier tarea, ejecutar `npm run check` y dejarlo en verde.** Informar comandos, resultados, advertencias, dependencias y desviaciones.
- No hacer `git commit`, `git push`, publicar, crear posts ni pull requests sin petición explícita para la tarea actual.
