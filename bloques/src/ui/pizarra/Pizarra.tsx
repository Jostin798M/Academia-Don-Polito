// Pizarra: un lienzo que ocupa toda la vista, con bloques de la app como tarjetas libres.
// La página guarda el dibujo y cada tarjeta es un bloque `column` (posición en format.pz) con bloques normales dentro:
// así Intro, «/» y borrar funcionan como en un apunte, y una tarjeta sin bloques desaparece sola.
// Viaja a los estudiantes por el mismo camino protegido que los apuntes.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RP } from "react";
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
import { buscarEjercicio, copiaEjercicio, crearReferencia, CuerpoRef, REF_ALTO, SelectorRef, tituloRef, useEjercicios, type Ref } from "./Referencia";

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

type Pz = NonNullable<Block["format"]["pz"]>;

/** Mover y cambiar el tamaño: mientras se arrastra solo cambia aquí; se guarda una vez, al soltar (un solo Ctrl+Z). */
function useArrastre(b: Block, zoom: number) {
  const pz: Pz = b.format.pz ?? { x: 0, y: 0, w: ANCHO };
  const [vivo, setVivo] = useState<Pz | null>(null);
  const arrastrar = (e: RP<HTMLElement>, nuevo: (dx: number, dy: number) => Pz) => {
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
  return { pz, g: vivo ?? pz, arrastrar };
}

const ajustarZoom = (z: number) => Math.round(Math.max(0.5, Math.min(3, z)) * 20) / 20;

/** −, porcentaje y +: el zoom propio de una tarjeta. */
function ControlZoom({ z, poner }: { z: number; poner: (z: number) => void }) {
  return (
    <span className="pz-ref-zoom" role="group" aria-label="Zoom del contenido" onPointerDown={(e) => e.stopPropagation()}>
      <button onClick={() => poner(z / 1.15)} aria-label="Alejar" title="Alejar" disabled={z <= 0.5}>
        <Icon.minus className="ico" size={14} />
      </button>
      <button className="pz-ref-pct" onClick={() => poner(1)} title="Volver al 100 %">
        {Math.round(z * 100)} %
      </button>
      <button onClick={() => poner(z * 1.15)} aria-label="Acercar" title="Acercar" disabled={z >= 3}>
        <Icon.plus className="ico" size={14} />
      </button>
    </span>
  );
}

/** Ctrl + rueda sobre la tarjeta cambia su zoom, no el de la pizarra ni el del navegador. */
function useZoomRueda(el: React.RefObject<HTMLElement | null>, activo: boolean, poner: (factor: number) => void) {
  const fn = useRef(poner);
  fn.current = poner;
  useEffect(() => {
    const n = el.current;
    if (!n || !activo) return;
    const rueda = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      fn.current(Math.exp(-e.deltaY * 0.004));
    };
    n.addEventListener("wheel", rueda, { passive: false });
    return () => n.removeEventListener("wheel", rueda);
  }, [el, activo]);
}

/** Esquina para cambiar ancho y alto a la vez. */
const esquina = (pz: Pz, altoActual: number) => (dx: number, dy: number): Pz => ({ ...pz, w: Math.max(180, Math.min(1600, Math.round(pz.w + dx))), h: Math.max(80, Math.min(1600, Math.round((pz.h ?? altoActual) + dy))) });

