// Pizarra: un lienzo que ocupa toda la vista, con bloques de la app como tarjetas libres.
// La página guarda el dibujo y cada tarjeta es un bloque `column` (posición en format.pz) con bloques normales dentro:
// así Intro, «/» y borrar funcionan como en un apunte, y una tarjeta sin bloques desaparece sola.
// Viaja a los estudiantes por el mismo camino protegido que los apuntes.
import { useEffect, useRef, useState, type PointerEvent as RP } from "react";
import * as A from "../../core/actions";
import { store, useRecord, useStoreVersion } from "../../core/store";
import type { Block, ID } from "../../core/types";
import { CanvasBlock, type View } from "../canvas/CanvasBlock";
import { BlockList } from "../editor/BlockView";
import { SLASH_ITEMS } from "../editor/commands";
import { useBlockSelection } from "../PageView";
import { datosAtom, recargarDatos } from "../plataforma/almacen";
import { api } from "../plataforma/api";
import { marcaPizarra, subirPizarra } from "../plataforma/material";
import { navegarCurso, navegarCursos, readPref, requestFocus, selectionAtom, soloLecturaAtom, useAtom, writePref } from "../state";
import { Icon, Glifo } from "../icons";

const ANCHO = 380;
const ESPERA_GUARDADO = 10_000;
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
          <Icon.grip className="ico" />
          <button onPointerDown={(e) => e.stopPropagation()} onClick={() => A.deleteBlocks([b.id])} aria-label="Eliminar tarjeta" title="Eliminar tarjeta">
            <Icon.close className="ico" size={14} />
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

type Guardado = "listo" | "pendiente" | "subiendo" | "error";

/** Los cambios llegan solos a los estudiantes y a tus otros dispositivos, tras unos segundos sin dibujar o al salir. */
function useGuardadoPizarra(pageId: ID, cursoId: string | undefined, titulo: string, tituloGuardado: string | undefined) {
  const [estado, setEstado] = useState<Guardado>("listo");
  const ultima = useRef(cursoId ? marcaPizarra(pageId) : 0);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  const datos = useRef({ cursoId, titulo, tituloGuardado });
  datos.current = { cursoId, titulo, tituloGuardado };
  const subir = async () => {
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = null;
    const d = datos.current;
    if (!d.cursoId) return;
    const marca = marcaPizarra(pageId);
    setEstado("subiendo");
    try {
      await subirPizarra(pageId);
      ultima.current = marca;
      if (d.titulo !== d.tituloGuardado) {
        await api("/api/datos/tituloPizarra", { paraleloId: d.cursoId, id: pageId, titulo: d.titulo });
        await recargarDatos();
      }
      setEstado(marcaPizarra(pageId) > marca ? "pendiente" : "listo");
    } catch {
      setEstado("error");
    }
  };
  const version = store.version;
  useEffect(() => {
    if (!cursoId || marcaPizarra(pageId) <= ultima.current) return;
    setEstado((e) => (e === "subiendo" ? e : "pendiente"));
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => void subir(), ESPERA_GUARDADO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, cursoId]);
  // Al salir no se pierde lo que estaba por subirse.
  useEffect(
    () => () => {
      if (reloj.current) void subir();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return { estado, subir };
}

function Barra({ page, entrada, setEntrada, nueva, cursoId, guardado }: { page: Block; entrada: Entrada; setEntrada: (e: Entrada) => void; nueva: (run?: (typeof SLASH_ITEMS)[number]) => void; cursoId?: string; guardado: { estado: Guardado; subir: () => Promise<void> } }) {
  const [menu, setMenu] = useState(false);
  const opciones = SLASH_ITEMS.filter((i) => GRUPOS.includes(i.group) && !FUERA.has(i.id));
  const ETIQUETA: Record<Guardado, string> = { listo: "Guardada para estudiantes", pendiente: "Guardar ahora", subiendo: "Guardando…", error: "No se guardó: reintentar" };
  return (
    <div className="pz-barra" onPointerDown={(e) => e.stopPropagation()}>
      <button className="pz-boton" onClick={() => (cursoId ? navegarCurso(cursoId, "pizarras") : navegarCursos())} aria-label="Volver a las pizarras" title="Volver a las pizarras">
        <Icon.arrowLeft className="ico" />
      </button>
      <input className="pz-titulo" aria-label="Título de la pizarra" placeholder="Sin título" value={A.pageTitle(page)} onChange={(e) => A.setTitle(page.id, [[e.target.value]])} />
      <div className="pz-mas">
        <button className="pz-boton principal" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Icon.plus className="ico" /> Bloque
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
                <span aria-hidden="true"><Glifo texto={o.glyph} /></span> {o.label}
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
      {cursoId && (
        <button className={`pz-boton pz-guardado ${guardado.estado}`} disabled={guardado.estado === "listo" || guardado.estado === "subiendo"} onClick={() => void guardado.subir()} title="Los cambios se guardan solos tras unos segundos; tus estudiantes los ven al abrir la pizarra">
          {ETIQUETA[guardado.estado]}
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
  const curso = useAtom(datosAtom).paralelos.find((p) => p.pizarras?.some((z) => z.id === pageId));
  const guardado = useGuardadoPizarra(pageId, solo ? undefined : curso?.id, page ? A.pageTitle(page) : "", curso?.pizarras?.find((z) => z.id === pageId)?.titulo);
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
          barra: soloLectura ? undefined : <Barra page={page} entrada={entrada} setEntrada={setEntrada} nueva={nueva} cursoId={curso?.id} guardado={guardado} />,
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
