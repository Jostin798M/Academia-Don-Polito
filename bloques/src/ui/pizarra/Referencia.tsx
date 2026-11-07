// Tarjetas de referencia de la pizarra: muestran un apunte o un ejercicio tal como está, sin poder editarlo.
// Desbloqueadas se desplazan por dentro; bloqueadas quedan fijas bajo el dibujo para resolver encima.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import * as A from "../../core/actions";
import { store } from "../../core/store";
import type { Block, CopiaEjercicio, ID } from "../../core/types";
import { BlockList } from "../editor/BlockView";
import { Icon } from "../icons";
import { EnLinea } from "../practica/Practica";
import { materiaAtom, type Ejercicio } from "../practica/modelo";
import { useAtom } from "../state";

export type Ref = NonNullable<Block["format"]["ref"]>;

export const REF_ANCHO = 560;
export const REF_ALTO = 440;

/** Crea la tarjeta vacía; el selector flotante elige qué muestra. */
export function crearReferencia(pageId: ID, tipo: Ref["tipo"], x: number, y: number): ID {
  const col = A.makeBlock("column", pageId, "block", { format: { pz: { x, y, w: REF_ANCHO, h: REF_ALTO }, ref: { tipo, id: "" } } });
  store.transact([A.setOp("block", col.id, [], col), { table: "block", id: pageId, path: ["content"], command: "listAfter", args: { id: col.id } }]);
  return col.id;
}

/** Ejercicios que esta persona tiene: el profesor, todos; un estudiante, solo los de sus temas. */
function useEjercicios() {
  const m = useAtom(materiaAtom);
  return useMemo(() => {
    const grupos = [...(m?.temas ?? []).map((t) => ({ titulo: `Tema ${t.tema}: ${t.titulo}`, ejercicios: t.ejercicios })), ...(m?.bancoTareas ?? []).map((t) => ({ titulo: `Tareas · Tema ${t.tema}: ${t.titulo}`, ejercicios: t.ejercicios }))];
    return grupos.filter((g) => g.ejercicios.length);
  }, [m]);
}

export function buscarEjercicio(grupos: { ejercicios: Ejercicio[] }[], id: string) {
  for (const g of grupos) for (const e of g.ejercicios) if (e.id === id) return e;
  return undefined;
}

export function tituloRef(ref: Ref, grupos: { ejercicios: Ejercicio[] }[]) {
  if (!ref.id) return ref.tipo === "apunte" ? "Apunte" : "Ejercicio";
  if (ref.tipo === "apunte") return A.pageTitle(store.get("block", ref.id)) || "Sin título";
  return (buscarEjercicio(grupos, ref.id) ?? ref.ejercicio)?.titulo ?? "Ejercicio";
}

export { useEjercicios };

/** Lo que se copia del ejercicio a la pizarra: solo el enunciado. */
export const copiaEjercicio = (e: Ejercicio): CopiaEjercicio => ({ tema: e.tema, nivel: e.nivel, titulo: e.titulo, enunciado: e.enunciado, codigoDado: e.codigoDado, inicial: e.inicial, archivos: e.archivos, llamadas: e.llamadas });