function Tarjeta({ b, pageId, zoom, editable, soloLectura }: { b: Block; pageId: ID; zoom: number; editable: boolean; soloLectura: boolean }) {
  const { pz, g, arrastrar } = useArrastre(b, zoom);
  const caja = useRef<HTMLDivElement>(null);
  const z = pz.z ?? 1;
  const ponerZoom = (nuevo: number) => {
    const n = ajustarZoom(nuevo);
    const actual = A.getBlock(b.id)?.format.pz ?? pz;
    if (n !== (actual.z ?? 1)) A.setFormat(b.id, { pz: { ...actual, z: n === 1 ? undefined : n } });
  };
  useZoomRueda(caja, editable, (f) => ponerZoom((A.getBlock(b.id)?.format.pz?.z ?? 1) * f));
  return (
    <div ref={caja} className={`pz-tarjeta${editable ? " editable" : ""}${g.h ? " con-alto" : ""}`} data-tarjeta={b.id} style={{ left: g.x, top: g.y, width: g.w, height: g.h }}>
      {editable && (
        <div className="pz-asa" onPointerDown={(e) => arrastrar(e, (dx, dy) => ({ ...pz, x: Math.round(pz.x + dx), y: Math.round(pz.y + dy) }))} title="Arrastra para mover la tarjeta">
          <Icon.grip className="ico" />
          <ControlZoom z={z} poner={ponerZoom} />
          {pz.h && (
            <button onPointerDown={(e) => e.stopPropagation()} onClick={() => A.setFormat(b.id, { pz: { ...pz, h: undefined } })} aria-label="Alto automático" title="Alto automático: la tarjeta crece con su contenido">
              <Icon.arrowDown className="ico" size={14} />
            </button>
          )}
          <button onPointerDown={(e) => e.stopPropagation()} onClick={() => A.deleteBlocks([b.id])} aria-label="Eliminar tarjeta" title="Eliminar tarjeta">
            <Icon.close className="ico" size={14} />
          </button>
        </div>
      )}
      <div className="pz-contenido">
        <div style={z !== 1 ? { zoom: z } : undefined}>
          <BlockList ids={b.content} pageId={pageId} depth={0} readOnly={soloLectura} />
        </div>
      </div>
      {editable && <div className="pz-ancho" title="Arrastra para cambiar el ancho" onPointerDown={(e) => arrastrar(e, (dx) => ({ ...pz, w: Math.max(180, Math.min(1600, Math.round(pz.w + dx))) }))} />}
      {editable && <div className="pz-esquina" title="Arrastra para cambiar el tamaño" onPointerDown={(e) => arrastrar(e, esquina(pz, caja.current?.offsetHeight ?? 120))} />}
    </div>
  );
}

