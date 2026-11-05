# Bloque «Lienzo»: análisis de Excalidraw y diseño

> Excalidraw es software libre (MIT). El análisis se basa en su código y documentación
> públicos; el lienzo de Bloques es una implementación propia integrada en el modelo de
> datos, el deshacer, el guardado y la exportación de Bloques. Usa las mismas librerías
> de código abierto en las que se apoya el aspecto de Excalidraw: **Rough.js** (trazo a
> mano alzada) y **perfect-freehand** (trazo de lápiz con presión), ambas MIT.

Fuentes: [Esquema JSON de Excalidraw](https://docs.excalidraw.com/docs/codebase/json-schema),
[tipos de elementos en el código fuente](https://github.com/excalidraw/excalidraw/blob/master/packages/element/src/types.ts),
[recorrido por el código](https://pyshine.com/Excalidraw-Virtual-Whiteboard-Source-Tour/),
atajos documentados en [Amplenote](https://assets.amplenote.com/help/handwriting_drawing_in_notes)
y en el [documento de atajos del repositorio](https://gitea.maison43.duckdns.org/gilles/excalidraw/src/commit/0eb2f7092b8f6d9a177dfc753dd32e85bc1cc8ea/docs/shortcuts.md).

## 1. Cómo funciona Excalidraw

### 1.1 Escena = lista de elementos
Todo lo que hay en el lienzo es un **elemento** con campos comunes:

| Campo | Uso |
|---|---|
| `id`, `type` | rectángulo, rombo, elipse, flecha, línea, trazo libre, texto, imagen, marco |
| `x`, `y`, `width`, `height`, `angle` | Geometría; la rotación se aplica alrededor del centro |
| `strokeColor`, `backgroundColor` | Trazo y relleno (`transparent` = sin relleno) |
| `fillStyle` | `hachure` (rayado), `cross-hatch` (cruzado), `solid`, `zigzag` |
| `strokeWidth`, `strokeStyle` | Grosor; `solid`, `dashed` o `dotted` |
| `roughness` | Trazo: 0 arquitecto, 1 artista, 2 caricaturista |
| `roundness` | Esquinas redondeadas o rectas |
| `opacity` | 0–100 |
| **`seed`** | Semilla de Rough.js: el temblor del trazo es aleatorio pero **estable**; el mismo elemento se dibuja siempre igual |
| `version`, `versionNonce` | Control de cambios para colaboración |
| `groupIds` | Grupos anidados (del más interno al más externo) |
| `boundElements` | Flechas y textos enlazados a este elemento |
| `locked`, `link` | Bloqueo y enlace |

Específicos:
- **Líneas y flechas:** `points` (relativos a `x`,`y`), `startArrowhead`/`endArrowhead`
  (`arrow`, `bar`, `circle`, `triangle`, `diamond`…), `startBinding`/`endBinding`
  (`{ elementId, fixedPoint: [fx, fy] }` en proporción del ancho y alto de la forma).
- **Trazo libre:** `points`, `pressures`, `simulatePressure`.
- **Texto:** `text`, `fontSize`, `fontFamily` (manuscrita, normal, código), `textAlign`,
  `verticalAlign` y `containerId` (texto dentro de una forma o etiqueta de una flecha).
- **Imagen:** `fileId` → `files[fileId].dataURL`.

### 1.2 Interacción
- **Herramientas y atajos:** selección (V o 1), rectángulo (R o 2), rombo (D o 3),
  elipse (O o 4), flecha (A o 5), línea (L o 6), dibujo (P o 7), texto (T u 8), imagen (9),
  borrador (E o 0), mano (H), puntero láser (K), mantener herramienta (Q).
- **Crear:** arrastrar; Mayús mantiene proporciones (cuadrado o círculo) y fija ángulos de
  15° en líneas; Alt crea desde el centro.
- **Seleccionar:** clic, Mayús+clic para añadir, rectángulo de selección, doble clic para
  editar texto o escribir dentro de una forma.
- **Transformar:** 8 tiradores de tamaño y uno de rotación; Alt+arrastrar duplica;
  flechas del teclado desplazan (Mayús ×5).
- **Organizar:** agrupar Ctrl+G, desagrupar Ctrl+Mayús+G, orden Ctrl+[ / ] y
  Ctrl+Mayús+[ / ], duplicar Ctrl+D, bloquear.
- **Flechas enlazadas:** al soltar el extremo sobre una forma se ancla a ella y la sigue
  cuando la forma se mueve.
- **Vista:** desplazar con la rueda, la mano o espacio+arrastrar; Ctrl+rueda acerca;
  Mayús+1 encuadra todo.
- **Tema oscuro:** Excalidraw invierte la luminosidad del lienzo y gira el tono 180° (los
  colores conservan su tono y el negro pasa a blanco).

## 2. Diseño en Bloques

| Pieza | Diseño |
|---|---|
| Bloque | Tipo `canvas`; los datos en `properties.canvas`: `els` (mapa id → elemento), `order` (orden de apilado) y `files` |
| Cambios | Mientras se arrastra, la escena vive en memoria; al soltar se confirma **una transacción** con una operación por elemento modificado: el deshacer funciona con Ctrl+Z como en el resto de Bloques |
| Render | `<canvas>` con Rough.js y una caché de formas por elemento y versión; trazo libre con perfect-freehand |
| Tema oscuro | Misma técnica que Excalidraw, pero aplicada al color al dibujar (no como filtro), así las imágenes no se invierten |
| Exportación | PNG y SVG desde el propio lienzo; en el PDF, el lienzo va como SVG vectorial (con la fuente manuscrita incluida) |
| Fuentes | Manuscrita: **Kalam** (OFL; Excalidraw usa Virgil/Excalifont, que solo se distribuyen en WOFF2); normal: Inter; código: JetBrains Mono |

## 3. Alcance

Implementado: todas las herramientas de §1.2, propiedades de estilo, texto dentro de
formas, flechas enlazadas, grupos, orden, bloqueo, copiar/pegar (incluidas imágenes),
pantalla completa, exportación PNG/SVG/PDF y modo oscuro.

Fuera del alcance de esta versión: colaboración en tiempo real, bibliotecas de
elementos, marcos, flechas en ángulo recto («elbow»), recorte de imágenes e
inteligencia artificial («texto a diagrama»).

## 4. Implementación

| Archivo | Contenido |
|---|---|
| `src/canvas/model.ts` | Tipo de elemento (subconjunto del esquema de Excalidraw), estilo por defecto y paletas, geometría (cajas, prueba de impacto con rotación, tiradores), anclajes de flechas con `fixedPoint`, medición y ajuste de texto |
| `src/canvas/render.ts` | Formas de Rough.js generadas con `generator.toPaths` (sin DOM), en caché por id y versión; el mismo trazado sirve para `<canvas>` y para SVG. Lápiz con perfect-freehand, puntas de flecha y la transformación de color del tema oscuro |
| `src/canvas/actions.ts` | Una transacción por gesto (`commitCanvas`), altura del bloque y opciones |
| `src/ui/canvas/CanvasBlock.tsx` | Herramientas, atajos, gestos (crear, mover, redimensionar, rotar, rectángulo de selección, Alt+arrastrar), editor de texto, portapapeles, rueda y zoom, exportación PNG/SVG, pantalla completa |
| `src/ui/canvas/CanvasProps.tsx` | Panel de estilo (trazo, fondo, relleno, grosor, línea, rugosidad, esquinas, opacidad, puntas, fuente, orden, agrupar, bloquear) |
| `src/pdf/generate.ts` | El lienzo se convierte a SVG (tema claro) y entra en el PDF como vector, con Kalam incrustada |

Detalles que importan:
- **Estado del gesto fuera de React.** Mientras se arrastra, los cambios van a una
  referencia que se lee de forma síncrona (`draftRef`); React solo repinta. Sin esto, un
  trazo rápido de lápiz perdía puntos entre renderizados.
- **Semilla estable.** Cada elemento conserva su `seed`, así que el trazo no «tiembla» al
  moverlo ni al recargar, y es idéntico en pantalla, SVG y PDF.
- **Teclado.** Los atajos del lienzo solo actúan con el bloque enfocado e ignoran campos
  de texto; Ctrl+Z sigue usando el deshacer global de Bloques.
- **Lienzo incrustado.** El panel de estilo aparece solo con una selección (o con el botón
  «Estilo») para no tapar la zona de dibujo en la página; en pantalla completa se abre
  solo.

## 5. Verificación

- `node scripts/e2e-canvas.mjs` (Chromium real, 17/17): insertar con `/lienzo`,
  rectángulo y elipse, retorno a selección, flecha anclada a dos formas que las sigue al
  moverlas, lápiz, texto dentro de una forma y texto libre, cambio de trazo y fondo,
  Ctrl+Z, rectángulo de selección, Alt+arrastrar, Supr, persistencia tras recargar,
  exportación SVG y exportación a PDF, sin errores en consola.
- `node scripts/e2e-desktop.mjs` (app Tauri real en WebKitGTK, 14/14): dibuja un
  rectángulo con eventos de puntero nativos, cierra la app y comprueba que el dibujo se
  recupera de SQLite.
- PDF revisado a ojo: rectángulo con rayado y texto manuscrito, rombo con relleno
  cruzado, flecha anclada y nota en rojo, todo vectorial.
- Regresión: 40 pruebas unitarias, `e2e.mjs` 35/35, `e2e-sheet.mjs` 33/33 y criterios
  del PDF 14/14.

Limitaciones conocidas: además de lo que queda fuera del alcance (§3), la fuente
manuscrita es Kalam y no Virgil/Excalifont, por lo que el aspecto del texto es
parecido pero no idéntico; y no se importan archivos `.excalidraw`.
