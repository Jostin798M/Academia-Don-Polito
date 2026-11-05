# Bloques

Espacio de trabajo de bloques *local-first* (notas, documentos y bases de datos) para
**web**, **Windows**, **macOS** y **Linux**. Implementa con código propio el modelo de
datos que Notion ha descrito públicamente: todo es un bloque, los cambios son
operaciones dentro de transacciones y el cliente guarda una caché local en SQLite.

El análisis completo de Notion (arquitectura, modelo de datos, sincronización, modo
offline, inventario funcional y decisiones de diseño) está en
[`docs/ANALISIS.md`](docs/ANALISIS.md).

> Es un clon de sala limpia: no contiene código, recursos, iconos ni marca de Notion.

## Funciones

**Editor de bloques**
- Texto, encabezados H1–H3 (también desplegables), viñetas, lista numerada (1. / a. / i.
  según el nivel), tareas, desplegables, citas, llamadas con icono, divisor, código con
  resaltado de 30 lenguajes y pseudocódigo (estilo PSeInt o en inglés, también en el
  PDF), ecuaciones KaTeX (en bloque y en línea con `$$…$$`; `a/b` se dibuja como
  fracción; botón «∑ Símbolos» con letras griegas, operadores, conjuntos, cálculo, flechas
  y plantillas como fracción, raíz, matriz o sistema), imágenes (subida,
  enlace, pegadas con Ctrl+V o soltadas, redimensionables), marcadores web, vídeo (YouTube, Vimeo, mp4), subpáginas,
  enlaces a páginas y tabla de contenidos.
- Menú `/` con búsqueda difusa, menciones `@` (páginas y fechas) y `[[` para enlazar o
  crear páginas.
- Ligaduras al escribir como en Notion: `->` `<-` `<->` `-->` `<--` `<-->` → `→ ← ↔ ⟶ ⟵ ⟷`;
  `=>` `<=>` `==>` `<==` `<==>` → `⇒ ⇔ ⟹ ⟸ ⟺`; `<=` `>=` `!=` `==` `===` `!==` →
  `≤ ≥ ≠ ⩵ ≡ ≢`; `--` → `—`; `(c)` `(r)` `(tm)` → `© ® ™` (Retroceso justo después
  devuelve lo escrito). Los símbolos usan la fuente «Bloques Symbols» (derivada de Inter,
  `scripts/build-symbols-font.py`) para que se vean grandes y claros en cualquier sistema. En el código, ligaduras de la fuente JetBrains
  Mono sin cambiar el texto. Ambas se pueden desactivar en Ajustes.
