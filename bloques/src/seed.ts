// Contenido inicial para un espacio vacío: una guía y una base de datos de ejemplo.

import * as A from "./core/actions";
import { shortId } from "./core/ids";
import { markdownToOps } from "./core/markdown";
import { toISODate } from "./core/query";
import { pageMention } from "./core/richtext";
import { store } from "./core/store";
import type { ID } from "./core/types";

const GUIDE = `Bloques es un espacio de trabajo hecho de **bloques**: cada párrafo, imagen o tarea es una pieza que puedes mover, convertir y anidar.

## Lo básico
- [ ] Escribe \`/\` para ver todos los tipos de bloque
- [ ] Selecciona texto para darle **negrita**, *cursiva*, \`código\` o un enlace
- [ ] Pulsa \`Tab\` para anidar un bloque y \`Shift+Tab\` para sacarlo
- [ ] Arrastra el asa ⋮⋮ de la izquierda para mover bloques
- [ ] Pulsa \`Ctrl+K\` para buscar en todo el espacio

## Atajos Markdown
Al principio de una línea escribe \`#\`, \`##\`, \`-\`, \`1.\`, \`[]\`, \`>\` o \`"\` seguido de un espacio, o \`---\` para un divisor.

> Las ideas no están protegidas, solo su expresión: este clon implementa el modelo de bloques descrito públicamente por Notion con código propio.

\`\`\`typescript
// Cada cambio es una operación dentro de una transacción
store.transact([setOp("block", id, ["properties", "title"], [["Hola"]])]);
\`\`\`
`;

