# Fundamentos de Programación · Espacio docente

Material para preparar y dictar la materia Fundamentos de Programación (FIEC, ESPOL), en Python, organizado en 16 temas.

**Fuentes:** las diapositivas de los 16 temas de Academia Don Polito, que marcan el orden y el contenido; programacion.espol.edu.ec, consultada el 4 de noviembre de 2026; el sílabo CCPG1043; los exámenes del repositorio DSpace de ESPOL; tu archivo de la materia; y las ayudantías de John Carreño.

> Cada apunte sale de las diapositivas de su tema. El código de los apuntes se ejecuta al generarlos, así que su salida es la real. Los ejercicios y las tareas conservan sus códigos, por ejemplo U1-04.

---

## Mapa del curso

1. Tema 1 · Tipos de datos — Primer parcial, Unidad 1: 4 apartados, 3 ejercicios.
2. Tema 2 · Variables — Primer parcial, Unidad 1: 3 apartados, 3 ejercicios.
3. Tema 3 · Conversiones entre datos — Primer parcial, Unidad 1: 2 apartados, 3 ejercicios.
4. Tema 4 · Strings y su manejo — Primer parcial, Unidad 1: 4 apartados, 3 ejercicios.
5. Tema 5 · Entradas con input — Primer parcial, Unidad 1: 3 apartados, 6 ejercicios.
6. Tema 6 · Estructuras condicionales — Primer parcial, Unidad 2: 3 apartados, 3 ejercicios.
7. Tema 7 · Condicionales avanzadas — Primer parcial, Unidad 2: 4 apartados, 3 ejercicios.
8. Tema 8 · Listas y tuplas — Primer parcial, Unidad 1: 5 apartados, 11 ejercicios.
9. Tema 9 · for y while: cuándo usar cada uno — Primer parcial, Unidad 2: 3 apartados, 2 ejercicios.
10. Tema 10 · Bucle for — Primer parcial, Unidad 2: 8 apartados, 13 ejercicios.
11. Tema 11 · Bucle while — Primer parcial, Unidad 2: 4 apartados, 6 ejercicios.
12. Tema 12 · Funciones — Primer parcial, Unidad 3: 7 apartados, 17 ejercicios.
13. Tema 13 · Diccionarios — Segundo parcial, Unidad 4: 4 apartados, 4 ejercicios.
14. Tema 14 · Bucles con diccionarios — Segundo parcial, Unidad 4: 6 apartados, 13 ejercicios.
15. Tema 15 · NumPy: vectores y matrices — Segundo parcial, Unidad 5: 5 apartados, 3 ejercicios.
16. Tema 16 · Pandas — Segundo parcial, Unidad 5: 9 apartados, 16 ejercicios.

**Numeración:** los temas van del 1 al 16 en el orden de clase. Las unidades agrupan los temas para los permisos, los parciales, las tareas y los códigos de los ejercicios. Por eso el Tema 8 es de la Unidad 1 aunque se dicte después de los Temas 6 y 7, que son de la Unidad 2.

Cada tema es una página con su objetivo, sus apartados, ejemplos con salida real, los ejercicios que le corresponden y un resumen final. Además tiene sus diapositivas, su tarea y, salvo el Tema 15, su guía y su hoja de ejercicios.

## Documentos y recursos

- **Sílabo y programa:** programa detallado de los 16 temas y su relación con el sílabo CCPG1043.
- **Exámenes y recursos desde 2023:** evaluaciones de DSpace con sus temas, qué se repite en ellas y material de Studocu aún sin verificar.
- **Ayudantías:** videos y cuadernos de II PAO 2025 y PAE 2026.
- **PyWeekend:** qué es y sus ediciones recientes.

## Reglas de estilo del curso

Marcan lo que se espera al corregir. Todos los ejemplos de estas páginas las cumplen, salvo los marcados como «No recomendado».

- No usar `break`, `continue` ni `pass`.
- En `while`, evitar banderas y usar funciones booleanas.
- Las funciones no usan variables externas: todo llega por parámetro.
- Listas de un solo nivel. Las tablas de datos con filas y columnas se trabajan con arreglos de NumPy o con Pandas.
- Diccionarios de un solo nivel; como máximo, una lista simple como valor.
- List comprehension solo si el estudiante entiende cómo funciona.
- En Pandas, `&` y `|` en lugar de `and` y `or`.
- Usar IA está permitido, pero hay que entender y verificar lo que genera.

## Para revisar antes de dictar

Puntos que conviene confirmar con la coordinación:

- [ ] **Horas por tema:** el reparto del sílabo del curso es una propuesta que suma 48 horas. Ajústalo a tu calendario real.
- [ ] **NumPy:** las diapositivas lo enseñan en el Tema 15, con 3 horas, y el sílabo oficial le da 10 a los arreglos. La plataforma tiene ejercicios, tarea y preguntas de ese tema. Las guías y hojas en PDF siguen sin NumPy.
- [ ] **Archivos:** el sílabo oficial les da 4 horas. Aquí se ven solo como CSV en el Tema 16, sin `open` como tema propio.
- [ ] **Introducción:** el sílabo oficial le asigna 2 horas. Aquí no hay un tema de instalación: decidir si se usa Google Colab o se explica aparte.
- [ ] **Depuración:** es un objetivo del sílabo y se practica con los ejercicios «Corregir un programa», sin tema propio.
- [ ] **Funciones de los exámenes:** sus hojas de referencia incluyen métodos que no se enseñan, como `setdefault` e `idxmax`. La lista completa está en «Exámenes y recursos desde 2023».
- [ ] **Vigencia:** la web muestra II-PAO 2025. Confirmar que temario y reglas siguen vigentes en tu periodo.

## Recursos por añadir

- [ ] Ponderación de notas: el sílabo no la indica.
- [ ] Calendario del periodo y reparto de clases por tema.
- [ ] Rúbricas de las tareas.
- [ ] Exámenes que aún faltan, como el segundo parcial de 2023-2T y 2024, 2025-2S, y más soluciones.
- [ ] Permiso de John Carreño para reutilizar sus ejercicios.
