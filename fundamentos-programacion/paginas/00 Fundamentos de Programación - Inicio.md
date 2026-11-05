# Fundamentos de Programación · Espacio docente

Material para preparar y dictar la materia Fundamentos de Programación (FIEC, ESPOL), en Python.

**Fuentes:** programacion.espol.edu.ec, consultada el 4 de noviembre de 2026 (la web indica el periodo II-PAO 2025); el sílabo CCPG1043; los exámenes del repositorio DSpace de ESPOL; tu archivo de la materia; y las ayudantías de John Carreño.

> Este espacio mezcla dos cosas. Los temas, los puntos clave y los ejercicios de las unidades vienen de la web del curso. Las explicaciones, los ejemplos, las preguntas y las actividades son una propuesta de desarrollo para revisar y adaptar: la web solo trae resúmenes breves.

---

## Mapa del curso

1. Unidad 1 · Variables y Tipos de Datos: 8 temas, 3 ejercicios.
2. Unidad 2 · Estructuras de Control: 8 temas, 3 ejercicios.
3. Unidad 3 · Funciones: 7 temas, 3 ejercicios.
4. Unidad 4 · Diccionarios: 5 temas, 3 ejercicios.
5. Unidad 5 · Procesamiento de Datos: 9 temas, 3 ejercicios.

**Numeración:** la web tiene además una primera unidad de introducción (historia e instalación de Python) que aquí se quitó. Por eso cada unidad lleva un número menos que en la web: la Unidad 1 de aquí es la Unidad 2 de la web.

Cada unidad es una página con su objetivo y sus temas, y cada tema trae explicación, código con su salida real, puntos clave, errores frecuentes y preguntas para la clase. Los 15 ejercicios están en cada unidad y juntos en «Banco de ejercicios».

## Documentos y recursos

- **Sílabo y programa:** sílabo vigente CCPG1043 y en qué difiere de este material.
- **Exámenes y recursos desde 2023:** evaluaciones de DSpace con sus temas, qué se repite en ellas y material de Studocu aún sin verificar.
- **Ayudantías:** videos y cuadernos de II PAO 2025 y PAE 2026.
- **PyWeekend:** qué es y sus ediciones recientes.

## Reglas de estilo del curso

Salen de la web y marcan lo que se espera al corregir. Todos los ejemplos de estas páginas las cumplen, salvo los marcados como «no recomendado».

- No usar `break`, `continue` ni `pass`.
- En `while`, evitar banderas y usar funciones booleanas.
- Las funciones no usan variables externas: todo llega por parámetro.
- Listas de un solo nivel.
- Diccionarios de un solo nivel; como máximo, una lista simple como valor.
- List comprehension solo si el estudiante entiende cómo funciona.
- En Pandas, `&` y `|` en lugar de `and` y `or`.
- Usar IA está permitido, pero hay que entender y verificar lo que genera.

## Para revisar antes de dictar

Puntos que no encajan entre sí o que conviene confirmar con la coordinación:

- [ ] **NumPy:** el sílabo le da a los arreglos n-dimensionales 10 horas, su mayor bloque; la web solo trabaja vectores 1D. Los exámenes revisados no lo preguntan, y las ayudantías casi no lo usan en II PAO 2025 y nada en PAE 2026. Las guías en PDF van sin NumPy.
- [ ] **Funciones de los exámenes:** sus hojas de referencia incluyen métodos que estas unidades no tratan, como `isalpha`, `setdefault` e `idxmax`. La lista completa está en «Exámenes y recursos desde 2023».
- [ ] **Depuración:** es un objetivo del sílabo y aparece en los exámenes, pero no tiene un tema propio.

- [ ] **`break` y `continue`:** el ejercicio intermedio de la Unidad 2 habla de «control de flujo con break/continue», y el tema 3.1 prohíbe usarlos.
- [ ] **Diccionarios anidados:** el ejercicio intermedio de la Unidad 4 los menciona, y el tema 4.1 limita el curso a un solo nivel.
- [ ] **Temas sin teoría:** el ejercicio avanzado de la Unidad 3 pide funciones recursivas, lambda y de orden superior, que no aparecen en los temas. El avanzado de la Unidad 1 pide slicing; aquí se añadió un ejemplo en el tema 1.4.
- [x] **Orden de las unidades:** decidido: las estructuras de control (Unidad 2) van antes que las funciones (Unidad 3). El sílabo de ESPOL las pone al revés, pero así nada se usa antes de explicarlo.
- [ ] **Enlaces de ejercicios:** en las Unidades 1 a 4, los tres niveles comparten enlace, y además las Unidades 1 y 2 usan el mismo cuaderno, y las 3 y 4 también. Hay que confirmar que contienen esos ejercicios: estos cuadernos de Colab no se abrieron al preparar este material.
- [ ] **Vibe coding:** la web lo presenta como calidad del prompt, y el término suele referirse a programar con IA casi sin leer el código. El tema 2.7 explica ambas cosas.
- [ ] **Instalación de Python:** al quitar la introducción, ninguna unidad explica cómo instalar Python ni cómo ejecutar un programa. Hay que decidir si se usa Google Colab desde el primer día o si se cubre aparte.
- [ ] **Vigencia:** la web muestra II-PAO 2025. Confirmar que temario y reglas siguen vigentes en tu periodo.

## Recursos por añadir

- [ ] Ponderación de notas: el sílabo no la indica.
- [ ] Calendario del periodo y reparto de clases por unidad.
- [ ] Cuadernos de ejercicios y rúbricas.
- [ ] Exámenes que aún faltan, como el segundo parcial de 2023-2T y 2024, 2025-2S, y más soluciones.
- [ ] Permiso de John Carreño para reutilizar sus ejercicios.
