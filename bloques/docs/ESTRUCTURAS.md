# Bloque «Estructura de datos»

Dibuja estructuras de datos a partir de un texto sencillo, al estilo de las herramientas
docentes (VisuAlgo, el visor de árboles de LeetCode, Graphviz o Mermaid), pero dentro
de la página y con el aspecto de Bloques.

## Edición visual

No hace falta escribir código: se hace clic en un elemento del dibujo y aparece una barra
con sus acciones y los colores de resaltado; arriba, un campo añade elementos.

| Tipo | Clic en un elemento | Barra superior |
|---|---|---|
| Arreglo | editar, insertar antes/después, mover ← →, poner o quitar un puntero, eliminar | añadir valores |
| Lista enlazada | editar, insertar antes/después, eliminar | al final · al inicio |
| Pila / Cola | editar, eliminar | apilar · desapilar / encolar · desencolar |
| Matriz | editar, fila debajo, columna, quitar fila o columna | + fila · + columna |
| Árbol binario | editar, + hijo izquierdo, + hijo derecho, intercambiar hijos, eliminar (con sus hijos) | raíz (si está vacío) |
| ABB | cambiar valor, eliminar (borrado de libro: el sucesor inorden ocupa su lugar) | insertar |
| Montículo | eliminar (el último ocupa su lugar y se reordena) | insertar · extraer raíz |
| Árbol | editar, + hijo, + hermano, eliminar | raíz (si está vacío) |
| Trie | eliminar la palabra o las que empiezan por ese prefijo | añadir palabras |
| Grafo | vértice: renombrar, **conectar con…** (clic en el destino), eliminar · arista: peso, invertir, dirigida/no dirigida, eliminar | añadir vértice |
| Tabla hash | editar `clave: valor`, eliminar | añadir |

Doble clic edita, <kbd>Supr</kbd> elimina y <kbd>Esc</kbd> deselecciona. Cada acción
reescribe el texto (se conservan los comentarios del principio), así que el panel
«Texto» siempre refleja el dibujo y un Ctrl+Z deshace la acción entera. Los árboles se
escriben en el formato «padre: hijos» siempre que los nombres no se repitan; si se
repiten, el binario usa el orden por niveles y el general, la sangría. El ABB y el
montículo se escriben como la secuencia que, insertada en orden, reproduce exactamente
el resultado (preorden del ABB; el propio arreglo del montículo).

## Tipos y sintaxis

| Tipo | Texto | Notas |
|---|---|---|
| Arreglo | `[3, 8, *12, 17]` y, en otra línea, `i=0 j=3` | Índices debajo; punteros con flecha encima; se parte en filas si no cabe |
| Matriz | una fila por línea, o `[[1,2],[3,4]]` | Índices de fila y columna; filas incompletas con huecos punteados |
| Lista enlazada | `12 -> 7 -> 25` | Simple, doble (`<->` o el selector) o circular; «cabeza», «cola» y `null` |
| Pila | `5, 12, 8, 21` (de abajo arriba) | Recipiente en U y «cima» |
| Cola | `Ana, Luis, Marta` (del frente al final) | Tubo con «frente», «final», «entra» y «sale» |
| Árbol binario | `1: 2, 3` · `2: _, 4` (padre: izquierdo, derecho) o `[1, 2, 3, null, 4]` | `_` deja vacío un lado; el hijo ausente reserva su hueco; se avisa de ciclos, varios padres o varias raíces |
| ABB | `50 30 70 20 40` | Inserción en orden; los duplicados se ignoran con aviso |
| Montículo | `15 3 17 10 84` | Mínimo o máximo por inserción (*sift-up*); se muestra también como arreglo |
| Árbol | `Inicio: Productos, Blog` (padre: hijos) o un nodo por línea con sangría | Admite viñetas `-` y varias raíces |
| Trie | una palabra por línea | Fin de palabra con doble anillo; hijos en orden alfabético |
| Grafo | `A -> B(4), C` (vecinos dirigidos), `A: B, C` o `A - B` (no dirigidos), `A <-> B`, `A <- B` | Peso entre paréntesis o tras `:`; ida y vuelta con dos curvas; bucles |
| Tabla hash | `clave: valor` | Encadenamiento; número de cubetas ajustable; claves enteras con `k mod n` |

`*`, `+` y `!` delante de un valor lo resaltan en azul, verde o rojo (y una arista del
grafo, al final de la línea). Las líneas que empiezan por `#` son comentarios. Al cambiar
de tipo se conservan los valores, así que la misma lista sirve como arreglo, pila, cola,
ABB o montículo.

## Implementación

- `src/ds/model.ts`: intérprete del texto (errores con número de línea y avisos),
  construcción del ABB, del montículo, del trie y de la tabla hash, y recorridos
  (preorden, inorden, postorden y por niveles).
- `src/ds/layout.ts`: árboles ordenados por contornos (idea de Reingold–Tilford: cada
  subárbol conserva su forma y los hermanos se acercan hasta quedar a una distancia fija
  en todos los niveles; el padre se centra sobre sus hijos) y grafos por fuerzas
  (Fruchterman–Reingold) con arranque en círculo, de modo que el dibujo es determinista.
- `src/ds/render.ts`: un único SVG para la pantalla, PNG, SVG y PDF. Paletas propias
  para claro y oscuro; el texto resaltado usa una tinta con contraste ≥ 5,8:1 sobre su
  relleno, y el texto secundario la tinta secundaria de la app. Todo el texto del usuario
  se escapa.
- `src/ds/edit.ts`: acciones de la edición visual por tipo y elemento, y escritura del
  modelo de vuelta a texto.
- `src/ui/ds/DataStructureBlock.tsx`: barra con el tipo y sus opciones, vista, editor
  (Tab sangra, Esc cierra, doble clic sobre el dibujo lo abre), exportación. El último
  dibujo correcto se mantiene mientras el texto tiene errores.
- PDF: figura vectorial a su tamaño natural (`svg-figure` en `lib.typ`), centrada.
- Markdown: bloque de código ```` ```estructura-<tipo> ```` con el texto.

## Verificación

- `src/core/__tests__/ds.test.ts` (14 pruebas): intérprete, ABB (inorden ordenado),
  propiedad del montículo mínimo y máximo, trie, grafo (dirección, pesos, guiones en
  etiquetas, errores), tabla hash, límites, nodos sin solapes y padres centrados, hijo
  único a su lado, grafo determinista, los 12 ejemplos en claro y oscuro sin valores
  inválidos, y escape del texto.
- `src/core/__tests__/ds-edit.test.ts` (14 pruebas): cada acción de cada tipo, punteros
  que se desplazan, borrado de ABB con dos hijos, extracción del montículo, grafos
  (conectar, renombrar, invertir, eliminar), y una prueba que aplica todas las acciones
  disponibles sobre todos los elementos de los 12 ejemplos y exige un texto válido.
- `scripts/e2e-ds.mjs` (27/27 en Chromium) y la prueba de escritorio (WebKitGTK).
