import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import * as A from "./core/actions";
import { store, useStoreVersion } from "./core/store";
import { DialogHost } from "./ui/Dialog";
import { PdfExportDialog } from "./ui/PdfExport";
import { FormatToolbar } from "./ui/editor/FormatToolbar";
import { InlineMenu } from "./ui/editor/InlineMenu";
import { Icon } from "./ui/icons";
import { SearchModal } from "./ui/Search";
import { SettingsModal } from "./ui/Settings";
import { Sidebar } from "./ui/Sidebar";
import { cargarMateria, materiaAtom, plataformaListaAtom } from "./ui/practica/modelo";
import { Practica } from "./ui/practica/Practica";
import { Curso, Tablero } from "./ui/plataforma/Cursos";
import { puedeVerPagina } from "./ui/plataforma/duenos";
import { Acceso, CambioObligatorio, MiCuenta } from "./ui/plataforma/Acceso";
import { vigilarSesion } from "./ui/plataforma/cuentas";
import { NavMovil } from "./ui/plataforma/NavMovil";
import { BurbujaFeedback, Buzon } from "./ui/plataforma/Feedback";
import { Registro } from "./ui/plataforma/Registro";
import { TransicionSesion } from "./ui/plataforma/TransicionSesion";
import { Usuarios } from "./ui/plataforma/Usuarios";
import { EsqueletoApp, EsqueletoApunte, EsqueletoCurso, EsqueletoExamen, EsqueletoTablero, Legal, NoEncontrada } from "./ui/plataforma/Paginas";
import { datosListosAtom, sesionAtom } from "./ui/plataforma/almacen";
import { RendirExamen } from "./ui/plataforma/ExamenEstudiante";
import { isTauri } from "./persistence";
import {
  navegarCursos,
  navigate,
  peekAtom,
  requestFocus,
  routeAtom,
  searchOpenAtom,
  sidebarOpenAtom,
  sidebarWidthAtom,
  soloLecturaAtom,
  aplicarTema,
  themeAtom,
  titleKey,
  toast,
  toastsAtom,
  useAtom,
  codeLigaturesAtom,
} from "./ui/state";
import { Topbar } from "./ui/Topbar";
import { ListaPizarras } from "./ui/pizarra/ListaPizarras";

// El editor pesa mucho: se descarga al abrir una página, no en la entrada.
const PageView = lazy(() => import("./ui/PageView").then((m) => ({ default: m.PageView })));
const PeekPanel = lazy(() => import("./ui/PageView").then((m) => ({ default: m.PeekPanel })));

function useTheme() {
  const theme = useAtom(themeAtom);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.dataset.theme = theme;
  }, [theme]);
  const codeLigatures = useAtom(codeLigaturesAtom);
  useEffect(() => {
    document.documentElement.classList.toggle("no-code-ligatures", !codeLigatures);
  }, [codeLigatures]);
}

function effectiveDark() {
  const t = themeAtom.get();
  return t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

function isTextInput(el: Element | null) {
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && (el as HTMLInputElement).type !== "checkbox");
}

