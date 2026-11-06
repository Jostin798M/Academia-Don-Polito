# Sílabo y programa

Programa detallado del curso, tema por tema, y su relación con el sílabo oficial de la materia.

> **Documento oficial:** el sílabo CCPG1043, emitido el 4 de noviembre de 2026, no se modifica aquí. Este programa desarrolla sus contenidos en 16 temas, en el orden de las diapositivas.

---

## Datos generales

- **Materia:** Fundamentos de Programación, CCPG1043. Obligatoria y sin prerrequisitos.
- **Créditos:** 5,8 ECTS.
- **Dedicación semanal:** 3 horas de docencia, 1 de prácticas y 5 de trabajo autónomo.
- **Duración:** 48 horas: 42 de clase en 16 temas y 6 de evaluación.
- **Lenguaje y lectura:** Python; Guido van Rossum, El Tutorial de Python 3.6.4.
- **Evaluación oficial:** exámenes, laboratorio o trabajo experimental, lecciones, proyectos y tareas. El sílabo no indica cuánto pesa cada uno.

## Descripción

Estrategias de resolución de problemas, lectura y escritura de programas, con énfasis en el diseño y análisis de algoritmos y en las herramientas de desarrollo y depuración.

## Objetivos

1. Aplicar métodos computacionales.
2. Usar herramientas para modelar e interpretar datos.
3. Aplicar algoritmos receta.
4. Usar un ambiente de desarrollo para escribir y depurar.
5. Modularizar programas.

## Resultados de aprendizaje

- Funcionar como miembro o líder de un equipo.
- Diseñar, implementar y evaluar una solución computacional.

## Resumen del programa

- **Tema 1. Tipos de datos:** Unidad 1 · Primer parcial · 2 h · 4 apartados · 3 ejercicios.
- **Tema 2. Variables:** Unidad 1 · Primer parcial · 2 h · 3 apartados · 3 ejercicios.
- **Tema 3. Conversiones entre datos:** Unidad 1 · Primer parcial · 2 h · 2 apartados · 3 ejercicios.
- **Tema 4. Strings y su manejo:** Unidad 1 · Primer parcial · 3 h · 4 apartados · 3 ejercicios.
- **Tema 5. Entradas con input:** Unidad 1 · Primer parcial · 2 h · 3 apartados · 6 ejercicios.
- **Tema 6. Estructuras condicionales:** Unidad 2 · Primer parcial · 2 h · 3 apartados · 3 ejercicios.
- **Tema 7. Condicionales avanzadas:** Unidad 2 · Primer parcial · 3 h · 4 apartados · 3 ejercicios.
- **Tema 8. Listas y tuplas:** Unidad 1 · Primer parcial · 3 h · 5 apartados · 11 ejercicios.
- **Tema 9. for y while: cuándo usar cada uno:** Unidad 2 · Primer parcial · 1 h · 3 apartados · 2 ejercicios.
- **Tema 10. Bucle for:** Unidad 2 · Primer parcial · 4 h · 8 apartados · 13 ejercicios.
- **Tema 11. Bucle while:** Unidad 2 · Primer parcial · 2 h · 4 apartados · 6 ejercicios.
- **Tema 12. Funciones:** Unidad 3 · Primer parcial · 4 h · 7 apartados · 17 ejercicios.
- **Tema 13. Diccionarios:** Unidad 4 · Segundo parcial · 2 h · 4 apartados · 4 ejercicios.
- **Tema 14. Bucles con diccionarios:** Unidad 4 · Segundo parcial · 3 h · 6 apartados · 13 ejercicios.
- **Tema 15. NumPy: vectores y matrices:** Unidad 5 · Segundo parcial · 3 h · 5 apartados · 3 ejercicios.
- **Tema 16. Pandas:** Unidad 5 · Segundo parcial · 4 h · 9 apartados · 16 ejercicios.

## Programa por temas

### Tema 1. Tipos de datos

**Primer parcial · Unidad 1 · 2 h.** Objetivo: reconocer y usar los tipos básicos.

- **1.1 Clasificación y tipos básicos:** Clasificación de tipos, int, float, str, bool, type(). Ejercicios: U1-21.
- **1.2 Números y operadores:** /, // y %, Potencia, Orden de operaciones. Ejercicios: U1-20.
- **1.3 Texto y valores booleanos:** Unir y repetir texto, len(), Inmutabilidad, True y False.
- **1.4 Mezclar tipos y reto de traza:** TypeError, int con float, Otros tipos. Ejercicios: U1-22.

**Tarea:** Cuentas de una compra, Repetir y medir texto.

### Tema 2. Variables

**Primer parcial · Unidad 1 · 2 h.** Objetivo: guardar datos con nombres claros.

