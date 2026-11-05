// Prueba de la app de escritorio real (WebView nativo + backend Rust + SQLite)
// mediante tauri-driver (WebDriver). Usa una carpeta de datos temporal.
// Requisitos: `cargo install tauri-driver` y WebKitWebDriver (Linux) o msedgedriver (Windows).
import { spawn } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const APP = resolve(process.argv[2] ?? "src-tauri/target/release/bloques");
const DATA = mkdtempSync(join(tmpdir(), "bloques-e2e-"));
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const driver = spawn("tauri-driver", [], { env: { ...process.env, BLOQUES_DATA_DIR: DATA }, stdio: ["ignore", "ignore", "inherit"] });
await sleep(1500);

const W = "http://127.0.0.1:4444";
async function wd(method, path, body) {
  const res = await fetch(W + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json();
  if (json.value?.error) throw new Error(`${path}: ${json.value.error} ${json.value.message}`);
  return json.value;
}
async function session() {
  const s = await wd("POST", "/session", { capabilities: { alwaysMatch: { "tauri:options": { application: APP } } } });
  const id = s.sessionId;
  const S = (p) => `/session/${id}${p}`;
  const api = {
    id,
    js: (script, ...args) => wd("POST", S("/execute/sync"), { script, args }),
    find: async (css) => Object.values(await wd("POST", S("/element"), { using: "css selector", value: css }))[0],
    click: async (css) => wd("POST", S(`/element/${await api.find(css)}/click`), {}),
    type: (text) =>
      wd("POST", S("/actions"), {
        actions: [{ type: "key", id: "kb", actions: [...text].flatMap((ch) => [{ type: "keyDown", value: ch }, { type: "keyUp", value: ch }]) }],
      }),
    key: (k) => wd("POST", S("/actions"), { actions: [{ type: "key", id: "kb", actions: [{ type: "keyDown", value: k }, { type: "keyUp", value: k }] }] }),
    waitFor: async (css, ms = 10000) => {
      const t = Date.now();
      while (Date.now() - t < ms) {
        if (await api.js(`return !!document.querySelector(${JSON.stringify(css)})`)) return true;
        await sleep(100);
      }
      throw new Error(`No apareció ${css}`);
    },
    close: () => wd("DELETE", S("")),
  };
  return api;
}
const ENTER = "";

try {
  let s = await session();
  await s.waitFor(".sidebar");
  const titles = await s.js(`return [...document.querySelectorAll('.sb-title')].map(e => e.textContent)`);
  check("la app nativa arranca con el contenido inicial", titles.includes("Tareas"), titles.join(", "));
  check("usa la persistencia SQLite", await s.js(`return !!window.__TAURI_INTERNALS__`));

  await s.click(".sb-nav .sb-row:nth-child(3)"); // Nueva página
  await sleep(300);
  await s.type("Escrito en escritorio");
  await s.key(ENTER);
  await sleep(200);
  await s.type("# Título nativo");
  await sleep(100);
  await s.key(ENTER);
  await s.type("- [ ] tarea en SQLite");
  await sleep(200);
  const types = await s.js(`return [...document.querySelectorAll('.page-content .block-row')].map(e => [...e.classList].find(c => c.startsWith('t-')))`);
  check("atajos Markdown en WebKitGTK (# y - [ ])", types[0] === "t-header" && types.includes("t-to_do"), types.join(" "));
  // Lienzo: insertarlo con el menú / y dibujar un rectángulo con el puntero.
  await wd("POST", `/session/${s.id}/window/rect`, { width: 1280, height: 900 }).catch(() => {});
  await sleep(300);
  await s.key(ENTER);
  await s.type("/lienzo");
  await s.waitFor(".inline-menu .menu-item.active");
  await s.key(ENTER);
  await s.waitFor(".canvas-block canvas");
  await s.click(".canvas-block canvas");
  await sleep(200);
  const inked = `const c = document.querySelector('.canvas-block canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 90) n++; return n`;
  const ink0 = await s.js(inked);
  await s.key("r");
  const r = await s.js(`const b = document.querySelector('.canvas-block canvas').getBoundingClientRect(), t = document.querySelector('.cv-toolbar').getBoundingClientRect(); return [Math.round(b.x + 150), Math.round(Math.max(b.top, t.bottom) + 30)]`);
  const origin = "viewport";
  await wd("POST", `/session/${s.id}/actions`, {
    actions: [{
      type: "pointer", id: "m", parameters: { pointerType: "mouse" },
      actions: [
        { type: "pointerMove", origin, x: r[0], y: r[1] },
        { type: "pointerDown", button: 0 },
        ...[1, 2, 3, 4, 5, 6].map((i) => ({ type: "pointerMove", origin, x: r[0] + i * 40, y: r[1] + i * 18, duration: 20 })),
        { type: "pointerUp", button: 0 },
      ],
    }],
  });
  await sleep(300);
  const ink = await s.js(inked);
  check("lienzo: dibujar un rectángulo en el WebView nativo", ink - ink0 > 200, `${ink0} → ${ink} píxeles con tinta`);
  // Estructura de datos desde el menú /.
  await s.click(".page-bottom");
  await sleep(200);
  await s.type("/abb");
  await s.waitFor(".inline-menu .menu-item.active");
  await s.key(ENTER);
  await s.waitFor(".ds-view svg");
  const dsTexts = await s.js(`return [...document.querySelectorAll('.ds-view svg text')].map(t => t.textContent).join(' ')`);
  check("estructura de datos (ABB) en el WebView nativo", dsTexts.includes("50") && dsTexts.includes("Inorden"), dsTexts.slice(0, 40));
  // Pegar una captura (imagen del portapapeles) en un bloque vacío.
  await s.key(""); // Esc: cierra el editor de la estructura
  await s.click(".page-bottom");
  await sleep(200);
  await s.js(`
    const c = document.createElement('canvas'); c.width = 120; c.height = 80;
    const g = c.getContext('2d'); g.fillStyle = '#2383e2'; g.fillRect(0, 0, 120, 80);
    return new Promise((res) => c.toBlob((blob) => {
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'captura.png', { type: 'image/png' }));
      document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      res(true);
    }, 'image/png'));
  `);
  await sleep(800);
  const pasted = await s.js(`return [...document.querySelectorAll('.b-image img')].map(i => i.naturalWidth).join(',')`);
  check("pegar una imagen en el WebView nativo", pasted.split(",").includes("120"), pasted || "sin imágenes");
  await sleep(800); // espera al guardado agrupado (250 ms)

  // Base de datos de ejemplo: tablero visible
  await s.js(`[...document.querySelectorAll('.sb-item')].find(e => e.textContent.includes('Tareas')).click()`);
  await s.waitFor(".board .card");
  check("tablero de la BD en el WebView nativo", true);
  // Hoja de cálculo en el WebView nativo: fórmulas y gráficos.
  await s.js(`[...document.querySelectorAll('.sb-item')].find(e => e.textContent.includes('Presupuesto')).click()`);
  await s.waitFor(".sheet .chart-card svg");
  const total = await s.js(`return document.querySelector('.sheet [data-cell="D8"]')?.textContent.replace(/\\s+/g, ' ')`);
  check("hoja de cálculo con fórmulas y gráficos en el WebView nativo", total === "4.220,00 €", total);

  // Exportación a PDF dentro del WebView nativo (WebAssembly + worker + PDF.js con la CSP de la app).
  await s.js(`[...document.querySelectorAll('.sb-item')].find(e => e.textContent.includes('Primeros pasos')).click()`);
  await s.waitFor(".b-callout");
  await s.click(".topbar button[title='Opciones de página']");
  await s.js(`[...document.querySelectorAll('.menu-item')].find(e => e.textContent.includes('Exportar a PDF')).click()`);
  const t0 = Date.now();
  let drawn = false;
  while (Date.now() - t0 < 60000) {
    drawn = await s.js(`const c = document.querySelector('.pdf-pages canvas'); return !!c && c.width > 300`);
    if (drawn) break;
    const err = await s.js(`return document.querySelector('.pdf-error')?.textContent ?? null`);
    if (err) { check("vista previa del PDF en el WebView nativo", false, err.slice(0, 300)); break; }
    await sleep(200);
  }
  if (drawn) check("vista previa del PDF en el WebView nativo", true, `${Date.now() - t0} ms`);
  const info = await s.js(`return document.querySelector('.pdf-actions .muted')?.textContent ?? ''`);
  check("el PDF se maqueta en la app de escritorio", /página/.test(info), info);
  // Guardado binario nativo (lo que hace "Guardar PDF" tras el diálogo del sistema).
  const target = join(DATA, "Página de prueba ñ.pdf");
  const saved = await s.js(
    `return window.__TAURI_INTERNALS__.invoke('write_binary_file', new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]), { headers: { 'x-path': encodeURIComponent(arguments[0]) } }).then(() => 'ok', (e) => String(e))`,
    target,
  );
  check("guardado binario nativo con ruta con acentos", saved === "ok" && existsSync(target) && readFileSync(target, "latin1") === "%PDF-1.7", String(saved));
  await s.close();
  await sleep(800);
  check("archivo SQLite creado", existsSync(join(DATA, "bloques.db")), join(DATA, "bloques.db"));

  // Reabrir: los datos deben seguir ahí.
  s = await session();
  await s.waitFor(".sidebar");
  const after = await s.js(`return [...document.querySelectorAll('.sb-title')].map(e => e.textContent)`);
  check("persistencia tras cerrar y reabrir la app", after.includes("Escrito en escritorio"), after.join(", "));
  await s.js(`[...document.querySelectorAll('.sb-item')].find(e => e.textContent.includes('Escrito en escritorio')).click()`);
  await s.waitFor(".block-row.t-header");
  const h = await s.js(`return document.querySelector('.block-row.t-header .editable').textContent`);
  check("contenido del bloque recuperado de SQLite", h === "Título nativo", h);
  await s.waitFor(".canvas-block canvas");
  await sleep(300);
  const ink2 = await s.js(inked);
  check("dibujo del lienzo recuperado de SQLite", ink2 - ink0 > 200, `${ink2} píxeles con tinta`);
  const errors = await s.js(`return window.__errors ?? []`);
  check("sin errores de JavaScript", errors.length === 0, errors.join(" | "));
  await s.close();
} catch (e) {
  check("ejecución sin excepciones", false, e.message);
} finally {
  driver.kill();
}
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas (datos en ${DATA})`);
process.exit(ok === results.length ? 0 : 1);