/** «Tema 1» antes que «Tema 10»: primero el título exacto o seguido de un separador, luego el que empieza así, luego el resto. */
function puesto(titulo: string, ruta: string, q: string) {
  if (!q) return 0;
  if (titulo.startsWith(q) && !/[\p{L}\p{N}]/u.test(titulo[q.length] ?? "")) return 0;
  if (titulo.startsWith(q)) return 1;
  if (titulo.includes(q)) return 2;
  return ruta.includes(q) ? 3 : -1;
}

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Ventana flotante para elegir el apunte o el ejercicio. */
export function SelectorRef({ tipo, pizarraId, elegir, cerrar }: { tipo: Ref["tipo"]; pizarraId: ID; elegir: (id: string) => void; cerrar: () => void }) {
  const [q, setQ] = useState("");
  const entrada = useRef<HTMLInputElement>(null);
  const grupos = useEjercicios();
  useEffect(() => entrada.current?.focus(), []);
  const n = normal(q.trim());
  const paginas = useMemo(() => {
    if (tipo !== "apunte") return [];
    const out: Block[] = [];
    for (const b of store.records.block.values()) {
      if (b.type !== "page" || !b.alive || b.format.pizarra || b.id === pizarraId) continue;
      // Solo páginas vivas: ni de la papelera ni dentro de una página borrada.
      if (A.breadcrumbs(b.id).some((x) => !x.alive)) continue;
      out.push(b);
    }
    return out.sort((a, b) => b.last_edited_time - a.last_edited_time);
  }, [tipo, pizarraId]);
  const ruta = (p: Block) =>
    A.breadcrumbs(p.id)
      .slice(0, -1)
      .map((b) => A.pageTitle(b) || "Sin título")
      .join(" / ");
  return (
    <div className="pz-selector-fondo" onPointerDown={(e) => e.target === e.currentTarget && cerrar()} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), cerrar())}>
      <div className="pz-selector" role="dialog" aria-label={tipo === "apunte" ? "Elegir apunte" : "Elegir ejercicio"} onPointerDown={(e) => e.stopPropagation()}>
        <div className="pz-selector-cab">
          <strong>{tipo === "apunte" ? "¿Qué apunte quieres mostrar?" : "¿Qué ejercicio quieres resolver?"}</strong>
          <button className="pz-boton" onClick={cerrar} aria-label="Cerrar">
            <Icon.close className="ico" size={14} />
          </button>
        </div>
        <label className="pz-selector-buscar">
          <Icon.search className="ico" />
          <input ref={entrada} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" aria-label="Buscar" />
        </label>
        <div className="pz-selector-lista">
          {tipo === "apunte" &&
            paginas
              .map((p) => [p, puesto(normal(A.pageTitle(p)), normal(ruta(p)), n)] as const)
              .filter(([, r]) => r >= 0)
              .sort((a, b) => a[1] - b[1])
              .map(([p]) => p)
              .slice(0, 80)
              .map((p) => (
                <button key={p.id} className="pz-selector-item" onClick={() => elegir(p.id)}>
                  <span className="pz-selector-icono">{A.pageIcon(p) || <Icon.page className="ico" />}</span>
                  <span>
                    {A.pageTitle(p) || "Sin título"}
                    {ruta(p) && <small className="muted">{ruta(p)}</small>}
                  </span>
                </button>
              ))}
          {tipo === "ejercicio" &&
            grupos.map((g) => {
              const lista = g.ejercicios.filter((e) => !n || normal(`${e.titulo} ${e.enunciado} ${g.titulo}`).includes(n));
              if (!lista.length) return null;
              return (
                <Fragment key={g.titulo}>
                  <h4>{g.titulo}</h4>
                  {lista.map((e) => (
                    <button key={e.id} className="pz-selector-item" onClick={() => elegir(e.id)}>
                      <span>
                        {e.titulo}
                        <small className="muted">{e.nivel}</small>
                      </span>
                    </button>
                  ))}
                </Fragment>
              );
            })}
          {tipo === "ejercicio" && !grupos.length && <p className="muted">No hay ejercicios publicados.</p>}
        </div>
      </div>
    </div>
  );
}

/** Lo que muestra la tarjeta: siempre en solo lectura. */
export function CuerpoRef({ r }: { r: Ref }) {
  const grupos = useEjercicios();
  if (r.tipo === "apunte") {
    const p = store.get("block", r.id);
    if (!p || !p.alive) return <p className="muted">Este apunte no está disponible.</p>;
    return (
      <div className="pz-ref-apunte">
        <h2>{A.pageTitle(p) || "Sin título"}</h2>
        <BlockList ids={p.content} pageId={p.id} depth={0} readOnly />
      </div>
    );
  }
  const e = buscarEjercicio(grupos, r.id) ?? r.ejercicio;
  if (!e) return <p className="muted">Este ejercicio no está disponible.</p>;
  return (
    <div className="pz-ref-ejercicio">
      <p className="muted">
        {e.tema} · {e.nivel}
      </p>
      <h2>{e.titulo}</h2>
      <p>
        <EnLinea texto={e.enunciado} />
      </p>
      {e.codigoDado && <pre className="pr-codigo">{e.codigoDado}</pre>}
      {e.inicial && <pre className="pr-codigo">{e.inicial}</pre>}
      {Object.entries(e.archivos ?? {}).map(([nombre, contenido]) => (
        <Fragment key={nombre}>
          <h3>Archivo {nombre}</h3>
          <pre className="pr-codigo">{contenido}</pre>
        </Fragment>
      ))}
      {e.llamadas && (
        <>
          <h3>Se probará con</h3>
          <pre className="pr-codigo">{e.llamadas}</pre>
        </>
      )}
    </div>
  );
}