- **2.1 Qué es una variable y cómo nombrarla:** Nombre y valor, Reglas para nombrar. Ejercicios: U1-01.
- **2.2 Asignar y actualizar:** = no compara, Reasignar, += y parientes, Asignación múltiple. Ejercicios: U1-23, U1-24.
- **2.3 Mostrar variables y errores típicos:** print con sep y end, Errores frecuentes.

**Tarea:** Contador de asistencia, Fecha con separadores.

### Tema 3. Conversiones entre datos

**Primer parcial · Unidad 1 · 2 h.** Objetivo: pasar un dato de un tipo a otro.

- **3.1 Conversión implícita y explícita:** int(), float(), str(), bool(), int() o round(), Conversiones que fallan. Ejercicios: U1-25, U1-26.
- **3.2 f-strings y formato:** f-strings, Formato :.2f, str() o f-string. Ejercicios: U1-27.

**Tarea:** Sumar textos numéricos, Nota con formato.

### Tema 4. Strings y su manejo

**Primer parcial · Unidad 1 · 3 h.** Objetivo: limpiar, buscar y cortar texto.

- **4.1 Función o método:** Función y método, Reconocer la sintaxis.
- **4.2 Métodos de texto:** strip, upper, lower, replace, count, Métodos is…, Encadenar métodos. Ejercicios: U1-03.
- **4.3 Posiciones y rebanadas:** Índices [i], Rebanadas [a:b:c]. Ejercicios: U1-28, U1-29.
- **4.4 Caracteres especiales y práctica:** Barra invertida.

**Tarea:** Normalizar un código, Recortar un archivo.

### Tema 5. Entradas con input

**Primer parcial · Unidad 1 · 2 h.** Objetivo: pedir datos y trabajar con ellos.

- **5.1 Pedir, convertir y limpiar:** input(), Siempre es texto, Limpiar la entrada. Ejercicios: U1-02, U1-14, U1-17.
- **5.2 Separar con split:** split(), Separadores. Ejercicios: U1-05, U1-06.
- **5.3 Errores típicos y práctica:** Errores con la entrada. Ejercicios: U1-10.

**Tarea:** Recibo de cafetería, Separar una hora.

### Tema 6. Estructuras condicionales

**Primer parcial · Unidad 2 · 2 h.** Objetivo: hacer que el programa decida.

- **6.1 Comparar y combinar condiciones:** Comparaciones, and, or, not, Tabla de verdad.
- **6.2 if, elif y else:** if / elif / else, Indentación. Ejercicios: U2-22.
- **6.3 El orden importa:** Orden de condiciones, Varios if o elif. Ejercicios: U2-01, U2-23.

**Tarea:** Tarifa de bus, Clasificar una temperatura.

### Tema 7. Condicionales avanzadas

**Primer parcial · Unidad 2 · 3 h.** Objetivo: escribir decisiones robustas.

- **7.1 Condiciones útiles y casos especiales:** Condiciones con métodos, Decimales y mayúsculas, Entrada vacía.
- **7.2 Validar antes de actuar:** Validar la entrada, Cortocircuito. Ejercicios: U2-24.
- **7.3 if anidados:** Aplanar con and, Cuándo anidar.
- **7.4 Ternario y match:** Operador ternario, match. Ejercicios: U2-13, U2-25.

**Tarea:** Edad válida, Menú de cafetería.

### Tema 8. Listas y tuplas

**Primer parcial · Unidad 1 · 3 h.** Objetivo: guardar y manipular varios datos.

- **8.1 Definir y modificar listas:** Listas, append, remove, pop, insert, sort y sorted, Copiar, sum, max, min. Ejercicios: U1-04, U1-15, U1-12.
- **8.2 split, join y buscar:** join(), in, index, count. Ejercicios: U1-07, U1-18, U1-19, U1-11, U1-16.
- **8.3 Tuplas:** Tuplas, Cadena, lista y tupla.
- **8.4 Valores aleatorios:** import, random. Ejercicios: U1-09.
- **8.5 Repaso con traza y depuración:** Traza de código, Corregir errores. Ejercicios: U1-08, U1-13.

**Tarea:** Correo institucional, Agenda de pendientes, Placa vehicular.

### Tema 9. for y while: cuándo usar cada uno

**Primer parcial · Unidad 2 · 1 h.** Objetivo: elegir el bucle adecuado.

- **9.1 Por qué repetir:** Anatomía de for y while, Comparación.
- **9.2 El mismo problema con cada bucle:** Contar, Pedir hasta FIN, Buscar y parar. Ejercicios: U2-26.
- **9.3 Cómo elegir el bucle:** Escenarios, Tres preguntas, Riesgos. Ejercicios: U2-27.

