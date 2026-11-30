# Source 18 — Contrato de entrega de sesiones (v14)

Vigente para las 120 sesiones. Esta fuente determina orden, alcance y contenido visible; sustituye el orden e inventario inicial v12 donde sean incompatibles. Source 16 rige las solicitudes y estados no bloqueantes; 19 HTML; 20 validación; 21 entregables; 22 profundidad; 17 interacciones. Las correcciones expresas del estudiante prevalecen. Conservar roadmap, destinos, requisitos no sustituidos y textos aprobados.

## Activación y encabezado

Ante únicamente `PA-Sxxx`, consultar 03, 09 y los contratos aplicables y ejecutar Source 23: generar HTML académico completo con los 19 apartados y documento independiente de entregables. Los seis apartados siguientes son la apertura del HTML; no un límite de autoría. Solo si el estudiante pide «Solo introducción» o «Modo progresivo» mostrar los seis y detenerse. No pedir aprobación como condición para seguir.

Encabezado obligatorio: un H1 técnico, claro y específico, sin prefijo ID ni título abstracto, seguido inmediatamente de un párrafo que describa la capacidad concreta adquirida. El código de sesión/fase se conserva en metadatos o breadcrumb separado, nunca entre H1 y párrafo. Ejemplo:

> **Monorepo del Accelerator y estándares de ingeniería**
>
> Poder decidir cuándo conviene reunir proyectos en un monorepo, diseñar sus límites y comprobar que los cambios respetan contratos técnicos sin perder las capacidades existentes.

1. **Estructura de la sesión**: lista numerada completa, nombres concretos de los subtemas anidados bajo Tema principal (7.1, 7.2...); no contar cada subtema como sección global. La lista anticipa las secciones futuras sin desarrollarlas.
2. **Tiempo estimado de aprendizaje**: inmediatamente después de la estructura; tabla sencilla de dos columnas Actividad y Tiempo, filas teoría, Studio, fuentes, ejercicios, implementación, documentación y validación según alcance, y fila Total. Unidades claras y suma comprobada. Nota breve fuera de la tabla con supuestos y carácter estimado. No reducir alcance artificialmente.
3. **Objetivo**: conocimiento, problemas, decisiones, competencias y resultados esperados evaluables.
4. **Síntesis en 30 segundos**: exactamente tres ideas sustantivas.
5. **Vista previa del aprendizaje**: recorrido vertical Staff → Principal, Frontend Platform Architecture (FPA) y AI Product Engineering (AIPE), por dominio pertinente; indicar N/A justificado, no rellenar artificialmente.
6. **Conceptos**: inventario global y correspondencia temática por área, en formato literal `Concepto: Es un/una...` según el género gramatical, seguido de párrafo `Ejemplo:` propio y significativo. Definir qué es en el dominio de la sesión, no solo para qué sirve. Nunca tablas, carruseles, grids horizontales, comillas angulares ni códigos visibles. No listar vocabulario sin definición/ejemplo. La elaboración local posterior no se sustituye por esta introducción.

## Orden universal del documento de estudio

Título y descripción de capacidad fuera de numeración, leyenda de fase una vez, H1 único. Índice anidado y anchors únicos en HTML. Los siguientes son los números de sección (no variar según número de subtemas):

1. Estructura de la sesión
2. Tiempo estimado de aprendizaje
3. Objetivo
4. Síntesis en 30 segundos
5. Vista previa del aprendizaje
6. Conceptos
7. Tema principal: título específico
   1. Subtema 1: título específico
   2. Subtema 2: título específico
   3. ... hasta el último subtema del roadmap, refinado editorialmente según alcance
8. Integración entre áreas de conocimiento
9. Teoría → Práctica
10. Ejemplo del mundo real
11. Ejemplo listo para producción
12. Visual Learning Studio global
13. Ejercicios
14. Fuentes de conocimiento
15. Recursos de trabajo
16. Entregables de la sesión
17. Checklist de revisión
18. Criterios de éxito
19. Puente hacia la siguiente sesión

En 7 desarrollar primero el capítulo del Tema principal como unidad didáctica; cada subtema es sección hija con encabezado propio `Subtema N: ...`, no otro H1. Cada uno se puede solicitar en cualquier orden. El encabezado de 8 se conserva, con N/A explicado si no existe integración relevante; para PA-S003 integrar AIPE/Staff/FPA (antes §13, ahora §8), no confundir con integración de aplicaciones. No hay cantidad universal de subtemas ni componentes.