/** Tarjeta que muestra un apunte o un ejercicio. Nunca se edita lo que muestra. */
function TarjetaRef({ b, zoom, controles, cambiar }: { b: Block; zoom: number; controles: boolean; cambiar: () => void }) {
  const { pz, g, arrastrar } = useArrastre(b, zoom);
  const ref = b.format.ref as Ref;
  const grupos = useEjercicios();
  const cuerpo = useRef<HTMLDivElement>(null);
  // Bloqueada queda donde la dejó el profesor, también para el estudiante: el dibujo encima coincide.
  useLayoutEffect(() => {
    if (ref.bloqueado && cuerpo.current) cuerpo.current.scrollTop = ref.scroll ?? 0;
  });
  // Al desbloquear, la tarjeta pasa a la capa de encima y se crea de nuevo: sigue donde estaba, no al inicio.
  useLayoutEffect(() => {
    if (cuerpo.current) cuerpo.current.scrollTop = ref.scroll ?? 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const alternar = () => A.setFormat(b.id, { ref: { ...ref, bloqueado: !ref.bloqueado, scroll: Math.round(cuerpo.current?.scrollTop ?? 0) } });
  const titulo = tituloRef(ref, grupos);
  // Zoom del contenido: viaja con la pizarra; el punto de lectura se conserva en proporción.
  const z = ref.zoom ?? 1;
  const zoomRef = useRef({ ref, z });
  zoomRef.current = { ref, z };
  const ponerZoom = (nuevo: number) => {
    const { ref: actual, z: antes } = zoomRef.current;
    const n = ajustarZoom(nuevo);
    if (n === antes) return;
    A.setFormat(b.id, { ref: { ...actual, zoom: n === 1 ? undefined : n, scroll: Math.round(((cuerpo.current?.scrollTop ?? 0) * n) / antes) } });
  };
  useLayoutEffect(() => {
    if (cuerpo.current) cuerpo.current.scrollTop = ref.scroll ?? 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z]);
  // Ctrl + rueda sobre una tarjeta no bloqueada cambia su zoom, no el de la página.
  useZoomRueda(cuerpo, controles && !ref.bloqueado, (f) => ponerZoom(zoomRef.current.z * f));
  return (
    <div className={`pz-tarjeta pz-ref ${ref.bloqueado ? "bloqueada" : "pz-libre"}`} data-tarjeta={b.id} style={{ left: g.x, top: g.y, width: g.w, height: g.h ?? REF_ALTO }}>
      <div className="pz-ref-cab" onPointerDown={(e) => controles && arrastrar(e, (dx, dy) => ({ ...pz, x: Math.round(pz.x + dx), y: Math.round(pz.y + dy) }))} title={controles ? "Arrastra para mover la tarjeta" : undefined}>
        {controles && <Icon.grip className="ico" />}
        <span className="pz-ref-titulo">
          {ref.tipo === "apunte" ? "Apunte" : "Ejercicio"}: {titulo}
        </span>
        {controles ? (
          <>
            <ControlZoom z={z} poner={ponerZoom} />
            <button className={`pz-boton${ref.bloqueado ? " on" : ""}`} onPointerDown={(e) => e.stopPropagation()} onClick={alternar} aria-pressed={!!ref.bloqueado} title={ref.bloqueado ? "Bloqueado: no se desplaza y puedes dibujar encima. Pulsa para desbloquear" : "No bloqueado: puedes desplazarte por dentro. Pulsa para bloquear y dibujar encima"}>
              {ref.bloqueado ? <Icon.lock className="ico" /> : <Icon.candadoAbierto className="ico" />}
              {ref.bloqueado ? "Bloqueado" : "No bloqueado"}
            </button>
            <button className="pz-boton" onPointerDown={(e) => e.stopPropagation()} onClick={cambiar} aria-label="Cambiar lo que muestra" title="Cambiar lo que muestra">
              <Icon.turn className="ico" />
            </button>
            <button className="pz-boton" onPointerDown={(e) => e.stopPropagation()} onClick={() => A.deleteBlocks([b.id])} aria-label="Eliminar tarjeta" title="Eliminar tarjeta">
              <Icon.close className="ico" size={14} />
            </button>
          </>
        ) : (
          ref.bloqueado && <Icon.lock className="ico" />
        )}
      </div>
      <div ref={cuerpo} className="pz-ref-cuerpo">
        <div style={{ zoom: z }}>
          <CuerpoRef r={ref} />
        </div>
      </div>
      {controles && <div className="pz-esquina" title="Arrastra para cambiar el tamaño" onPointerDown={(e) => arrastrar(e, esquina(pz, REF_ALTO))} />}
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

function Barra({ page, entrada, setEntrada, nueva, referir, cursoId, guardado }: { page: Block; entrada: Entrada; setEntrada: (e: Entrada) => void; nueva: (run?: (typeof SLASH_ITEMS)[number]) => void; referir: (tipo: Ref["tipo"]) => void; cursoId?: string; guardado: { estado: Guardado; subir: () => Promise<void> } }) {
  const [menu, setMenu] = useState(false);
  const opciones = SLASH_ITEMS.filter((i) => GRUPOS.includes(i.group) && !FUERA.has(i.id));
  // Lo que ocupa la barra (una o dos líneas): las herramientas del lienzo van justo debajo, sin taparla.
  const barra = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = barra.current;
    const lienzo = el?.closest<HTMLElement>(".canvas-block");
    if (!el || !lienzo) return;
    const medir = () => lienzo.style.setProperty("--pz-barra", `${el.offsetTop + el.offsetHeight}px`);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const ETIQUETA: Record<Guardado, string> = { listo: "Guardada para estudiantes", pendiente: "Guardar ahora", subiendo: "Guardando…", error: "No se guardó: reintentar" };
  return (
    <div ref={barra} className="pz-barra" onPointerDown={(e) => e.stopPropagation()}>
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
            <p className="pz-menu-grupo">Mostrar sin editar</p>
            <button role="menuitem" onClick={() => (setMenu(false), referir("apunte"))}>
              <span aria-hidden="true"><Icon.page className="ico" /></span> Apunte
            </button>
            <button role="menuitem" onClick={() => (setMenu(false), referir("ejercicio"))}>
              <span aria-hidden="true"><Icon.formula className="ico" /></span> Ejercicio
            </button>
            <p className="pz-menu-grupo">Bloques</p>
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
  const [eligiendo, setEligiendo] = useState<ID | null>(null);
  const grupos = useEjercicios();
  if (!page) return <div className="page-missing">Esta pizarra no existe o se eliminó definitivamente.</div>;
  const soloLectura = solo || !!page.format.page_locked || !page.alive;
  const tarjetas = page.content.map((id) => A.getBlock(id)).filter((b): b is Block => !!b?.alive && b.type === "column");
  // Las referencias desbloqueadas van sobre el dibujo para poder desplazarse; las demás, debajo.
  const copiaDe = (id: string) => {
    const e = buscarEjercicio(grupos, id);
    return e ? copiaEjercicio(e) : undefined;
  };
  const libre = (b: Block) => !!b.format.ref && !b.format.ref.bloqueado;
  const enEleccion = eligiendo ? A.getBlock(eligiendo) : undefined;
  const cerrarSelector = () => {
    // Una tarjeta que nunca eligió qué mostrar no se queda vacía.
    if (enEleccion?.alive && !enEleccion.format.ref?.id) A.deleteBlocks([enEleccion.id]);
    setEligiendo(null);
  };

  const nueva = (item?: (typeof SLASH_ITEMS)[number]) => {
    // En el centro de lo que se ve, un poco corrida para no tapar la anterior.
    const { view } = vista.current;
    const r = capa.current!.getBoundingClientRect();
    const paso = (tarjetas.length % 6) * 26;
    const id = crearTarjeta(page.id, Math.round(r.width / 2 / view.zoom - view.sx - ANCHO / 2 + paso), Math.round(r.height / 3 / view.zoom - view.sy + paso));
    if (item && item.id !== "text") item.run({ blockId: id, pageId: page.id });
    else requestFocus(id, "end");
  };
  const referir = (tipo: Ref["tipo"]) => {
    const { view } = vista.current;
    const r = capa.current!.getBoundingClientRect();
    const paso = (tarjetas.length % 6) * 26;
    setEligiendo(crearReferencia(page.id, tipo, Math.round(r.width / 2 / view.zoom - view.sx - 280 + paso), Math.round(r.height / 4 / view.zoom - view.sy + paso)));
  };
  // Los menús de un bloque (lenguaje del código, colores…) se dibujan en <body>, pero sus eventos suben por la pizarra:
  // no son clics en un espacio vacío, así que no mueven la vista ni crean tarjetas.
  const fuera = (e: { currentTarget: EventTarget; target: EventTarget }) => !(e.currentTarget as Node).contains(e.target as Node);
  const pintar = (lista: Block[], zoom: number, editable: boolean) =>
    lista.map((b) => (b.format.ref ? <TarjetaRef key={b.id} b={b} zoom={zoom} controles={!soloLectura} cambiar={() => setEligiendo(b.id)} /> : <Tarjeta key={b.id} b={b} pageId={page.id} zoom={zoom} editable={editable} soloLectura={soloLectura} />));

  return (
    <div className="pz-entera">
      <CanvasBlock
        blockId={page.id}
        readOnly={soloLectura}
        pizarra={{
          entrada,
          fondo: <img className="pz-tortuga" src="/materia/marca/tortuga-blanca.webp" alt="" aria-hidden="true" draggable={false} />,
          barra: soloLectura ? undefined : <Barra page={page} entrada={entrada} setEntrada={setEntrada} nueva={nueva} referir={referir} cursoId={curso?.id} guardado={guardado} />,
          limites: () =>
            tarjetas.map((b) => {
              const pz = b.format.pz ?? { x: 0, y: 0, w: ANCHO };
              const el = capa.current?.querySelector<HTMLElement>(`[data-tarjeta="${b.id}"]`);
              return { x: pz.x, y: pz.y, w: pz.w, h: pz.h ?? el?.offsetHeight ?? 80 };
            }),
          encima: ({ view }) => (
            <div className="pz-capa pz-encima">
              <div className="pz-mundo" style={{ transform: `scale(${view.zoom}) translate(${view.sx}px, ${view.sy}px)` }}>
                {pintar(tarjetas.filter(libre), view.zoom, false)}
              </div>
              {enEleccion?.format.ref && <SelectorRef tipo={enEleccion.format.ref.tipo} pizarraId={page.id} cerrar={cerrarSelector} elegir={(id) => (A.setFormat(enEleccion.id, { ref: { ...enEleccion.format.ref!, id, scroll: 0, ejercicio: enEleccion.format.ref!.tipo === "ejercicio" ? copiaDe(id) : undefined } }), setEligiendo(null))} />}
            </div>
          ),
          capa: ({ view, setView, tool, toWorld }) => {
            vista.current.view = view;
            const editable = !soloLectura && tool === "bloques";
            return (
              <div
                ref={capa}
                className={`pz-capa${soloLectura ? " solo" : ""}`}
                onPointerDownCapture={(e) => fuera(e) || (selectionAtom.get().length > 0 && selectionAtom.set([]))}
                onDoubleClick={(e) => {
                  if (fuera(e) || !editable || (e.target as HTMLElement).closest(".pz-tarjeta")) return;
                  const [x, y] = toWorld(e.clientX, e.clientY);
                  requestFocus(crearTarjeta(page.id, Math.round(x), Math.round(y)), "end");
                }}
                onPointerDown={(e) => {
                  if (fuera(e) || (e.target as HTMLElement).closest(".pz-tarjeta")) return;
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
                  {pintar(
                    tarjetas.filter((b) => !libre(b)),
                    view.zoom,
                    editable,
                  )}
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