**Tarea:** Tabla con los dos bucles, Ahorro semanal.

### Tema 10. Bucle for

**Primer parcial · Unidad 2 · 4 h.** Objetivo: recorrer cualquier colección.

- **10.1 Cómo funciona for:** Bucle for, Listas, cadenas y tuplas.
- **10.2 range:** range(), Tablas y saltos. Ejercicios: U2-03, U2-15.
- **10.3 Elemento, índice o ambos:** Recorrer por índice, enumerate(). Ejercicios: U2-16, U2-17.
- **10.4 Patrones y traza vuelta por vuelta:** Acumular, contar, filtrar, Traza. Ejercicios: U2-02, U2-07.
- **10.5 Anidar:** for y if anidados. Ejercicios: U2-18, U2-20, U2-21.
- **10.6 Mayor y menor:** Buscar el mayor. Ejercicios: U2-05, U2-11.
- **10.7 Listas sin repetidos:** Revisar antes de agregar. Ejercicios: U2-06.
- **10.8 List comprehension:** Comprensiones. Ejercicios: U2-09.

**Tarea:** Promedio sin extremos, Control de asistencia.

### Tema 11. Bucle while

**Primer parcial · Unidad 2 · 2 h.** Objetivo: repetir hasta que se cumpla una meta.

- **11.1 Tres partes y validar:** Bucle while, Inicializar, comparar, actualizar. Ejercicios: U2-10.
- **11.2 Centinela y menú:** Valor centinela, Menú. Ejercicios: U2-04.
- **11.3 Terminar sin break:** Condición de salida. Ejercicios: U2-12, U2-19.
- **11.4 Bucle infinito y repaso:** Bucle infinito, Corregir errores. Ejercicios: U2-08, U2-14.

**Tarea:** Cajero automático, Promedio hasta FIN.

### Tema 12. Funciones

**Primer parcial · Unidad 3 · 4 h.** Objetivo: escribir funciones reutilizables.

- **12.1 Anatomía de una función:** Funciones (def), Parámetro y argumento.
- **12.2 print o return:** return, print o return. Ejercicios: U3-01, U3-02, U3-07.
- **12.3 Parámetros y formas de llamar:** Valores por defecto, Por posición o por nombre. Ejercicios: U3-03.
- **12.4 Varios valores y reutilizar:** Devolver una tupla, Funciones que usan funciones, Funciones con bucles. Ejercicios: U3-05, U3-06, U3-10, U3-11, U3-12, U3-14, U3-15, U3-16, U3-17.
- **12.5 Variables locales:** Scope, Sin variables externas. Ejercicios: U3-08.
- **12.6 Funciones booleanas:** Funciones booleanas, Condiciones con nombre. Ejercicios: U3-04.
- **12.7 Buenas prácticas e IA:** Buenas prácticas, Uso de IA, Vibe coding. Ejercicios: U3-09, U3-13.

**Tarea:** Convertir temperaturas, Contar letras y dígitos, Índice de masa corporal, Palabras capicúa.

### Tema 13. Diccionarios

**Segundo parcial · Unidad 4 · 2 h.** Objetivo: guardar datos con nombre.

- **13.1 Lista o diccionario:** Diccionarios, Claves únicas.
- **13.2 Consultar:** [clave], get, in. Ejercicios: U4-03.
- **13.3 Modificar y métodos:** Agregar y cambiar, del y pop, keys, values, items. Ejercicios: U4-04, U4-14.
- **13.4 Crear y copiar:** Con input, dict y zip, Copiar. Ejercicios: U4-17.

**Tarea:** Total del carrito, Actualizar precios.

### Tema 14. Bucles con diccionarios

**Segundo parcial · Unidad 4 · 3 h.** Objetivo: recorrer y construir diccionarios.

- **14.1 Recorrer:** Claves, valores y pares, No modificar al recorrer. Ejercicios: U4-01, U4-09.
- **14.2 Contar frecuencias:** Contar frecuencias. Ejercicios: U4-02, U4-11.
- **14.3 El mayor y listas como valor:** Clave del mayor valor, Listas como valor. Ejercicios: U4-15, U4-16.
- **14.4 Desde texto y listas paralelas:** Texto a diccionario, Listas paralelas. Ejercicios: U4-05, U4-06.
- **14.5 Filtrar y transformar:** Filtrar, Transformar. Ejercicios: U4-07, U4-12.
- **14.6 Invertir y repaso:** Invertir, Valores repetidos. Ejercicios: U4-10, U4-08, U4-13.

**Tarea:** Frecuencia de palabras, Agrupar por inicial, Mejor vendedor.

### Tema 15. NumPy: vectores y matrices