export function seedWorkspace() {
  A.ensureSpace("Mi espacio");
  // En la plataforma cada persona empieza con sus apuntes vacíos, sin páginas de ejemplo.
  if (A.getSpace().pages.length > 0 || document.documentElement.hasAttribute("data-marca")) return;

  // --- Guía ---
  const guide = A.createPage({ title: "Primeros pasos", icon: "👋" });
  A.setFormat(guide.id, { page_cover: "gradient:3" }, { undoable: false });
  const { ops, topIds } = markdownToOps(GUIDE, guide.id);
  const callout = A.makeBlock("callout", guide.id, "block", {
    properties: { title: [["Todo se guarda automáticamente en este dispositivo. Exporta una copia de seguridad desde "], ["Ajustes", [["b"]]], ["."]] },
    format: { callout_icon: "💡", block_color: "blue_background" },
  });
  const toggleChild = A.makeBlock("text", "", "block", { properties: { title: [["Los desplegables guardan contenido oculto hasta que lo abres."]] } });
  const toggle = A.makeBlock("toggle", guide.id, "block", { properties: { title: [["Haz clic en la flecha para desplegar"]] }, content: [toggleChild.id] });
  toggleChild.parent_id = toggle.id;
  const eq = A.makeBlock("equation", guide.id, "block", { properties: { title: [["e^{i\\pi} + 1 = 0"]] } });
  const toc = A.makeBlock("table_of_contents", guide.id, "block");
  const divider = A.makeBlock("divider", guide.id, "block");
  store.transact(
    [
      ...ops,
      ...[callout, toggle, toggleChild, eq, toc, divider].map((b) => A.setOp("block", b.id, [], b)),
      A.setOp("block", guide.id, ["content"], [callout.id, toc.id, ...topIds, toggle.id, eq.id, divider.id]),
    ],
    { undoable: false },
  );

  // --- Base de datos de tareas ---
  const status = A.STATUS_DEFAULT();
  const tags = [
    { id: shortId(), value: "Trabajo", color: "blue" as const },
    { id: shortId(), value: "Personal", color: "green" as const },
    { id: shortId(), value: "Urgente", color: "red" as const },
  ];
  const pStatus = shortId();
  const pTags = shortId();
  const pDate = shortId();
  const pEst = shortId();
  const pDone = shortId();
  const db = A.createDatabase({
    inline: false,
    viewType: "board",
    title: "Tareas",
    schema: {
      title: { name: "Tarea", type: "title" },
      [pStatus]: { name: "Estado", type: "status", options: status },
      [pTags]: { name: "Etiquetas", type: "multi_select", options: tags },
      [pDate]: { name: "Fecha", type: "date" },
      [pEst]: { name: "Horas", type: "number" },
      [pDone]: { name: "Progreso", type: "formula", formula: 'if(prop("Estado") == "Listo", "✅ Hecho", "⏳ " + format(prop("Horas")) + " h")' },
    },
  });
  A.setCollectionIcon(db.collection_id!, "✅");
  A.addView(db.id, "table");
  A.addView(db.id, "calendar");
  const day = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return toISODate(d);
  };
  const rows: [string, number, ID[], number, number][] = [
    ["Leer la guía de primeros pasos", 2, [tags[1].id], 0, 1],
    ["Preparar la presentación", 1, [tags[0].id, tags[2].id], 2, 4],
    ["Revisar el presupuesto", 0, [tags[0].id], 5, 2],
    ["Planificar el viaje", 0, [tags[1].id], 9, 3],
  ];
  for (const [title, s, t, d, h] of rows) {
    A.addRow(db.collection_id!, { title: [[title]], [pStatus]: status[s].id, [pTags]: t, [pDate]: { start: day(d) }, [pEst]: h });
  }

  // --- Nota con mención ---
  const notes = A.createPage({ title: "Notas rápidas", icon: "📝" });
  const n1 = A.makeBlock("text", notes.id, "block", { properties: { title: [["Esta nota menciona "], ...pageMention(guide.id), [" y aparece como retroenlace en esa página."]] } });
  const n2 = A.makeBlock("bulleted_list", notes.id, "block", { properties: { title: [["Escribe @ para mencionar páginas o fechas"]] } });
  store.transact([A.setOp("block", n1.id, [], n1), A.setOp("block", n2.id, [], n2), A.setOp("block", notes.id, ["content"], [n1.id, n2.id])], { undoable: false });
  // --- Hoja de cálculo de ejemplo ---
  const budget = A.createPage({ title: "Presupuesto", icon: "📊" });
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio"];
  const income = [2850, 2850, 3120, 2850, 3400, 2980];
  const spend = [2140, 2310, 2050, 2600, 2280, 2450];
  const cells: Record<string, { v: string; f?: Record<string, unknown> }> = {
    A1: { v: "Mes" }, B1: { v: "Ingresos" }, C1: { v: "Gastos" }, D1: { v: "Ahorro" }, E1: { v: "% ahorro" },
  };
  months.forEach((m, i) => {
    const r = i + 2;
    cells[`A${r}`] = { v: m };
    cells[`B${r}`] = { v: String(income[i]), f: { nf: "currency" } };
    cells[`C${r}`] = { v: String(spend[i]), f: { nf: "currency" } };
    cells[`D${r}`] = { v: `=B${r}-C${r}`, f: { nf: "currency" } };
    cells[`E${r}`] = { v: `=SI.ERROR(D${r}/B${r};0)`, f: { nf: "percent", dec: 1 } };
  });
  cells.A8 = { v: "Total", f: { b: true } };
  for (const c of ["B", "C", "D"]) cells[`${c}8`] = { v: `=SUMA(${c}2:${c}7)`, f: { nf: "currency", b: true } };
  cells.E8 = { v: "=D8/B8", f: { nf: "percent", dec: 1, b: true } };
  cells.A9 = { v: "Media mensual", f: { i: true } };
  cells.D9 = { v: "=PROMEDIO(D2:D7)", f: { nf: "currency", i: true } };
  cells.A10 = { v: "Mejor mes", f: { i: true } };
  cells.D10 = { v: "=INDICE(A2:A7;COINCIDIR(MAX(D2:D7);D2:D7;0))", f: { i: true, align: "right" } };
  const intro = A.makeBlock("text", budget.id, "block", { properties: { title: [["Escribe "], ["=", [["c"]]], [" en una celda para empezar una fórmula: se aceptan funciones en español ("], ["SUMA", [["c"]]], [", "], ["BUSCARV", [["c"]]], [", "], ["SI.ERROR", [["c"]]], [") y en inglés. Arrastra la esquina de una celda para rellenar y selecciona un rango para ver suma y promedio abajo."]] } });
  const sheet = A.makeBlock("sheet", budget.id, "block", {
    properties: {
      sheet: {
        rows: 12, cols: 6, headerRow: true, cells, colWidths: { "0": 130 },
        cf: [
          { id: "f1", range: "C2:C7", type: "cell", op: "gt", v1: "2400", style: { bg: "red", color: "red" } },
          { id: "f2", range: "D2:D7", type: "bar", color: "blue" },
          { id: "f3", range: "E2:E7", type: "icons", set: "arrows" },
        ],
        charts: [
          { id: "c1", type: "column", range: "A1:C7", headers: true, seriesInColumns: true, title: "Ingresos y gastos" },
          { id: "c2", type: "line", range: "A1:D7", headers: true, seriesInColumns: true, title: "Evolución mensual" },
        ],
      },
    },
  });
  store.transact([A.setOp("block", intro.id, [], intro), A.setOp("block", sheet.id, [], sheet), A.setOp("block", budget.id, ["content"], [intro.id, sheet.id])], { undoable: false });

  A.toggleFavorite(guide.id);

  // El contenido inicial no debe poder deshacerse.
  // @ts-expect-error acceso interno intencionado
  store.undoStack = [];
}
