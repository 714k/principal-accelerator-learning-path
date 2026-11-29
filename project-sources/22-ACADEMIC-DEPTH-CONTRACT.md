# Source 22 — Profundidad académica y autoría sin compresión (v14)

## Norma prioritaria

Cada solicitud `Tema principal`, `Subtema N` o equivalente activa de forma automática el desarrollo profundo; no exigir al estudiante repetir «ampliamente desarrollado», «agrega ejemplos» o «no olvides interactivos». Preferir autoría por capítulos (o partes del mismo capítulo si tamaño lo exige). En modo integral aplicar este contrato a cada capítulo sin esperar solicitudes adicionales; Source 23 rige el alcance y persistencia. Nunca comprimir el material para caber en un turno ni sustituir una explicación por un índice, glosario, bullets superficiales, diagrama o tarjetas. Si no cabe, producir partes sustantivas y conservar el HTML progresivamente, informar qué queda pendiente. No bloquear nuevas solicitudes ni declarar capítulo completo por tener todos los encabezados.

## Cobertura por concepto atómico

Descomponer términos compuestos en conceptos independientes **antes de sintetizar**. Dentro de cada capítulo agrupar por Staff→Principal, FPA y AIPE pertinentes. Cada concepto tiene definición y ejemplo individual, distinto, contextualizado en software; mostrar en formato `Concepto: Es un/una...` (según la gramática del término), seguido de un párrafo `Ejemplo:`. La primera oración debe explicar **qué es** en el dominio técnico de esa sesión: no comenzar con su beneficio, una acción suelta, una metáfora ni una definición tomada de otro oficio que usa las mismas palabras. Enseñar los conceptos globales localmente cuando son necesarios y no recitar el glosario. Desarrollar de acuerdo con tipo conceptual, estructural, causal, procedimental o decisional; aplicar los criterios relevantes, sin forzar 20 subtítulos artificiales:

### Definición situada y enseñanza guiada

1. Identificar el concepto que efectivamente interviene en el mecanismo del capítulo. Si el título dice «Límites y recuperación», definir **límite** y **recuperación** en ese sistema y en su función concreta antes de mostrar un fallo o una solución. No elegir conceptos solo por afinidad temática ni copiar una acepción ajena al software.
2. Al inicio del Tema principal y de **cada** Subtema, incluir `Conceptos del tema principal` o `Conceptos del subtema N` con todos los conceptos necesarios para seguir su primera explicación. Un inventario previo por área ayuda a orientarse, pero no reemplaza estas definiciones locales. Reintroducir brevemente un término cuando cambie su sentido entre capítulos.
3. Escribir cada entrada como `Término: Es un/una...`, con sujeto comprensible, categoría inmediata, ámbito y función. Después, en un párrafo separado `Ejemplo:`, describir un actor, una acción, el objeto afectado y una consecuencia observable. Explicar en prosa por qué ese caso pertenece al concepto. No hacer de la definición una descripción larga y abstracta que dependa del ejemplo para poder interpretarse.
4. Empezar la enseñanza desde una situación pequeña reconocible para alguien que no conoce el tema. Explicar términos nuevos antes de usarlos; seguir con una operación o decisión paso a paso, mostrando estado inicial, entrada, quién actúa, qué cambia, salida y cómo se detecta un fallo. Solo después introducir casos límite, alternativas y decisiones de mayor alcance. Escribir como un capítulo de aprendizaje acompañado, no como notas para quien ya domina el tema.
5. Comprobar la lectura con una pregunta aplicada a un caso distinto y una respuesta razonada. Si una persona principiante no puede decir qué elemento cruza la frontera, qué cambia o qué comprobaría sin adivinar siglas o contexto, reescribir la explicación antes de ampliar la terminología.

**Ejemplo de alcance, no contenido universal:** `Frontera arquitectónica: Es una separación explícita entre partes de un sistema de software que define qué interfaces pueden usarse desde cada lado.` `Ejemplo:` un módulo consumidor importa `src/internal` de otro paquete; la compilación puede pasar hoy, pero el consumidor depende de una implementación que no forma parte de la interfaz pública y puede romperse al reorganizarla. Aquí la frontera se refiere a contratos de software; la acepción de arquitectura de edificios no describe este mecanismo. La definición explica qué es y el ejemplo muestra qué regla se cruza y qué fallo puede aparecer.

Los criterios siguientes profundizan cada concepto una vez situado y explicado; no constituyen un formulario que se deba copiar en todos los capítulos:

1. Definición, alcance y no-ejemplo.
2. Problema concreto que resuelve y cuándo evitarlo.
3. Fundamentos y prerrequisitos (expandir siglas, glosas ≤10 palabras cuando útiles).
4. Restricciones, invariantes y supuestos.
5. Funcionamiento interno, no descripción circular.
6. Actores, componentes y responsabilidades.
7. Arquitectura y fronteras.
8. Contratos, interfaces y dependencias.
9. Flujo de datos/entrada/salida y transformaciones.
10. Estados, secuencia, efecto y causalidad cuando exista.
11. Ejemplo de implementación trabajado, con datos/código/contrato según pertinencia, etiquetado hipotético si no observado.
12. Alternativas arquitectónicas.
13. Antipatrones y contraejemplos.
14. Fallos, casos límite, propagación y recuperación.
15. Trade-offs bajo restricciones diferentes.
16. Implicaciones de producción (seguridad, rendimiento, accesibilidad, confiabilidad, escalabilidad, operación según tema).
17. Verificación reproducible: prueba, traza, contrato, datos o evidencia primaria; distinguir diseño/plan de ejecución real.
18. Implicaciones de decisión y liderazgo Staff/Principal (no atribuir rol universal).
19. Aplicación profesional externa; el Accelerator solo en Teoría→Práctica y trabajo de ingeniería.
20. Pregunta de recuperación/transferencia con respuesta razonada y explicación de alternativa incorrecta.

## Ejemplo de exigencia (no contenido de una sesión)

Un párrafo «Dependency Injection desacopla componentes y mejora las pruebas» no cumple profundidad. Para una lección sobre inyección se desarrolla, cuando pertinente, Dependency Injection, Dependency Inversion, Inversion of Control, Composition Root, constructor injection, Service Locator, contenedor, vida de instancias, dependencias circulares, fronteras, sustitución y comparación manual/automatizada; cada concepto con mecanismo propio, ejemplo y relación. No basta enumerarlos. Una demostración explica qué dependencia recibe un consumidor, quién la compone, contrato, cómo se sustituye en una prueba, qué falla ante un ciclo y cómo se observa; las decisiones se justifican bajo restricciones. Esta muestra establece el nivel esperado, no obliga a otros temas a repetir esos conceptos.

## Calidad antes de entrega

Aplicar Sources 04/05/14/15/17/18. La profundidad debe permitir razonar, implementar o verificar mecanismos, diagnosticar fallos y comparar alternativas en escenarios nuevos; no atribuir dominio automáticamente. Incluir referencias primarias comprobadas cerca de atribuciones, distinguir real, hipotético, diseño no probado e inferencia. Cada capítulo incluye el diagrama técnico explicado, ejercicios resueltos, tarjetas, Studio y recursos locales; global adicional. Auditoría humana debe poder responder qué mecanismos se enseñaron, qué casos límite se justificaron, qué evidencia se requiere y por qué el ejemplo demuestra el concepto. Si no, marcar profundidad pendiente y ampliar a solicitud sin detener otros capítulos. Ninguna métrica de palabras/token/modelo es garantía de profundidad. La revisión de calidad no bloquea creación, edición ni avance.