- Atajos Markdown (`#`, `-`, `1.`, `[]`, `>`, `"`, `` ``` ``, `---`, `**negrita**`,
  `*cursiva*`, `` `código` ``, `~tachado~`).
- Barra de formato flotante: negrita, cursiva, subrayado, tachado, código, enlace, color
  de texto o fondo y "Convertir en".
- Enter / Retroceso / Supr / Tab / Shift+Tab / flechas con la semántica de Notion
  (dividir, fusionar, anidar, salir de listas, conservar la columna del cursor).
- Columnas como en Notion: arrastra un bloque al borde izquierdo o derecho de otro (o
  usa `/2 columnas` … `/5 columnas`), cambia los anchos arrastrando el hueco entre
  columnas; las columnas vacías se quitan solas y en el móvil se apilan.
- Selección de varios bloques: arrastrando desde un texto hasta otro bloque, Mayús+clic
  (rango), Ctrl+clic en el asa (añadir o quitar), rectángulo desde el margen, Esc y
  Mayús+flechas.
- Clic derecho propio como en Notion: en un bloque (o en la selección) sus acciones; con
  texto seleccionado, también cortar, copiar, pegar, formato y enlace; en el fondo de la
  página y en las páginas de la barra lateral, su menú.
- Arrastrar y soltar
  (también a páginas de la barra lateral), duplicar, mover a otra página, copiar y pegar
  como Markdown, deshacer y rehacer agrupando la escritura.

**Hoja de cálculo (bloque «Tabla»)**
- Fórmulas de Excel con nombres en español o inglés y separadores `;` o `,`
  (142 funciones: SUMA, SUMAR.SI.CONJUNTO, BUSCARV, BUSCARX, INDICE/COINCIDIR,
  SI.ERROR, SIFECHA, PAGO, TIR, estadística y regresión…), matrices dinámicas que se
  desbordan (ORDENAR, FILTRAR, UNICOS, SECUENCIA) y errores como en Excel en español.
- Barra de fórmulas, modo señalar con referencias coloreadas, autocompletado con
  sintaxis, controlador de relleno (series y fórmulas con referencias relativas),
  insertar y eliminar filas y columnas reescribiendo fórmulas, ordenar, pegar desde
  Excel o Google Sheets, formatos (moneda, porcentaje, fecha, decimales, colores,
  alineación) y barra de estado con suma y promedio.
- Formato condicional con prioridad y «detener si es verdad»: valor de celda, texto,
  fechas, duplicados o únicos, superiores o inferiores, sobre o bajo el promedio,
  vacías, fórmula personalizada, barras de datos, escalas de color e iconos. Se
  conserva al insertar filas o columnas y se exporta al PDF.
- Gráficos vinculados a rangos: columnas, barras, líneas, área (apilados), anillo,
  dispersión con recta de tendencia y R², e histograma, con tooltip. Exportan a PDF
  como vectores. Análisis en [`docs/HOJA-DE-CALCULO.md`](docs/HOJA-DE-CALCULO.md).

**Lienzo (bloque de dibujo al estilo Excalidraw)**
- Rectángulo, rombo, elipse, flecha, línea (también de varios puntos), lápiz con
  presión, texto, imagen, borrador, mano y puntero láser, con los atajos de Excalidraw
  (V/R/D/O/A/L/P/T/E/H/K, 1–9, Q para mantener la herramienta).
- Trazo a mano alzada estable (Rough.js), rellenos rayado, cruzado, sólido y zigzag,
  grosor, estilo de línea, rugosidad, esquinas, opacidad y puntas de flecha.
- Texto dentro de formas, flechas ancladas que siguen a las formas, selección múltiple
  y por rectángulo, tiradores de tamaño y rotación, Alt+arrastrar para duplicar,
  agrupar, ordenar, bloquear, copiar y pegar (también imágenes), zoom y desplazamiento,
  pantalla completa y modo oscuro. Cada gesto se deshace con Ctrl+Z.
- Exporta a PNG, SVG y al PDF como vectores. Análisis en [`docs/LIENZO.md`](docs/LIENZO.md).

**Emojis**
- Se usan los de Apple siempre que la fuente Apple Color Emoji esté en el sistema (Mac,
  iPhone, iPad, o instalada por el usuario en Linux o Windows); si no, los del sistema. La app
  no incluye los de Apple: su licencia no permite redistribuirlos. En el PDF, Twemoji.

**Imágenes**
- Pega capturas o imágenes copiadas (Ctrl+V) en cualquier bloque o con un bloque
  seleccionado, o suelta archivos sobre la página. Las grandes se reducen (WebP, 2560 px).
- Al pegar el enlace directo de una imagen se inserta la imagen. En el bloque de imagen,
  el enlace se comprueba antes de insertarlo y se convierten los de páginas conocidas
  (Google Imágenes, Imgur, Google Drive, Dropbox, GitHub, Wikimedia) en el enlace a la
  imagen; si una imagen no carga, el bloque lo explica y ofrece reintentar o cambiarla.

**Gráficos estadísticos**
- Histograma (curva normal, media y mediana), diagrama de caja con atípicos leves y extremos
  (Tukey), violín, puntos, tallo y hojas, Q-Q normal, polígono y ojiva, barras, Pareto,
  sectores, dispersión con regresión y líneas.
- Tabla de datos visual (pegar desde Excel), resumen estadístico con interpretación y tabla de
  frecuencias; también en el PDF. Criterios en [`docs/ESTADISTICA.md`](docs/ESTADISTICA.md).

**Estructuras de datos**
- Arreglo (con punteros), matriz, lista enlazada simple, doble o circular, pila, cola,
  árbol binario (por niveles, como LeetCode), árbol binario de búsqueda, montículo
  mínimo o máximo (con su arreglo), árbol general (por sangría), trie, grafo (dirigido o
  no, con pesos) y tabla hash con encadenamiento.
- Edición visual: clic en un nodo o celda para editar, añadir hijos, insertar, conectar
  vértices, resaltar o eliminar; campo para añadir (apilar, encolar, insertar…).
- También como texto, con «padre: hijos» para árboles y grafos (`A: B, C`); `*`, `+` y
  `!` resaltan elementos.
  Recorridos de árboles, estadísticas (altura, factor de carga…), tema oscuro, y
  exportación a PNG, SVG y PDF vectorial. Menú `/`: «Arreglo», «ABB», «Grafo»…
  Diseño en [`docs/ESTRUCTURAS.md`](docs/ESTRUCTURAS.md).

**Bases de datos**
- En línea o a página completa. Cada fila es una página con su propio contenido.
- Propiedades: título, texto, número (con formatos de moneda y porcentaje), selección,
  selección múltiple, estado (con grupos), fecha (rango y hora), casilla, URL, correo,
  teléfono, **fórmula** (intérprete con unas 100 funciones de Formulas 2.0),
  relación, fecha de creación y de última edición. El cambio de tipo convierte los
  valores.
- Vistas: tabla (columnas redimensionables, agrupación, cálculos al pie), tablero kanban
  con arrastre, lista, galería (portada o contenido) y calendario (con arrastre entre
  días).
- Filtros con grupos Y/O anidados (3 niveles) y fechas relativas, ordenación múltiple,
  búsqueda, propiedades visibles y su orden por vista.
- Abrir filas en vista lateral o como página completa.

**Espacio de trabajo**
- Barra lateral con árbol de páginas, favoritos, arrastrar para reordenar o anidar,
  papelera (restaurar o borrar definitivamente) e importación de Markdown.
- Búsqueda `Ctrl+K` en títulos y contenido, con páginas recientes.
- Portadas (degradados, colores, URL o imagen), iconos emoji, fuente (predeterminada,
  serif o mono), texto pequeño, ancho completo, bloqueo de página y retroenlaces.
- Exportación a Markdown, HTML y copia de seguridad completa en JSON.
- **PDF maquetado** con Typst (WebAssembly): paginación que respeta cada tipo de bloque,
  tablas anchas adaptadas (columnas automáticas, apaisado o fichas), guionado en
  español, índice con números de página, marcadores, enlaces, vista previa exacta y
  opciones de papel, márgenes, tipografía y ahorro de tinta. El motor se precarga en
  segundo plano y funciona sin conexión. Ver [`docs/PDF-EXPORT.md`](docs/PDF-EXPORT.md).
- Tema claro, oscuro o del sistema, y diseño adaptable a móvil.

## Uso

### Web

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ (estático: se puede alojar en cualquier servidor)
```

La versión web es una PWA instalable que funciona sin conexión. Los datos se guardan en
IndexedDB del navegador.

### Escritorio (Tauri 2)

Requisitos: Rust estable, Node 20+ y las
[dependencias de Tauri](https://tauri.app/start/prerequisites/) de cada sistema (en
Linux, `webkit2gtk-4.1`).

```bash
npm run desktop:dev     # ventana nativa con recarga en caliente
npm run desktop:build   # instaladores en src-tauri/target/release/bundle/
```

| Sistema | Paquetes generados |
|---|---|
| Linux | `.deb`, `.rpm`, `.AppImage` |
| Windows | `.msi` y `.exe` (NSIS) |
| macOS | `.app` y `.dmg` (Intel y Apple Silicon) |

Tauri compila para el sistema en el que se ejecuta. Para obtener los instaladores de
Windows y macOS sin tener esas máquinas, usa el flujo de GitHub Actions
[`.github/workflows/release.yml`](.github/workflows/release.yml): al publicar una etiqueta
`v*` (o lanzarlo a mano) compila en los tres sistemas y deja los instaladores en un
borrador de release.

En escritorio los datos se guardan en SQLite (`bloques.db`, modo WAL) dentro de la
carpeta de datos de la aplicación; la ruta exacta se ve en Ajustes › Datos.

## Pruebas

```bash
npm test                              # núcleo: operaciones, deshacer, árbol, fórmulas, consultas, Markdown, IndexedDB
npm run typecheck                     # TypeScript estricto
cd src-tauri && cargo test            # backend SQLite
node scripts/e2e.mjs [url] [carpeta]  # navegador real (Chromium; CHROME_PATH=/ruta) contra `npm run dev`
node scripts/pdf-check.mjs [url] [carpeta] && node scripts/pdf-acceptance.mjs [carpeta]  # PDF reales y criterios de aceptación
node scripts/e2e-desktop.mjs          # app de escritorio real (tauri-driver + WebKitWebDriver)
node scripts/e2e-sheet.mjs [url]      # hoja de cálculo: fórmulas, relleno, pegado, gráficos, formato condicional
node scripts/e2e-columns.mjs [url]    # columnas: arrastrar a los bordes, anchos, limpieza, móvil, PDF
node scripts/e2e-canvas.mjs [url]     # lienzo: formas, flechas ancladas, lápiz, texto, deshacer, exportación
node scripts/e2e-images.mjs [url]     # imágenes: pegar, soltar, enlaces de página, errores, reducción
node scripts/e2e-ds.mjs [url]         # estructuras de datos: los 12 tipos, edición visual y de texto, errores, PDF
node scripts/e2e-code-eq.mjs [url]    # pseudocódigo resaltado, fracciones en ecuaciones, $$…$$ en línea
node scripts/e2e-gutter.mjs [url]     # botones ⋮⋮ y ＋: alcanzables desde cualquier línea, en columnas y con ventana estrecha
node scripts/e2e-select-menu.mjs [url] # columnas y bloques altos, selección múltiple (arrastre, Mayús, Ctrl) y clic derecho
node scripts/e2e-stats.mjs [url]      # gráficos estadísticos: 12 tipos, atípicos, pegar desde Excel, resumen, PDF
node scripts/e2e-ligatures.mjs [url]  # ligaduras al escribir (-> → →, Retroceso las deshace) y en el código (JetBrains Mono)
```

## Arquitectura

```
src/
  core/            Modelo y lógica, sin dependencias de UI
    types.ts       Registros: block, collection, collection_view, space
    ops.ts         Operaciones set/update/listAfter/listBefore/listRemove e inversas
    store.ts       RecordStore: transacciones, deshacer/rehacer, cola de guardado
    actions.ts     Acciones de alto nivel (crear, indentar, mover, duplicar, papelera, BD)
    columns.ts     Columnas de bloques y su normalizador (limpieza en la misma transacción)
    richtext.ts    Texto enriquecido [texto, marcas[]] ↔ DOM ↔ Markdown
    formula.ts     Tokenizador, parser Pratt y evaluador de fórmulas
    query.ts       Filtros, orden, agrupación y cálculos de BD
    markdown.ts    Exportar e importar (Markdown, HTML, copia JSON)
  persistence/     IndexedDB (web) y SQLite vía comandos de Tauri (escritorio)
  sheet/           Hoja de cálculo: parser y motor de fórmulas, formatos, gráficos, formato condicional
  canvas/          Lienzo: modelo de elementos, geometría, anclajes y render (Rough.js)
  ds/              Estructuras de datos: intérprete del texto, disposición (árboles, grafos) y SVG
  pdf/             Exportación a PDF con Typst (WebAssembly en un worker)
  ui/              React: editor, bases de datos, hoja, lienzo, barra lateral, búsqueda, ajustes
src-tauri/         Backend Rust: ventana nativa y SQLite (rusqlite, enlazado estáticamente)
```

Cada acción de la interfaz genera operaciones atómicas agrupadas en una transacción
(como el `/saveTransactions` de Notion). La transacción se aplica en memoria al
instante, se guarda su inversa para deshacer y se escribe en disco agrupada cada
250 ms junto con un registro de transacciones. Ese registro es la base para añadir
sincronización con un servidor (ver la hoja de ruta en `docs/ANALISIS.md` §8.2).