/** Soltar un archivo fuera de una zona preparada no debe abrirlo en lugar de la app. */
function useNoFileNavigation() {
  useEffect(() => {
    const stop = (e: DragEvent) => {
      if ([...(e.dataTransfer?.types ?? [])].includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);
}

function useGlobalShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      // En un apunte protegido, los atajos los gestiona esa vista.
      if (soloLecturaAtom.get()) return;
      // Deshacer/rehacer usa el historial de transacciones, también dentro del editor.
      if (k === "z" && !isTextInput(document.activeElement)) {
        e.preventDefault();
        const ok = e.shiftKey ? store.redo() : store.undo();
        if (!ok) toast(e.shiftKey ? "Nada que rehacer" : "Nada que deshacer", undefined, 1500);
        return;
      }
      if (k === "y" && !e.shiftKey && !isTextInput(document.activeElement)) {
        e.preventDefault();
        store.redo();
        return;
      }
      if ((k === "k" && !(document.activeElement as HTMLElement)?.isContentEditable) || k === "p") {
        // Ctrl+K dentro del editor con selección es "enlace"; se gestiona allí.
        const sel = window.getSelection();
        if (k === "k" && sel && !sel.isCollapsed) return;
        e.preventDefault();
        searchOpenAtom.set(true);
        return;
      }
      if (k === "\\") {
        e.preventDefault();
        sidebarOpenAtom.set(!sidebarOpenAtom.get());
        return;
      }
      if (e.shiftKey && k === "l") {
        e.preventDefault();
        aplicarTema(effectiveDark() ? "light" : "dark");
        return;
      }
      if ((k === "n" && e.altKey) || (k === "n" && !e.shiftKey && isTauri())) {
        e.preventDefault();
        const p = A.createPage();
        navigate(p.id);
        requestFocus(titleKey(p.id), "start");
        return;
      }
      if (e.key === "[" || e.key === "]") {
        e.preventDefault();
        if (e.key === "[") history.back();
        else history.forward();
        return;
      }
      if (e.shiftKey && k === "u") {
        const id = routeAtom.get().pageId;
        const b = A.getBlock(id);
        const parent = b && A.logicalParent(b);
        const up = parent && A.pageOf(parent.id);
        if (up) {
          e.preventDefault();
          navigate(up.id);
        }
        return;
      }
      if (k === "l" && !e.shiftKey && !(document.activeElement as HTMLElement)?.isContentEditable) {
        const id = routeAtom.get().pageId;
        if (id) {
          e.preventDefault();
          void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/p/${id}`);
          toast("Enlace copiado");
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}

function Toasts() {
  const toasts = useAtom(toastsAtom);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <span>{t.text}</span>
          {t.action && (
            <button
              className="btn sm"
              onClick={() => {
                t.action!.run();
                toastsAtom.set((x) => x.filter((y) => y.id !== t.id));
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function Welcome() {
  return (
    <div className="welcome">
      <div className="welcome-icon">
        <Icon.page size={40} />
      </div>
      <h1>Tu espacio está vacío</h1>
      <p className="muted">Crea una página para empezar.</p>
      <button
        className="btn primary"
        onClick={() => {
          const p = A.createPage();
          navigate(p.id);
          requestFocus(titleKey(p.id), "start");
        }}
      >
        <Icon.plus /> Nueva página
      </button>
    </div>
  );
}

/** Con plataforma, nada se muestra sin iniciar sesión. Sin plataforma, Bloques funciona como siempre. */
export default function App() {
  useTheme();
  const lista = useAtom(plataformaListaAtom);
  const materia = useAtom(materiaAtom);
  const sesion = useAtom(sesionAtom);
  const route = useAtom(routeAtom);
  useEffect(() => void cargarMateria(), []);
  // La identidad de la academia solo se aplica si este servidor es la plataforma.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-marca", !!materia);
  }, [materia]);
  // Vigila la sesión mientras haya una abierta.
  const conSesion = !!materia && sesion.rol !== "anonimo";
  useEffect(() => (conSesion ? vigilarSesion() : undefined), [conSesion]);
  if (!lista) return <EsqueletoApp />;
  const contenido = materia && route.registro ? <Registro /> : materia && route.legal ? <Legal /> : materia && sesion.rol === "anonimo" ? <Acceso /> : materia && sesion.debeCambiar ? <CambioObligatorio /> : <Espacio />;
  return (
    <>
      {contenido}
      {materia && <TransicionSesion />}
    </>
  );
}

function Espacio() {
  const sesion = useAtom(sesionAtom);
  useGlobalShortcuts();
  useNoFileNavigation();
  useStoreVersion();
  const route = useAtom(routeAtom);
  const peek = useAtom(peekAtom);
  const sidebarOpen = useAtom(sidebarOpenAtom);
  const sidebarAncho = useAtom(sidebarWidthAtom);
  const datosListos = useAtom(datosListosAtom);
  // El contenido solo se anima cuando la barra se abre o se cierra, no al cargar la página.
  const [sbMovida, setSbMovida] = useState(false);
  const sbInicial = useRef(sidebarOpen);
  useEffect(() => {
    if (sidebarOpen !== sbInicial.current) setSbMovida(true);
  }, [sidebarOpen]);
  const space = A.getSpace();
  const materia = useAtom(materiaAtom);
  const pedida = A.getBlock(route.pageId);
  // Una página ajena no se abre aunque se conozca su dirección.
  const page = pedida && puedeVerPagina(pedida.id) ? pedida : undefined;
  const claveVista = route.pizarras ? "pizarras" : route.buzon ? "buzon" : route.curso ? route.curso : (route.pageId ?? route.ejercicio ?? route.examen ?? (route.cursos ? "cursos" : route.cuenta ? "cuenta" : route.usuarios ? "usuarios" : "otro"));
  const vistaPlataforma = route.practica || route.cursos || route.curso || route.examen || route.cuenta || route.usuarios || route.buzon || route.pizarras;

  // Sin ruta válida: abre la página reciente o la primera.
  useEffect(() => {
    if (page || vistaPlataforma) return;
    if (materia) {
      if (!route.pageId && !route.nf) navegarCursos({ replace: true });
    }
    else if (space.pages.length) navigate(space.pages[0], { replace: true });
  }, [page, vistaPlataforma, materia, space.pages, route.pageId, route.nf]);

  // Ir a un bloque concreto (#/p/<página>#<bloque>), resaltándolo un momento.
  useEffect(() => {
    if (!route.blockId) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`[data-block-id="${route.blockId}"]`);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.classList.add("flash");
      setTimeout(() => el.classList.remove("flash"), 1600);
    }, 60);
    return () => clearTimeout(t);
  }, [route.blockId, route.pageId]);

  useEffect(() => {
    const t = A.pageTitle(page);
    const app = materia ? "Academia Don Polito" : "Bloques";
    document.title = route.examen ? `Examen · ${app}` : route.cursos || route.curso ? `Mis cursos · ${app}` : route.pizarras ? `Pizarras · ${app}` : route.buzon ? `Comentarios · ${app}` : route.usuarios ? `Usuarios · ${app}` : route.cuenta ? `Mi cuenta · ${app}` : route.practica ? `Ejercicios · ${app}` : page ? `${A.pageIcon(page) ? A.pageIcon(page) + " " : ""}${t || "Sin título"} · ${app}` : app;
  });

  return (
    <div className={`app${peek ? " has-peek" : ""}${sbMovida ? " sb-movida" : ""}`} style={materia ? ({ "--sb-ancho": `${sidebarAncho}px` } as CSSProperties) : undefined}>
      <Sidebar />
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => sidebarOpenAtom.set(false)} />}
      <main className="main">
        <Topbar pageId={page?.id ?? null} />
        <div className="main-scroll">
          <div key={materia ? claveVista : undefined} className={materia ? "vista" : "vista-base"}>
            {materia && !datosListos && (route.cursos || route.curso || route.examen) ? route.cursos ? <EsqueletoTablero /> : route.examen ? <EsqueletoExamen /> : <EsqueletoCurso seccion={route.seccion} /> : materia && (route.nf || (route.pageId && !page)) ? <NoEncontrada /> : route.pizarras ? <ListaPizarras /> : route.buzon ? <Buzon /> : route.usuarios ? <Usuarios /> : route.cuenta ? <MiCuenta /> : route.examen ? <RendirExamen /> : route.cursos ? <Tablero /> : route.curso ? <Curso /> : route.practica ? <Practica /> : page ? <Suspense fallback={<EsqueletoApunte />}><PageView key={page.id} pageId={page.id} /></Suspense> : <Welcome />}
          </div>
        </div>
        {materia && <NavMovil />}
        {materia && sesion.rol === "estudiante" && !route.examen && <BurbujaFeedback />}
      </main>
      <Suspense fallback={null}><PeekPanel /></Suspense>
      <InlineMenu />
      <FormatToolbar />
      <SearchModal />
      <SettingsModal />
      <Toasts />
      <DialogHost />
      <PdfExportDialog />
    </div>
  );
}
