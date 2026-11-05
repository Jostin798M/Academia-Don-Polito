import { Selector } from "./Selector";
import { useEffect, useState } from "react";
import * as A from "../core/actions";
import { exportBackup, importBackup } from "../core/markdown";
import { store, useStoreVersion } from "../core/store";
import { isTauri } from "../persistence";
import { confirmDialog } from "./Dialog";
import { pickFiles, saveTextFile } from "./files";
import { Icon } from "./icons";
import { Modal } from "./Popover";
import { aplicarTema, codeLigaturesAtom, readPref, settingsOpenAtom, textLigaturesAtom, themeAtom, toast, useAtom, writePref, type ThemePref } from "./state";
import { Switch } from "./controls";

const SHORTCUTS: [string, string][] = [
  ["Ctrl + K / Ctrl + P", "Buscar o saltar a una página"],
  ["Ctrl + Alt + N", "Nueva página (Ctrl + N en escritorio)"],
  ["Ctrl + \\", "Mostrar u ocultar la barra lateral"],
  ["Ctrl + Shift + L", "Alternar modo claro u oscuro"],
  ["Ctrl + [ / Ctrl + ]", "Atrás / adelante"],
  ["Ctrl + Shift + U", "Subir un nivel en la jerarquía"],
  ["Ctrl + Z / Ctrl + Shift + Z", "Deshacer / rehacer"],
  ["/", "Menú de comandos (tipos de bloque, bases de datos, medios…)"],
  ["@ · [[", "Mencionar o enlazar una página, insertar fecha"],
  ["# ## ### + espacio", "Encabezados"],
  ["- * + · 1. · [] · > · \" · ```", "Viñetas, numerada, tarea, desplegable, cita, código"],
  ["---", "Divisor"],
  ["**texto** *texto* `texto` ~texto~", "Negrita, cursiva, código, tachado"],
  ["Ctrl + B / I / U / E", "Negrita, cursiva, subrayado, código"],
  ["Ctrl + Shift + S", "Tachado"],
  ["Ctrl + K (con selección)", "Añadir enlace"],
  ["Tab / Shift + Tab", "Anidar / desanidar"],
  ["Ctrl + Shift + 0…9", "Convertir en texto, H1–H3, tarea, viñeta, numerada, desplegable, código, página"],
  ["Ctrl + D", "Duplicar bloque"],
  ["Ctrl + Shift + ↑ / ↓", "Mover bloque"],
  ["Ctrl + Intro", "Marcar tarea / abrir o cerrar desplegable"],
  ["Esc", "Seleccionar el bloque actual"],
  ["Shift + ↑ / ↓", "Ampliar la selección de bloques"],
  ["Supr / Retroceso (con selección)", "Eliminar bloques seleccionados"],
];