**Segundo parcial · Unidad 5 · 3 h.** Objetivo: operar con vectores y matrices.

- **15.1 Lista o arreglo:** Arreglos, Crear arreglos, Estadísticas. Ejercicios: U5-17.
- **15.2 Operar y filtrar:** Elemento a elemento, Filtrar con condiciones. Ejercicios: U5-18.
- **15.3 Matrices:** Filas y columnas, [fila, columna].
- **15.4 Resúmenes por eje:** axis=0 y axis=1. Ejercicios: U5-19.
- **15.5 Operar y transformar matrices:** Celda por celda, Transponer, Reorganizar.

**Tarea:** Ventas con arreglos, Matriz de notas.

### Tema 16. Pandas

**Segundo parcial · Unidad 5 · 4 h.** Objetivo: analizar una tabla de datos.

- **16.1 Series y DataFrame:** Series, DataFrame, Índice y forma. Ejercicios: U5-01.
- **16.2 Seleccionar con loc e iloc:** loc, iloc. Ejercicios: U5-02, U5-14, U5-15.
- **16.3 Columnas calculadas:** Columnas nuevas. Ejercicios: U5-03.
- **16.4 Mirar y describir la tabla:** head e info, describe. Ejercicios: U5-04.
- **16.5 Archivos CSV:** to_csv, read_csv. Ejercicios: U5-10.
- **16.6 Filtros:** Filtros booleanos, &, | y ~. Ejercicios: U5-05, U5-12.
- **16.7 Reemplazar con mask:** mask. Ejercicios: U5-09.
- **16.8 Ordenar y contar:** sort_values, value_counts. Ejercicios: U5-07, U5-16.
- **16.9 Agrupar y repaso:** groupby. Ejercicios: U5-06, U5-11, U5-08, U5-13.

**Tarea:** Productos por reponer, Valor del inventario, Valor por categoría, Pedido a proveedor.

## Relación con el sílabo oficial

El sílabo reparte 48 horas y no detalla subtemas. El reparto por tema es una propuesta que hay que ajustar al calendario real.

- **Actividades de evaluación · 6 h oficiales:** parciales y simulacros, 6 h.
- **Introducción a la programación · 2 h oficiales:** no tiene tema propio.
- **Variables y tipos de datos, con cadenas y listas · 6 h oficiales:** Temas 1 a 5 y 8, 14 h.
- **Estructuras de control · 4 h oficiales:** Temas 6, 7, 9, 10 y 11, 12 h.
- **Funciones · 6 h oficiales:** Tema 12, 4 h.
- **Colecciones · 6 h oficiales:** tuplas del Tema 8 y Temas 13 y 14, 5 h más las tuplas.
- **Arreglos n-dimensionales · 10 h oficiales:** Tema 15, 3 h.
- **Archivos de entrada y salida · 4 h oficiales:** archivos CSV, dentro del Tema 16.
- **Procesamiento de datos · 4 h oficiales:** Tema 16, 4 h.

**Diferencias con el orden oficial:** las estructuras de control van antes que las funciones, para no usar nada sin haberlo explicado. Las listas van después de las condicionales y justo antes de los bucles que las recorren.

## Diferencias que hay que resolver

- [ ] **Arreglos:** es el tema con más horas del sílabo (10 h) y aquí tiene 3. Los exámenes revisados no preguntan NumPy, y en las ayudantías solo aparece una vez en II PAO 2025 y nunca en PAE 2026.
- [ ] **Archivos:** falta confirmar si basta con CSV en Pandas o también se espera `open`.
- [ ] **Colecciones:** el sílabo no aclara si incluye conjuntos además de tuplas y diccionarios. Aquí los conjuntos solo se mencionan al clasificar los tipos de datos.
- [ ] **Depuración y entorno:** son un objetivo del sílabo, y no hay un tema dedicado. Se practican en los ejercicios «Corregir un programa».
- [ ] **Introducción:** el sílabo le asigna 2 horas. Decidir si se dictan.
- [ ] **Ponderación:** pedir a la coordinación el peso de cada componente de la nota.

## Referencia histórica: CCPG1001 (2016)

> El PDF se creó el 10 de junio de 2016, antes del límite de 2023. Se incluye porque lo entregaste, pero no debe usarse para planificar. Los exámenes de 2023 en adelante ya usan los códigos CCPG1043 y CCPG1801.

Responsables: Carmen Karina Vaca Ruiz (coordinadora) y Rafael Bonilla (colaborador). Sus 48 horas se reparten así: Introducción 2 h, Variables 3 h, Control 4 h, Listas 6 h, Arreglos de N dimensiones 12 h, Funciones 6 h, Colecciones 4 h, Archivos 4 h y Procesamiento de datos 7 h.
