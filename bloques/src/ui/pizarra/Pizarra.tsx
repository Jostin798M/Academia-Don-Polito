// Pizarra: un lienzo que ocupa toda la vista, con bloques de la app como tarjetas libres.
// La página guarda el dibujo y cada tarjeta es un bloque `column` (posición en format.pz) con bloques normales dentro:
// así Intro, «/» y borrar funcionan como en un apunte, y una tarjeta sin bloques desaparece sola.
// Viaja a los estudiantes por el mismo camino protegido que los apuntes.
import { useRef, useState, type PointerEvent as RP } from "react";
import * as A from "../../core/actions";
import { store, useRecord, useStoreVersion } from "../../core/store";
import type { Block, ID } from "../../core/types";
import { CanvasBlock, type View } from "../canvas/CanvasBlock";
import { BlockList } from "../editor/BlockView";
import { SLASH_ITEMS } from "../editor/commands";
import { useBlockSelection } from "../PageView";
import { datosAtom } from "../plataforma/almacen";
import { prepararApuntesDeCursos } from "../plataforma/material";
import { navegarPizarras, readPref, requestFocus, selectionAtom, soloLecturaAtom, toast, useAtom, writePref } from "../state";

const ANCHO = 380;
const GRUPOS = ["Bloques básicos", "Multimedia", "Gráficos estadísticos", "Estructuras de datos"];
const FUERA = new Set(["canvas", "page", "alias", "toc"]);

type Entrada = "mouse" | "tableta";

function crearTarjeta(pageId: ID, x: number, y: number): ID {
  const col = A.makeBlock("column", pageId, "block", { format: { pz: { x, y, w: ANCHO } } });
  const texto = A.makeBlock("text", col.id, "block");
  col.content = [texto.id];
  store.transact([
    A.setOp("block", col.id, [], col),
    A.setOp("block", texto.id, [], texto),
    { table: "block", id: pageId, path: ["content"], command: "listAfter", args: { id: col.id } },
  ]);
  return texto.id;
}

function Tarjeta({ b, pageId, zoom, editable, soloLectura }: { b: Block; pageId: ID; zoom: number; editable: boolean; soloLectura: boolean }) {
  const pz = b.format.pz ?? { x: 0, y: 0, w: ANCHO };
  // Mientras se arrastra solo cambia aquí: se guarda una vez, al soltar (un solo Ctrl+Z).
  const [vivo, setVivo] = useState<typeof pz | null>(null);
  const g = vivo ?? pz;
  const arrastrar = (e: RP<HTMLElement>, nuevo: (dx: number, dy: number) => typeof pz) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const [x0, y0] = [e.clientX, e.clientY];
    let ultimo = pz;
    const mueve = (ev: PointerEvent) => {
      ultimo = nuevo((ev.clientX - x0) / zoom, (ev.clientY - y0) / zoom);
      setVivo(ultimo);
    };
    const suelta = () => {
      el.removeEventListener("pointermove", mueve);
      el.removeEventListener("pointerup", suelta);
      el.removeEventListener("pointercancel", suelta);
      if (ultimo !== pz) A.setFormat(b.id, { pz: ultimo });
      setVivo(null);
    };
    el.addEventListener("pointermove", mueve);
    el.addEventListener("pointerup", suelta);
    el.addEventListener("pointercancel", suelta);
  };
  return (
    <div className={`pz-tarjeta${editable ? " editable" : ""}`} data-tarjeta={b.id} style={{ left: g.x, top: g.y, width: g.w }}>
      {editable && (
        <div className="pz-asa" onPointerDown={(e) => arrastrar(e, (dx, dy) => ({ ...pz, x: Math.round(pz.x + dx), y: Math.round(pz.y + dy) }))} title="Arrastra para mover la tarjeta">
          <span aria-hidden="true">⋮⋮</span>
          <button onPointerDown={(e) => e.stopPropagation()} onClick={() => A.deleteBlocks([b.id])} aria-label="Eliminar tarjeta" title="Eliminar tarjeta">
            ×
          </button>
        </div>
      )}
      <div className="pz-contenido">
        <BlockList ids={b.content} pageId={pageId} depth={0} readOnly={soloLectura} />
      </div>
      {editable && <div className="pz-ancho" title="Arrastra para cambiar el ancho" onPointerDown={(e) => arrastrar(e, (dx) => ({ ...pz, w: Math.max(180, Math.min(1400, Math.round(pz.w + dx))) }))} />}
    </div>
  );
}