export function SettingsModal() {
  const open = useAtom(settingsOpenAtom);
  const theme = useAtom(themeAtom);
  const textLig = useAtom(textLigaturesAtom);
  const codeLig = useAtom(codeLigaturesAtom);
  const [pdfPreload, setPdfPreload] = useState(() => readPref("pdfPreload", true));
  useStoreVersion();
  const [tab, setTab] = useState<"general" | "data" | "keys" | "about">("general");
  const [dbPath, setDbPath] = useState<string | null>(null);
  useEffect(() => {
    if (open && isTauri()) {
      void import("../persistence/tauri").then((m) => m.databasePath()).then(setDbPath).catch(() => setDbPath(null));
    }
  }, [open]);
  if (!open) return null;
  const space = A.getSpace();
  const close = () => settingsOpenAtom.set(false);
  const counts = {
    pages: [...store.records.block.values()].filter((b) => b.alive && b.type === "page").length,
    blocks: store.records.block.size,
    dbs: store.records.collection.size,
  };
  return (
    <Modal onClose={close} className="settings-modal">
      <div className="settings">
        <aside className="settings-nav">
          <div className="menu-heading">Ajustes</div>
          {(
            [
              ["general", "General"],
              ["data", "Datos y copias"],
              ["keys", "Atajos de teclado"],
              ["about", "Acerca de"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className={`settings-tab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>
              {l}
            </button>
          ))}
        </aside>
        <section className="settings-body">
          <button className="btn ghost sm icon-only settings-close" onClick={close} aria-label="Cerrar">
            <Icon.close />
          </button>
          {tab === "general" && (
            <>
              <h2>General</h2>
              <label className="setting-row">
                <span>
                  Nombre del espacio
                  <small>Se muestra en la barra lateral.</small>
                </span>
                <input defaultValue={space.name} onBlur={(e) => e.target.value.trim() && A.transact([A.setOp("space", A.SPACE_ID, ["name"], e.target.value.trim())])} />
              </label>
              <label className="setting-row">
                <span>
                  Icono del espacio
                  <small>Un emoji o una letra.</small>
                </span>
                <input defaultValue={space.icon ?? ""} maxLength={4} style={{ width: 70 }} onBlur={(e) => A.transact([A.setOp("space", A.SPACE_ID, ["icon"], e.target.value.trim() || undefined)])} />
              </label>
              <label className="setting-row">
                <span>
                  Apariencia
                  <small>Ctrl + Shift + L alterna claro y oscuro.</small>
                </span>
                <Selector value={theme} onChange={(e) => aplicarTema(e.target.value as ThemePref)}>
                  <option value="system">Usar la del sistema</option>
                  <option value="light">Claro</option>
                  <option value="dark">Oscuro</option>
                </Selector>
              </label>
              <div className="setting-row">
                <span>
                  Ligaduras al escribir
                  <small>
                    <code>-&gt;</code> → «→», <code>&lt;-</code> → «←», <code>=&gt;</code> → «⇒», <code>&lt;=</code> → «≤», <code>!=</code> → «≠», <code>--</code> → «—», <code>(c)</code> → «©». Retroceso justo después lo deshace.
                  </small>
                </span>
                <Switch label="Ligaduras al escribir" checked={textLig} onChange={(v) => textLigaturesAtom.set(v)} />
              </div>
              <div className="setting-row">
                <span>
                  Ligaduras en el código
                  <small>En los bloques de código, <code>-&gt;</code>, <code>!=</code> o <code>&gt;=</code> se ven unidos (JetBrains Mono). El texto no cambia.</small>
                </span>
                <Switch label="Ligaduras en el código" checked={codeLig} onChange={(v) => codeLigaturesAtom.set(v)} />
              </div>
            </>
          )}
          {tab === "data" && (
            <>
              <h2>Datos y copias de seguridad</h2>
              <p className="muted">
                Todo se guarda en este dispositivo, sin servidor: {isTauri() ? "en una base de datos SQLite local" : "en IndexedDB del navegador"}.
                {dbPath && (
                  <>
                    <br />
                    <code className="path">{dbPath}</code>
                  </>
                )}
              </p>
              <div className="stats">
                <div><strong>{counts.pages}</strong><span>páginas</span></div>
                <div><strong>{counts.blocks}</strong><span>registros de bloque</span></div>
                <div><strong>{counts.dbs}</strong><span>bases de datos</span></div>
              </div>
              <label className="setting-row">
                <span>
                  Preparar la exportación a PDF al iniciar
                  <small>Descarga el motor de maquetación y las fuentes en segundo plano (una sola vez) para que exportar sea inmediato y funcione sin conexión.</small>
                </span>
                <Switch
                  label="Preparar la exportación a PDF al iniciar"
                  checked={pdfPreload}
                  onChange={(v) => {
                    setPdfPreload(v);
                    writePref("pdfPreload", v);
                  }}
                />
              </label>
              <div className="setting-row">
                <span>
                  Exportar copia de seguridad
                  <small>Un archivo JSON con todo el espacio de trabajo.</small>
                </span>
                <button
                  className="btn"
                  onClick={async () => {
                    const ok = await saveTextFile(`bloques-copia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportBackup()), "application/json");
                    if (ok) toast("Copia exportada");
                  }}
                >
                  <Icon.download /> Exportar
                </button>
              </div>
              <div className="setting-row">
                <span>
                  Restaurar copia de seguridad
                  <small>Sustituye todo el contenido actual por el de la copia.</small>
                </span>
                <button
                  className="btn danger"
                  onClick={async () => {
                    const [f] = await pickFiles(".json,application/json");
                    if (!f) return;
                    if (!(await confirmDialog("Esto sustituirá todo tu espacio actual por el de la copia. ¿Continuar?", { danger: true, confirmLabel: "Restaurar" }))) return;
                    try {
                      importBackup(await f.text());
                      await store.flush();
                      toast("Copia restaurada");
                      location.hash = "";
                      location.reload();
                    } catch (e) {
                      toast((e as Error).message);
                    }
                  }}
                >
                  <Icon.upload /> Restaurar
                </button>
              </div>
            </>
          )}
          {tab === "keys" && (
            <>
              <h2>Atajos de teclado</h2>
              <table className="shortcuts">
                <tbody>
                  {SHORTCUTS.map(([k, d]) => (
                    <tr key={k}>
                      <td><kbd>{k}</kbd></td>
                      <td>{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {tab === "about" && (
            <>
              <h2>Bloques</h2>
              <p>Espacio de trabajo de bloques <em>local-first</em> para web, Windows, macOS y Linux.</p>
              <p className="muted">
                Implementación propia inspirada en el modelo de datos público de Notion (bloques, operaciones y transacciones). No usa código, recursos ni marca de Notion. Ver
                <code> docs/ANALISIS.md</code>.
              </p>
              <p className="muted">Versión 0.1.0 · Almacenamiento: {store.persistence?.name ?? "memoria"}</p>
            </>
          )}
        </section>
      </div>
    </Modal>
  );
}

