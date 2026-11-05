# Exportación a PDF de calidad editorial

## 1. Petición original

> "La exportación a PDF de Notion siempre sale mal centrada o con algún problema que
> hace que se vea fea. Haz un sistema que adapte el archivo a un PDF más bonito y
> ordenado, que respete las limitaciones de los bloques y que salga lo más limpio y
> pulcro posible."

## 2. Petición reformulada

**Bloques debe convertir una página (y opcionalmente sus subpáginas) en un documento
paginado con la calidad de un documento maquetado, no en una captura impresa de la
web.** El PDF debe:

1. **Maquetarse para papel, no para la pantalla.** El ancho del contenido, los márgenes,
   el interlineado y los tamaños de letra se calculan para el formato elegido (A4,
   Carta, A5) y no heredan el lienzo infinito de la web. El contenido queda centrado
   y alineado a una retícula regular en todas las páginas.
2. **Respetar la naturaleza de cada bloque al paginar.** Un bloque que no debe partirse
   (imagen, ecuación, fila de tabla, llamada corta, tarjeta) nunca se corta. Un bloque
   que puede ser largo (párrafo, código, tabla, lista, llamada larga) se divide de forma
   limpia. Un título nunca queda solo al pie de una página.
3. **Adaptar lo que no cabe en lugar de recortarlo.** Las tablas anchas, las imágenes
   grandes y las líneas de código largas se reorganizan (ajuste de columnas, página
   apaisada, reducción controlada, ajuste de línea) para que nada se salga del margen.
4. **Mostrar todo el contenido que el lector necesita.** Los desplegables se expanden,
   las bases de datos muestran sus filas (no solo la cabecera de la vista) y las
   menciones y enlaces siguen siendo clicables.
5. **Tener calidad tipográfica.** Guionado y justificación por idioma, control de
   viudas y huérfanas, jerarquía de títulos coherente, código con resaltado, ecuaciones
   matemáticas reales, emoji en color, texto seleccionable y marcadores de PDF.
6. **Salir igual en web, Windows, macOS y Linux.** El resultado no puede depender del
   motor de impresión del navegador ni del diálogo de impresión del sistema.
7. **Funcionar sin conexión y sin servidor**, como el resto de Bloques.
8. **Dejar al usuario decidir y ver el resultado** antes de guardar, mediante una vista
   previa con opciones.

## 3. Diagnóstico: por qué el PDF de Notion se ve mal

| Síntoma | Causa | Cómo lo evita Bloques |
|---|---|---|
| Contenido descentrado o con márgenes raros | Se imprime el diseño web (lienzo infinito, ancho fijo de 708 px, gutter del asa) y el navegador lo encaja como puede en el papel | Maquetación propia en unidades de papel con márgenes simétricos |
| Grandes huecos en blanco | Un bloque que no cabe se pasa entero a la página siguiente; las tablas y BD empiezan siempre en página nueva | Partición por tipo de bloque: solo son atómicos los bloques que deben serlo |
| Tablas anchas cortadas por la derecha | Las columnas tienen ancho de pantalla | Ajuste automático de columnas, apaisado o reducción con mínimo legible |
| Vistas enlazadas que solo muestran la cabecera | La vista se renderiza de forma diferida en la web | Se consultan los datos con los filtros y el orden de la vista |
| Desplegables vacíos | Se imprime el estado cerrado | Se expanden siempre (opción) |
| Títulos huérfanos al pie de página | No hay regla de "mantener con el siguiente" | Los títulos se pegan al bloque siguiente |
| Código cortado a la derecha | `white-space: pre` sin ajuste | Ajuste de línea con indicador de continuación |
| Resultado distinto según el navegador | Cada motor de impresión pagina distinto | Un único motor de maquetación, igual en todas las plataformas |

