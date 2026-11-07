import { useEffect, useState } from "react";
import * as A from "../core/actions";
import { importMarkdownAsPage } from "../core/markdown";
import { store, useRecord, useStoreVersion } from "../core/store";
import type { Block, ID } from "../core/types";
import { confirmDialog, promptDialog } from "./Dialog";
import { pickFiles } from "./files";
import { PdfEngineStatus } from "./PdfExport";
import { Icon } from "./icons";
import { MenuPopover, Popover, type Anchor } from "./Popover";
import { PagePickerPopover } from "./PagePicker";
import {
  expandedAtom,
  alternarTema,
  navegarCuenta,
  navegarLegal,
  navegarPizarras,
  navegarUsuarios,
  temaOscuro,
  navegarCurso,
  navegarCursos,
  navigate,
  routeAtom,
  searchOpenAtom,
  navegarBuzon,
  settingsOpenAtom,
  sidebarOpenAtom,
  sidebarWidthAtom,
  titleKey,
  requestFocus,
  toast,
  toggleExpanded,
  useAtom,
} from "./state";
import { materiaAtom } from "./practica/modelo";
import { datosAtom, recargarDatos, sesionAtom } from "./plataforma/almacen";
import { salir } from "./plataforma/cuentas";
import { IconoComentario, useAvisoComentarios } from "./plataforma/Feedback";
import { IconoPizarra } from "./pizarra/ListaPizarras";
import { IconoUsuarios } from "./plataforma/Usuarios";
import { cursosDe, seccionesDe } from "./plataforma/Cursos";
import { COLORES_CURSO, nombreCurso, subtituloCurso } from "./plataforma/cursos";
import { puedeVerPagina, registrarPaginas } from "./plataforma/duenos";
import type { Paralelo } from "./plataforma/modelo";

let draggingPage: ID | null = null;

function CuentaEnBarra() {
  const sesion = useAtom(sesionAtom);
  const [abierto, setAbierto] = useState(false);
  const iniciales = (sesion.nombre ?? sesion.correo ?? "?").split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("");
  return (
    <div className="sb-cuenta-caja">
      {abierto && (
        <div className="sb-cuenta-menu" role="menu">
          <button
            role="menuitem"
            onClick={() => {
              setAbierto(false);
              navegarCuenta();
            }}
          >
            Mi cuenta
          </button>
          <button
            role="menuitem"
            onClick={(e) => {
              setAbierto(false);
              alternarTema(e);
            }}
          >
            Cambiar a tema {temaOscuro() ? "claro" : "oscuro"}
          </button>
          <button
            role="menuitem"
            onClick={() => {
              setAbierto(false);
              navegarLegal("privacidad");
            }}
          >
            Privacidad y términos
          </button>
          <button
            role="menuitem"
            onClick={() => {
              registrarPaginas();
              setAbierto(false);
              void salir();
            }}
          >
            Cerrar sesión
          </button>
        </div>
      )}
      <button className="sb-cuenta" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-haspopup="menu" title={sesion.correo}>
        <span className="sb-avatar" aria-hidden="true">
          {iniciales}
        </span>
        <span className="sb-curso-texto">
          <span>{sesion.nombre ?? sesion.correo}</span>
          <small>{sesion.rol === "profesor" ? "Profesor" : sesion.correo}</small>
        </span>
      </button>
    </div>
  );
}