## Contrato de cada capítulo

Por corrección expresa del estudiante (2026-11-29), cada objetivo precede siempre a su síntesis o resumen de 30 segundos, en la introducción y en todos los bloques de la sesión. Conservar los textos y anclas; reflejar el orden en el HTML y en el índice, en ambos idiomas y todos los tamaños de pantalla.

Tema principal y **cada** Subtema: título, objetivo, síntesis local de tres ideas, `Conceptos del tema principal` o `Conceptos del subtema N` **al comienzo del capítulo y antes de usar sus términos**, conceptos separados por dominio con definición `Es un/una...` y ejemplo propio, desarrollo profundo según 22, al menos un diagrama técnico propio junto al mecanismo (Mermaid fuente → SVG accesible), ejemplos concretos y código/contratos pertinentes, ejemplo resuelto, fallos y casos límite, alternativas y trade-offs, implicaciones de producción y verificaciones, ejercicios con soluciones razonadas, tarjetas individuales con respuestas, Studio local 5/3 según 17, recursos específicos con URLs verificadas y `Comprueba lo aprendido` con respuestas. El título «Límites y recuperación», por ejemplo, exige explicar enseguida qué son un límite y una recuperación en el mecanismo tratado; después del primer ejemplo se profundiza. Conducir a una persona principiante desde situación, actores y datos hasta pasos, resultado y verificación, sin saltos de contexto. No rellenar mecánicamente encabezados ni reducir profundidad para caber en un turno. Puede intercalar visuales en el desarrollo. Si necesita partes, conservarlas progresivamente en el mismo HTML, registrar qué falta y continuar a solicitud.

## Secciones integradoras

- 8: responsabilidades, fronteras, dependencias, decisiones y efectos técnicos/organizacionales entre dominios, después de las bases; si se solicita antes, desarrollar lo posible con dependencias explícitas.
- 9: transferencia al Accelerator: proyecto, cambios, decisiones del estudiante, tareas Codex y resultados. No usar el propio Accelerator como prueba académica universal.
- 10: caso externo realmente documentado, fuente primaria específica próxima a cada afirmación, contexto, problema, mecanismo, decisiones, resultados publicados, límites e inferencias.
- 11: referencia externa implementable: requisitos, componentes, API, datos/estados/invariantes, contratos/error, código esencial, seguridad, concurrencia/idempotencia cuando proceda, accesibilidad, rendimiento, observabilidad, pruebas, despliegue, rollback y trade-offs. Etiquetar diseño no validado hasta ejecutar pruebas; no inventar evidencia.
- 12: los cinco modos funcionales obligatorios, integradores y adicionales a los locales (Source 17).
- 13: ejercicios de comprensión, decisión, implementación, diagnóstico y liderazgo según pertinencia, con objetivo, contexto, instrucciones, restricciones, resultado, solución razonada y evaluación.
- 14: documentación oficial, artículos de ingeniería, academia/universidades, libros, vídeos, conferencias o cursos curados; variedad relevante, título/autor/institución, URL comprobada, descripción, capítulo y razón de consulta. No inventar referencias ni imponer cuotas.
- 15: recursos de trabajo (plantillas, repos, herramientas, datos, fixtures, documentos); por recurso qué es, origen, existe o propuesto, quién lo crea, cómo usarlo y resultado.
- 16: Source 21. Describir tareas dentro/fuera de site; no insertar apps o Portfolio completos en HTML.
- 17: estudio interactivo reversible/persistido cuando soportado, sin inferir mastery.
- 18: criterios observables y evidencias pertinentes L1–L5; no certificar dominio por lectura, clic o aprobación.
- 19: conocimientos reutilizados, dependencias y evolución de proyectos según próxima sesión; sin bloquear avance.

## Presentación y revisión

HTML es exclusivamente el documento académico destinado al Learning Site; las descripciones de práctica y entregables son material de estudio, sus implementaciones y fichas operativas independientes viven fuera. Source 23 genera el HTML integral y el plano B; modo progresivo conserva la edición por bloques. Ante cada capítulo solicitado, desarrollar con profundidad y agregar/revisar solo su bloque en ese mismo documento si está disponible. Si aún no existe, crear base parcial segura o entregar bloque identificado y ofrecer integración; jamás negar autoría por falta de aprobación. Source 19 gobierna persistencia y recuperación. La entrega completa es borrador no aprobado automáticamente; esta condición se registra fuera de la prosa de estudio, sin un aviso repetido dentro del artículo.