Fuentes: [ClonePartner: errores de exportación y saltos de página](https://clonepartner.com/blog/fix-notion-export-errors-and-pdf-page-breaks/),
[Wisechecker: saltos de página en el PDF de Notion](https://wisechecker.com/notion-export-to-pdf-page-break-behavior-explained/),
[Guía de exportación de ClonePartner](https://clonepartner.com/blog/definitive-guide-notion-data-export-api-pdf-html/),
[Matthias Frank: exportar desde Notion](https://matthiasfrank.de/en/export-from-notion/),
[TheBricks](https://thebricks.com/resources/how-to-export-notion-page-as-pdf) y la
extensión [Notion PDF Page Break Exporter](https://chromewebstore.google.com/detail/ekbkaoeiehneegjoahcecjmdcadmcdbb).
Son blogs de terceros: describen el comportamiento observado, no la implementación
interna de Notion.

## 4. Elección de tecnología

| Opción | Ventajas | Inconvenientes | Veredicto |
|---|---|---|---|
| CSS de impresión nativo (`@page`, `break-inside`) | Sin dependencias. Chrome 131+ ya admite cajas de margen y números de página ([Chrome](https://developer.chrome.com/blog/print-margins)) | WebKit (Tauri en macOS y Linux) no admite las cajas de margen; cada motor pagina distinto; depende del diálogo de impresión | Solo como alternativa de emergencia |
| [Paged.js](https://pagedjs.org) (polyfill de CSS Paged Media) | Estándar CSS, números de página, índices | Sin publicaciones desde 2024 (0.4.3); sigue dependiendo de la impresión del navegador | Descartado |
| [Vivliostyle](https://docs.vivliostyle.org/en/reference/supported-css-features/) (2.45, activo) | CSS Paged Media muy completo | Igual que el anterior: el PDF final lo hace el diálogo de impresión | Alternativa razonable |
| pdfmake / react-pdf | PDF directo en JS | Maquetación manual, tipografía pobre (sin guionado real ni justificación de calidad) | Descartado |
| Servidor (WeasyPrint, Chromium sin interfaz) | Muy buena calidad | Rompe *local-first* y el uso sin conexión | Descartado |
| **[Typst](https://typst.app) en WebAssembly ([typst.ts](https://github.com/Myriad-Dreamin/typst.ts) 0.7, junio de 2026)** | Motor de maquetación tipográfica moderno: guionado por idioma, justificación, tablas que se parten con cabecera repetida, títulos pegados al siguiente bloque, encabezados y pies con número de página, marcadores, enlaces y metadatos. Genera el PDF directamente, sin diálogo de impresión, y da el mismo resultado byte a byte en todas las plataformas | El compilador pesa unos 10 MB comprimido (se carga solo al exportar y queda en caché); hay que incluir fuentes; las ecuaciones LaTeX necesitan conversión | **Elegido** |

### Prueba de viabilidad (realizada)

Compilación en el navegador (Chromium) de un documento con título, emoji, guionado en
español, llamada, código, ecuación y una tabla de 45 filas:

- PDF A4 de 2 páginas en **559 ms**, con texto seleccionable y metadatos.
- Guionado correcto en español, justificación, emoji en color y resaltado de código.
- La tabla se partió entre páginas **repitiendo la cabecera**; numeración "1 / 2" y
  encabezado de página a partir de la segunda.
- **Problema detectado:** la ecuación salió vacía, porque no había fuente matemática y
  la sintaxis de Typst no es LaTeX. Solución prevista: convertir cada ecuación a SVG
  con MathJax (fiel a LaTeX) e insertarla como imagen vectorial, y añadir la fuente
  New Computer Modern Math para la matemática nativa.

## 5. Arquitectura

```
Página (bloques)
   │  1. Recolector: recorre el árbol, expande desplegables, resuelve menciones,
   │     consulta las BD con los filtros y el orden de la vista, sigue subpáginas.
   ▼
PrintDoc (representación intermedia, independiente del motor)
   │  2. Planificador: decide la estrategia de cada bloque (atómico, divisible,
   │     pegado al siguiente) y adapta tablas e imágenes al ancho útil.
   ▼
Generador Typst (código fuente con escapado estricto) + recursos
   │  imágenes → sistema de archivos virtual · ecuaciones → SVG (MathJax)
   ▼
Compilador typst.ts en un Web Worker (no congela la interfaz)
   ├─► Vista previa (páginas renderizadas) con las opciones en vivo
   └─► PDF → descarga (web) o diálogo nativo de guardado (escritorio)
```

Los recursos (compilador, fuentes y MathJax) se cargan solo la primera vez que se
exporta y el service worker los guarda para el uso sin conexión. En escritorio vienen
incluidos en la app.

## 6. Reglas de maquetación por bloque

| Bloque | Regla |
|---|---|
| Título de página | Bloque de portada: icono, título y propiedades (si es una fila de BD), separado por una línea fina |
| H1, H2, H3 | Pegados al bloque siguiente; espacio superior proporcional al nivel; marcador de PDF |
| Párrafo | Divisible; sin viudas ni huérfanas; justificación opcional |
| Listas y tareas | Divisibles entre elementos; cada elemento con su sangría; casillas dibujadas ☐ ☑ |
| Desplegable | Se imprime expandido, con un triángulo ▸ como marca |
| Cita | Barra lateral continua aunque se parta |
| Llamada | Atómica si mide menos de un tercio de página; si no, divisible con el fondo continuo |
| Código | Divisible; ajuste de línea con marca de continuación ↪; resaltado; fondo suave |
| Ecuación | Atómica, centrada, vectorial |
| Imagen | Atómica; se reduce para caber en el ancho y el alto útiles sin deformarse |
| Divisor | Línea fina; opcionalmente actúa como salto de página |
| BD (tabla) | Cabecera repetida en cada página; filas atómicas; columnas ajustadas al contenido. Con más columnas de las que caben: página apaisada para esa tabla, y si aun así no caben, letra reducida hasta 7 pt como mínimo o conversión a fichas |
| BD (tablero, galería, lista, calendario) | Se imprime como tabla agrupada o como fichas, según la vista |
| Marcador web, vídeo | Tarjeta con título y URL clicable (el vídeo no se puede incrustar) |
| Subpágina / enlace | Enlace clicable; con "incluir subpáginas", cada subpágina se añade como capítulo |
| Tabla de contenidos | Índice real con números de página |
| Colores de texto y fondo | Se conservan; el modo "ahorro de tinta" los suaviza |

## 7. Opciones del diálogo de exportación

- **Papel:** A4, Carta, Legal o A5; vertical o apaisado.
- **Márgenes:** estrechos, normales o amplios.
- **Tipografía:** la de la página (sin serifa, con serifa o mono) y escala del texto (90–120 %).
- **Contenido:** portada con icono y título, propiedades de la fila, índice al
  principio, expandir desplegables, incluir subpáginas y usar los divisores como saltos
  de página.
- **Página:** encabezado con el título, pie con "página X de Y", fecha de exportación.
- **Estilo:** texto justificado, ahorro de tinta y fondos de color.
- **Vista previa** en vivo de todas las páginas, y botón Guardar PDF.

## 8. Criterios de aceptación (comprobables automáticamente)

1. Ningún texto queda fuera de los márgenes: se comprueba con las coordenadas de
   `pdftotext -bbox`.
2. Ningún título es el último elemento de una página.
3. Las tablas de varias páginas repiten la cabecera.
4. Ninguna imagen ni ecuación aparece partida.
5. Una BD de 12 columnas se exporta sin recortes.
6. El mismo documento produce el mismo PDF en web y en escritorio.
7. Los desplegables cerrados aparecen expandidos.
8. Los enlaces, menciones y la tabla de contenidos son clicables, y el PDF tiene
   marcadores con la jerarquía de títulos.
9. Funciona sin conexión tras la primera carga.
10. Una página de 200 bloques se exporta en menos de 3 s en un portátil normal, sin
    congelar la interfaz.

## 9. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Peso de la descarga (unos 12 MB entre compilador y fuentes) | Carga diferida solo al exportar, caché del service worker e inclusión en el paquete de escritorio |
| Inyección de sintaxis Typst desde el texto del usuario | Todo el texto pasa por un escapado estricto; nunca se genera código a partir de cadenas sin escapar |
| Fuente de emoji muy pesada (Noto Color Emoji ≈ 10 MB) | Usar Twemoji en formato COLR (≈ 1,5 MB) si Typst lo dibuja bien; si no, cargar el emoji solo cuando el documento lo contenga |
| LaTeX no compatible con MathJax | Mostrar la expresión en monoespaciada como respaldo |
| Imágenes remotas sin conexión o bloqueadas por CORS | Descargarlas antes de compilar; si falla, un recuadro con la URL |
| Typst cambia entre versiones | Versión fijada y pruebas visuales de referencia |

## 10. Implementación

| Pieza | Archivo |
|---|---|
| Opciones y tamaños de papel | `src/pdf/options.ts` |
| Generador bloques → Typst (modo código, escapado estricto, estrategia de tablas) | `src/pdf/generate.ts` |
| Biblioteca de maquetación (una función por bloque, reglas de paginación) | `src/pdf/lib.typ` |
| Worker: typst.ts 0.7 (Typst 0.13), fuentes, MathJax 3 (LaTeX → SVG) | `src/pdf/worker.ts`, `src/pdf/protocol.ts` |
| Cliente: precarga con progreso, imágenes (WebP/AVIF → PNG), compilación | `src/pdf/client.ts` |
| Vista previa con PDF.js 6 (el propio PDF final) | `src/pdf/preview.ts` |
| Diálogo e indicador de precarga | `src/ui/PdfExport.tsx` |
| Guardado nativo binario (IPC sin JSON) | `write_binary_file` en `src-tauri/src/lib.rs` |
| Fuentes incluidas (OFL / CC BY) | `public/pdf/fonts/` (ver `LICENCIAS.md`) |

**Precarga.** En lugar de una pantalla de carga que bloquee el arranque, el motor se
descarga e inicializa en segundo plano 1,5 s después de abrir la app (cuando el
navegador está desocupado), con un indicador de progreso en la barra lateral. El
service worker lo guarda para el uso sin conexión; en escritorio los archivos vienen
dentro del instalador y no se descarga nada. Al abrir el menú de página se vuelve a
pedir (sin coste si ya está listo). Se puede desactivar en Ajustes › Datos.

Peso de la primera descarga en web: compilador 10,9 MB (comprimido), fuentes 6,6 MB,
MathJax 1,9 MB y PDF.js 1,3 MB.

**Cambio respecto al plan.** La vista previa iba a usar el renderizador SVG de typst.ts,
pero ese renderizador omite los emoji en color e incrusta un `<script>`. Se sustituyó
por PDF.js dibujando el PDF final: la vista previa es exactamente lo que se guarda, y
"Guardar" reutiliza ese PDF sin recompilar.

## 11. Verificación

| Prueba | Resultado |
|---|---|
| Tests del generador (escapado frente a inyección, arrays de un elemento, desplegables, listas, ecuaciones e imágenes, estrategia de tablas, subpáginas con enlaces internos) | 6/6 (23/23 en total) |
| `scripts/pdf-acceptance.mjs` sobre PDF reales: márgenes con `pdftotext -bbox`, títulos huérfanos, cabecera repetida, 40 filas sin partir, 12 columnas, desplegables, texto con sintaxis Typst literal, enlaces, marcadores, metadatos, índice | 14/14 |
| E2E web: precarga con indicador, diálogo, vista previa, cambio de opción, descarga de un PDF válido | 34/34 en total |
| E2E escritorio (WebKitGTK): vista previa del PDF en el WebView nativo (649 ms) y guardado binario con una ruta con acentos | 11/11 en total |
| Página de estrés (≈ 30 bloques, BD de 40 filas × 12 columnas, imágenes, ecuaciones) | 7 páginas en 0,6 s |

Hallazgos corregidos durante la verificación: errores de tipos de Typst (`none in dict`,
longitud × longitud), título de tabla apaisada separado de su tabla, columnas cortas que
se partían, justificación dentro de las celdas y en los títulos, y fichas en una sola
columna que desperdiciaban páginas.

Notas:
- La puntuación final puede sobresalir hasta 4 pt del margen: es la alineación óptica
  de márgenes de Typst (un recurso tipográfico deliberado), no un desbordamiento.
- Una tabla demasiado ancha pasa a una página apaisada propia, lo que puede dejar la
  página vertical anterior más corta.

No verificado: el diálogo de guardado nativo en sí (no se puede automatizar; el comando
que escribe el archivo sí está probado), que web y escritorio produzcan PDF idénticos
byte a byte (las fechas de creación difieren), y el comportamiento en WebView2
(Windows) y WKWebView (macOS).