function CursoEnBarra({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  const route = useAtom(routeAtom);
  const activo = route.curso === curso.id;
  const [abierto, setAbierto] = useState(false);
  // Plegado por defecto; se despliega al entrar en él.
  useEffect(() => {
    if (activo) setAbierto(true);
  }, [activo]);
  const secciones = seccionesDe(profesor, curso);
  return (
    <div className="sb-curso">
      <button className={`sb-row sb-curso-nombre${activo ? " activo" : ""}`} onClick={() => setAbierto(!abierto)} aria-expanded={abierto} title={`${nombreCurso(curso)} · ${subtituloCurso(curso)}`}>
        <span className="tb-punto" style={{ background: curso.color ?? COLORES_CURSO[0] }} />
        <span className="sb-curso-texto">
          <span>{nombreCurso(curso)}</span>
          <small>{subtituloCurso(curso)}</small>
        </span>
        <span className={`sb-curso-flecha${abierto ? " abierta" : ""}`}>
          <Icon.chevronRight size={12} />
        </span>
      </button>
      <div className={`sb-plegable${abierto ? " abierto" : ""}`} inert={!abierto}>
        <div>
          {secciones.map((x) => (
            <button key={x.id} className={`sb-row sm sb-curso-seccion${activo && (route.seccion ?? "inicio") === x.id ? " active" : ""}`} onClick={() => navegarCurso(curso.id, x.id)}>
              {x.nombre}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PageItem({ id, depth, section }: { id: ID; depth: number; section: string }) {
  const b = useRecord("block", id);
  useStoreVersion();
  const expanded = useAtom(expandedAtom)[`${section}:${id}`];
  const route = useAtom(routeAtom);
  const [menu, setMenu] = useState<Anchor | null>(null);
  const [moveTo, setMoveTo] = useState<Anchor | null>(null);
  const [drop, setDrop] = useState<"before" | "after" | "inside" | null>(null);
  if (!b || !b.alive) return null;
  const isDb = b.type === "collection_view_page" || b.type === "collection_view";
  const children = isDb ? [] : A.childPages(id);
  const title = A.pageTitle(b);
  const icon = A.pageIcon(b);
  const fav = A.getSpace().favorites.includes(id);
  const active = route.pageId === id;

  const addChild = (e: React.MouseEvent) => {
    e.stopPropagation();
    const p = A.createPage({ parentId: id });
    toggleExpanded(`${section}:${id}`, true);
    navigate(p.id);
    requestFocus(titleKey(p.id), "start");
  };

  return (
    <>
      <div
        className={`sb-item${active ? " active" : ""}${drop ? ` drop-${drop}` : ""}`}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={() => navigate(id)}
        draggable
        onDragStart={(e) => {
          draggingPage = id;
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", title);
        }}
        onDragEnd={() => (draggingPage = null)}
        onContextMenu={(e) => {
          // Clic derecho en una página: el mismo menú que «…».
          e.preventDefault();
          setMenu(new DOMRect(e.clientX, e.clientY, 0, 0));
        }}
        onDragOver={(e) => {
          const dragged = draggingPage ?? null;
          const blocks = e.dataTransfer.types.includes("application/x-bloques-blocks");
          if ((!dragged || dragged === id) && !blocks) return;
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          const y = (e.clientY - r.top) / r.height;
          setDrop(blocks || isDb ? (isDb ? (y < 0.5 ? "before" : "after") : "inside") : y < 0.25 ? "before" : y > 0.75 ? "after" : "inside");
        }}
        onDragLeave={() => setDrop(null)}
        onDrop={(e) => {
          e.preventDefault();
          const where = drop;
          setDrop(null);
          const raw = e.dataTransfer.getData("application/x-bloques-blocks");
          if (raw) {
            // Bloques del editor soltados en una página de la barra lateral.
            for (const bid of JSON.parse(raw) as ID[]) A.moveBlock(bid, id, "inside");
            toast(`Movido a «${title || "Sin título"}»`);
            return;
          }
          const dragged = draggingPage;
          draggingPage = null;
          if (!dragged || !where || dragged === id) return;
          if (section === "fav") {
            // Reordenar favoritos.
            const favs = A.getSpace().favorites.filter((f) => f !== dragged);
            const i = favs.indexOf(id);
            favs.splice(where === "before" ? i : i + 1, 0, dragged);
            A.transact([A.setOp("space", A.SPACE_ID, ["favorites"], favs)]);
            return;
          }
          A.moveBlock(dragged, id, where);
          if (where === "inside") toggleExpanded(`${section}:${id}`, true);
        }}
      >
        <button
          className={`sb-chevron${children.length ? "" : " leaf"}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleExpanded(`${section}:${id}`);
          }}
          aria-label={expanded ? "Plegar" : "Desplegar"}
        >
          <Icon.chevronRight size={12} style={{ transform: expanded ? "rotate(90deg)" : undefined }} />
        </button>
        <span className="sb-icon">{icon ?? (isDb ? <Icon.table /> : <Icon.page />)}</span>
        <span className={`sb-title${title ? "" : " muted"}`}>{title || "Sin título"}</span>
        <span className="sb-actions">
          <button
            className="sb-btn"
            onClick={(e) => {
              e.stopPropagation();
              setMenu(e.currentTarget.getBoundingClientRect());
            }}
            aria-label="Más"
          >
            <Icon.dots size={14} />
          </button>
          {!isDb && (
            <button className="sb-btn" onClick={addChild} aria-label="Añadir subpágina">
              <Icon.plus size={14} />
            </button>
          )}
        </span>
      </div>
      {expanded && (
        <div className="sb-children">
          {children.map((c) => (
            <PageItem key={c.id} id={c.id} depth={depth + 1} section={section} />
          ))}
          {children.length === 0 && !isDb && (
            <div className="sb-empty" style={{ paddingLeft: 30 + depth * 14 }}>
              Sin páginas dentro
            </div>
          )}
        </div>
      )}
      {menu && (
        <MenuPopover
          anchor={menu}
          onClose={() => setMenu(null)}
          items={[
            { label: fav ? "Quitar de favoritos" : "Añadir a favoritos", icon: fav ? "starFilled" : "star", onSelect: () => A.toggleFavorite(id) },
            {
              label: "Duplicar",
              icon: "duplicate",
              onSelect: () => {
                const [n] = A.duplicateBlocks([id]);
                if (n) navigate(n);
              },
            },
            {
              label: "Renombrar",
              icon: "text",
              onSelect: () => {
                navigate(id);
                requestFocus(titleKey(id), { start: 0, end: title.length });
              },
            },
            { label: "Mover a", icon: "move", onSelect: () => setMoveTo(menu) },
            {
              label: "Copiar enlace",
              icon: "link",
              onSelect: () => {
                void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/p/${id}`);
                toast("Enlace copiado");
              },
            },
            { divider: true },
            {
              label: "Mover a la papelera",
              icon: "trash",
              danger: true,
              onSelect: () => {
                A.deleteBlocks([id]);
                toast(`«${title || "Sin título"}» en la papelera`, { label: "Deshacer", run: () => store.undo() });
              },
            },
          ]}
        />
      )}
      {moveTo && (
        <PagePickerPopover
          anchor={moveTo}
          excludeId={id}
          allowRoot
          title="Mover a…"
          onClose={() => setMoveTo(null)}
          onPick={(target) => A.movePageTo(id, target || null)}
        />
      )}
    </>
  );
}