function Barra({ page, entrada, setEntrada, nueva }: { page: Block; entrada: Entrada; setEntrada: (e: Entrada) => void; nueva: (run?: (typeof SLASH_ITEMS)[number]) => void }) {
  const [menu, setMenu] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const datos = useAtom(datosAtom);
  const publicada = datos.paralelos.some((p) => (p.modulos ?? []).some((m) => m.items.some((i) => i.paginaId === page.id)));
  const opciones = SLASH_ITEMS.filter((i) => GRUPOS.includes(i.group) && !FUERA.has(i.id));
  const actualizar = async () => {
    setSubiendo(true);
    try {
      await store.flush();
      await prepararApuntesDeCursos();
      toast("Tus estudiantes ya ven esta versión");
    } catch {
      toast("No se pudo actualizar: la pizarra quizá pesa demasiado por sus imágenes");
    }
    setSubiendo(false);
  };
  return (
    <div className="pz-barra" onPointerDown={(e) => e.stopPropagation()}>
      <button className="pz-boton" onClick={() => navegarPizarras()} aria-label="Volver a las pizarras" title="Volver a las pizarras">
        ←
      </button>
      <input className="pz-titulo" aria-label="Título de la pizarra" placeholder="Sin título" value={A.pageTitle(page)} onChange={(e) => A.setTitle(page.id, [[e.target.value]])} />
      <div className="pz-mas">
        <button className="pz-boton principal" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          + Bloque
        </button>
        {menu && (
          <div className="pz-menu" role="menu">
            {opciones.map((o) => (
              <button
                key={o.id}
                role="menuitem"
                onClick={() => {
                  setMenu(false);
                  nueva(o);
                }}
              >
                <span aria-hidden="true">{o.glyph}</span> {o.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="pz-entrada" role="group" aria-label="Forma de trabajar">
        {(["mouse", "tableta"] as const).map((e) => (
          <button key={e} className={entrada === e ? "on" : ""} aria-pressed={entrada === e} onClick={() => setEntrada(e)} title={e === "mouse" ? "El mouse dibuja; la rueda desplaza" : "El lápiz dibuja; los dedos mueven y hacen zoom"}>
            {e === "mouse" ? "Mouse" : "Tableta"}
          </button>
        ))}
      </div>
      {publicada && (
        <button className="pz-boton" disabled={subiendo} onClick={() => void actualizar()} title="Sube lo último para los estudiantes de los módulos donde está esta pizarra">
          {subiendo ? "Actualizando…" : "Actualizar para estudiantes"}
        </button>
      )}
    </div>
  );
}

export function Pizarra({ pageId }: { pageId: ID }) {
  const page = useRecord("block", pageId);
  const solo = useAtom(soloLecturaAtom);
  useStoreVersion();
  const [entrada, setEntradaEstado] = useState<Entrada>(() => readPref<Entrada>("pizarraEntrada", matchMedia("(pointer: coarse)").matches ? "tableta" : "mouse"));
  const setEntrada = (e: Entrada) => {
    writePref("pizarraEntrada", e);
    setEntradaEstado(e);
  };
  const capa = useRef<HTMLDivElement>(null);
  // Esc, borrar y copiar bloques seleccionados funcionan igual que en un apunte.
  useBlockSelection(pageId, capa);
  const vista = useRef<{ view: View }>({ view: { sx: 0, sy: 0, zoom: 1 } });
  if (!page) return <div className="page-missing">Esta pizarra no existe o se eliminó definitivamente.</div>;
  const soloLectura = solo || !!page.format.page_locked || !page.alive;
  const tarjetas = page.content.map((id) => A.getBlock(id)).filter((b): b is Block => !!b?.alive && b.type === "column");

  const nueva = (item?: (typeof SLASH_ITEMS)[number]) => {
    // En el centro de lo que se ve, un poco corrida para no tapar la anterior.
    const { view } = vista.current;
    const r = capa.current!.getBoundingClientRect();
    const paso = (tarjetas.length % 6) * 26;
    const id = crearTarjeta(page.id, Math.round(r.width / 2 / view.zoom - view.sx - ANCHO / 2 + paso), Math.round(r.height / 3 / view.zoom - view.sy + paso));
    if (item && item.id !== "text") item.run({ blockId: id, pageId: page.id });
    else requestFocus(id, "end");
  };

  return (
    <div className="pz-entera">
      <CanvasBlock
        blockId={page.id}
        readOnly={soloLectura}
        pizarra={{
          entrada,
          fondo: <img className="pz-tortuga" src="/materia/marca/tortuga-blanca.webp" alt="" aria-hidden="true" draggable={false} />,
          barra: soloLectura ? undefined : <Barra page={page} entrada={entrada} setEntrada={setEntrada} nueva={nueva} />,
          limites: () =>
            tarjetas.map((b) => {
              const pz = b.format.pz ?? { x: 0, y: 0, w: ANCHO };
              const el = capa.current?.querySelector<HTMLElement>(`[data-tarjeta="${b.id}"]`);
              return { x: pz.x, y: pz.y, w: pz.w, h: el?.offsetHeight ?? 80 };
            }),
          capa: ({ view, setView, tool, toWorld }) => {
            vista.current.view = view;
            const editable = !soloLectura && tool === "bloques";
            return (
              <div
                ref={capa}
                className={`pz-capa${soloLectura ? " solo" : ""}`}
                onPointerDownCapture={() => selectionAtom.get().length > 0 && selectionAtom.set([])}
                onDoubleClick={(e) => {
                  if (!editable || (e.target as HTMLElement).closest(".pz-tarjeta")) return;
                  const [x, y] = toWorld(e.clientX, e.clientY);
                  requestFocus(crearTarjeta(page.id, Math.round(x), Math.round(y)), "end");
                }}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest(".pz-tarjeta")) return;
                  (document.activeElement as HTMLElement | null)?.blur?.();
                  const el = e.currentTarget;
                  el.setPointerCapture(e.pointerId);
                  const [x0, y0, v] = [e.clientX, e.clientY, view];
                  const mueve = (ev: PointerEvent) => setView({ ...v, sx: v.sx + (ev.clientX - x0) / v.zoom, sy: v.sy + (ev.clientY - y0) / v.zoom });
                  const suelta = () => {
                    el.removeEventListener("pointermove", mueve);
                    el.removeEventListener("pointerup", suelta);
                    el.removeEventListener("pointercancel", suelta);
                  };
                  el.addEventListener("pointermove", mueve);
                  el.addEventListener("pointerup", suelta);
                  el.addEventListener("pointercancel", suelta);
                }}
              >
                <div className="pz-mundo" style={{ transform: `scale(${view.zoom}) translate(${view.sx}px, ${view.sy}px)` }}>
                  {tarjetas.map((b) => (
                    <Tarjeta key={b.id} b={b} pageId={page.id} zoom={view.zoom} editable={editable} soloLectura={soloLectura} />
                  ))}
                </div>
                {!soloLectura && !tarjetas.length && tool === "bloques" && <p className="pz-vacia">Pulsa «+ Bloque» o haz doble clic para crear una tarjeta. Elige el lápiz para dibujar.</p>}
              </div>
            );
          },
        }}
      />
    </div>
  );
}