function TrashPopover({ anchor, onClose }: { anchor: Anchor; onClose: () => void }) {
  useStoreVersion();
  const [q, setQ] = useState("");
  const items = A.trashedPages().filter((b) => (A.pageTitle(b) || "sin título").toLowerCase().includes(q.toLowerCase()));
  const where = (b: Block) => {
    const p = A.logicalParent(b);
    return p ? A.pageTitle(p) || "Sin título" : "Espacio de trabajo";
  };
  return (
    <Popover anchor={anchor} onClose={onClose} width={400} placement="right-start">
      <div className="picker trash">
        <input autoFocus className="picker-input" placeholder="Buscar en la papelera…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="menu picker-list">
          {items.length === 0 && <div className="menu-empty">La papelera está vacía</div>}
          {items.map((b) => (
            <div key={b.id} className="menu-item" onClick={() => navigate(b.id)}>
              <span className="menu-icon">{A.pageIcon(b) ?? <Icon.page />}</span>
              <span className="menu-label">
                {A.pageTitle(b) || "Sin título"}
                <span className="menu-sublabel">{where(b)}</span>
              </span>
              <button
                className="btn ghost xs"
                title="Restaurar"
                onClick={(e) => {
                  e.stopPropagation();
                  A.restorePage(b.id);
                  toast("Página restaurada");
                }}
              >
                <Icon.undo />
              </button>
              <button
                className="btn ghost xs"
                title="Eliminar definitivamente"
                onClick={async (e) => {
                  e.stopPropagation();
                  if (await confirmDialog(`¿Eliminar definitivamente «${A.pageTitle(b) || "Sin título"}»? No se puede deshacer.`, { danger: true, confirmLabel: "Eliminar" })) A.deletePermanently(b.id);
                }}
              >
                <Icon.trash />
              </button>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="pad-sm row">
            <span className="muted sm">Las páginas se quedan aquí hasta que las elimines.</span>
            <span className="spacer" />
            <button
              className="btn sm danger"
              onClick={async () => {
                if (await confirmDialog(`¿Vaciar la papelera (${items.length} elementos)? No se puede deshacer.`, { danger: true, confirmLabel: "Vaciar" })) items.forEach((b) => A.deletePermanently(b.id));
              }}
            >
              Vaciar
            </button>
          </div>
        )}
      </div>
    </Popover>
  );
}

export function Sidebar() {
  const comentariosNuevos = useAvisoComentarios(useAtom(sesionAtom).rol === "profesor");
  useStoreVersion();
  const open = useAtom(sidebarOpenAtom);
  const width = useAtom(sidebarWidthAtom);
  const route = useAtom(routeAtom);
  const materia = useAtom(materiaAtom);
  const sesion = useAtom(sesionAtom);
  const datos = useAtom(datosAtom);
  useEffect(() => void recargarDatos(), []);
  useEffect(() => registrarPaginas());
  const [trash, setTrash] = useState<Anchor | null>(null);
  const [wsMenu, setWsMenu] = useState<Anchor | null>(null);
  const space = A.getSpace();
  // En la plataforma sigue montada, para deslizarse al esconderse.
  if (!open && !materia) return null;
  const favorites = space.favorites.filter((id) => A.getBlock(id)?.alive && puedeVerPagina(id));
  // Las pizarras tienen su propia sección.
  const paginas = space.pages.filter((id) => puedeVerPagina(id) && !(materia && A.getBlock(id)?.format.pizarra));
  const activos = cursosDe(datos, sesion).filter((c) => !c.archivado);
  const newPage = () => {
    const p = A.createPage();
    navigate(p.id);
    requestFocus(titleKey(p.id), "start");
  };
  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const move = (ev: MouseEvent) => sidebarWidthAtom.set(Math.max(200, Math.min(480, ev.clientX)));
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  };
  return (
    <nav className={`sidebar${open ? "" : " cerrada"}`} style={{ width, ["--sb-ancho" as string]: `${width}px` }} aria-label="Barra lateral" inert={!open}>
      {materia ? (
        <div className="sb-cab">
          <button className="sb-marca" onClick={() => navegarCursos()} aria-label="Academia Don Polito, ir a mis cursos">
            <img className="solo-claro" loading="lazy" decoding="async" src="/materia/marca/logo-color.webp" alt="" />
            <img className="solo-oscuro" loading="lazy" decoding="async" src="/materia/marca/logo-blanco.webp" alt="" />
          </button>
          <button className="sb-btn" onClick={() => sidebarOpenAtom.set(false)} aria-label="Cerrar barra lateral" title="Cerrar barra lateral (Ctrl+\\)">
            <Icon.doubleLeft />
          </button>
        </div>
      ) : (
        <div className="sb-top">
          <button className="sb-workspace" onClick={(e) => setWsMenu(e.currentTarget.getBoundingClientRect())}>
            <span className="ws-icon">{space.icon ?? space.name.slice(0, 1).toUpperCase()}</span>
            <span className="ws-name">{space.name}</span>
            <Icon.chevronDown size={12} />
          </button>
          <button className="sb-btn" onClick={() => sidebarOpenAtom.set(false)} title="Cerrar barra lateral (Ctrl+\\)">
            <Icon.doubleLeft />
          </button>
        </div>
      )}
      <div className="sb-nav">
        <button className="sb-row" onClick={() => searchOpenAtom.set(true)}>
          <Icon.search /> Buscar <kbd>Ctrl K</kbd>
        </button>
        <button className="sb-row sb-ajustes" onClick={() => settingsOpenAtom.set(true)} aria-label="Ajustes" title="Ajustes">
          <Icon.settings /> {!materia && "Ajustes"}
        </button>
        {materia && (
          <button className={`sb-row sb-fila-cursos${route.cursos ? " active" : ""}`} onClick={() => navegarCursos()}>
            <Icon.table /> Mis cursos
          </button>
        )}
        {materia && sesion.rol === "profesor" && (
          <>
          <button className={`sb-row${route.pizarras ? " active" : ""}`} onClick={() => navegarPizarras()}>
            <IconoPizarra /> Pizarras
          </button>
          <button className={`sb-row${route.usuarios ? " active" : ""}`} onClick={() => navegarUsuarios()}>
            <IconoUsuarios /> Usuarios
          </button>
          <button className={`sb-row${route.buzon ? " active" : ""}`} onClick={() => navegarBuzon()}>
            <IconoComentario /> Comentarios
            {comentariosNuevos > 0 && <span className="fb-contador" aria-label={`${comentariosNuevos} sin leer`}>{comentariosNuevos}</span>}
          </button>
          </>
        )}
        {!materia && (
          <button className="sb-row" onClick={newPage}>
            <Icon.plus /> Nueva página <kbd>Ctrl Alt N</kbd>
          </button>
        )}
      </div>
      <div className="sb-scroll">
        {materia && (
          <div className="sb-section sb-cursos">
            {activos.map((c) => (
              <CursoEnBarra key={c.id} curso={c} profesor={sesion.rol === "profesor"} />
            ))}
          </div>
        )}
        {favorites.length > 0 && (
          <div className="sb-section">
            <div className="sb-heading">Favoritos</div>
            {favorites.map((id) => (
              <PageItem key={id} id={id} depth={0} section="fav" />
            ))}
          </div>
        )}
        <div className="sb-section">
          <div className="sb-heading row">
            {materia ? "Mis apuntes" : "Páginas"}
            <span className="spacer" />
            <button className="sb-btn" onClick={newPage} aria-label="Nueva página">
              <Icon.plus size={14} />
            </button>
          </div>
          {paginas.map((id) => (
            <PageItem key={id} id={id} depth={0} section="root" />
          ))}
          {paginas.length === 0 && <div className="sb-empty">{materia ? "Aún no hay apuntes" : "Aún no hay páginas"}</div>}
          <button className="sb-row sm" onClick={newPage}>
            <Icon.plus /> {materia ? "Añadir un apunte" : "Añadir una página"}
          </button>
        </div>
      </div>
      <div className="sb-bottom">
        {!materia && <PdfEngineStatus />}
        <div className="sb-acciones">
        <button
          className="sb-row"
          onClick={async () => {
            const files = await pickFiles(".md,.markdown,.txt,text/markdown,text/plain", true);
            let last: Block | null = null;
            for (const f of files) last = importMarkdownAsPage(await f.text(), f.name);
            if (last) {
              navigate(last.id);
              toast(files.length > 1 ? `${files.length} páginas importadas` : "Página importada");
            }
          }}
        >
          <Icon.import /> Importar
        </button>
        <button className="sb-row" onClick={(e) => setTrash(e.currentTarget.getBoundingClientRect())}>
          <Icon.trash /> Papelera
        </button>
        </div>
        {materia && <CuentaEnBarra />}
      </div>
      <div className="sb-resize" onMouseDown={startResize} onDoubleClick={() => sidebarWidthAtom.set(248)} />
      {trash && <TrashPopover anchor={trash} onClose={() => setTrash(null)} />}
      {wsMenu && (
        <MenuPopover
          anchor={wsMenu}
          onClose={() => setWsMenu(null)}
          items={[
            {
              label: "Renombrar espacio",
              icon: "text",
              onSelect: async () => {
                const name = await promptDialog("Nombre del espacio de trabajo", space.name);
                if (name?.trim()) A.transact([A.setOp("space", A.SPACE_ID, ["name"], name.trim())]);
              },
            },
            { label: "Ajustes", icon: "settings", onSelect: () => settingsOpenAtom.set(true) },
          ]}
        />
      )}
    </nav>
  );
}
