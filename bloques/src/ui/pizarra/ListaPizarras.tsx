// Sección «Pizarras» de un curso. El profesor las crea y edita; el estudiante solo las abre para verlas.
import * as A from "../../core/actions";
import { store, useStoreVersion } from "../../core/store";
import { datosAtom, recargarDatos } from "../plataforma/almacen";
import { api } from "../plataforma/api";
import { subirPizarra } from "../plataforma/material";
import type { Paralelo } from "../plataforma/modelo";
import { ControlSeccion } from "../plataforma/Parciales";
import { navegarCurso, toast, useAtom } from "../state";

export const IconoPizarra = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="3.5" width="15" height="10.5" rx="2" />
    <path d="M6 10.5c1.4-2.6 2.6-2.6 3.4-1s1.8 1.4 3.6-1.4M7 17.5l3-3.5 3 3.5" />
  </svg>
);

export function ListaPizarras({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  useStoreVersion();
  const datos = useAtom(datosAtom);
  const lista = curso.pizarras ?? [];
  // Pizarras de este dispositivo que aún no pertenecen a ningún curso.
  const usadas = new Set(datos.paralelos.flatMap((p) => (p.pizarras ?? []).map((z) => z.id)));
  const sueltas = profesor ? A.getSpace().pages.map((id) => A.getBlock(id)).filter((b) => !!b?.alive && !!b.format.pizarra && !usadas.has(b.id)) : [];
  const vincular = async (id: string, titulo: string) => {
    await api("/api/datos/agregarPizarra", { paraleloId: curso.id, id, titulo });
    await recargarDatos();
    await subirPizarra(id);
    navegarCurso(curso.id, "pizarras", id);
  };
  const crear = () => {
    const p = A.createPage({ title: "Pizarra de clase" });
    A.setFormat(p.id, { pizarra: true });
    vincular(p.id, "Pizarra de clase").catch(() => toast("No se pudo crear la pizarra"));
  };
  const quitar = (id: string, titulo: string) => {
    if (!confirm(`¿Eliminar la pizarra «${titulo}»? Tus estudiantes dejarán de verla.`)) return;
    api("/api/datos/quitarPizarra", { paraleloId: curso.id, id })
      .then(() => recargarDatos())
      .then(() => {
        if (store.get("block", id)) A.deleteBlocks([id]);
      })
      .catch(() => toast("No se pudo eliminar la pizarra"));
  };
  return (
    <div className="pz-lista">
      {profesor && <ControlSeccion curso={curso} seccion="pizarras" nombre="Pizarras" />}
      {profesor && (
        <div className="pz-lista-cab">
          <p className="muted">Dibuja y coloca bloques en un lienzo entero. Tus estudiantes de este curso pueden verlas, pero no editarlas.</p>
          <button className="btn primary" onClick={crear}>
            Nueva pizarra
          </button>
        </div>
      )}
      {lista.length === 0 && <p className="muted">{profesor ? "Este curso aún no tiene pizarras." : "Tu profesor aún no ha compartido pizarras."}</p>}
      <div className="pz-rejilla">
        {lista.map((z) => (
          <div key={z.id} className="pz-ficha">
            <button className="pz-abrir" onClick={() => navegarCurso(curso.id, "pizarras", z.id)}>
              <IconoPizarra size={22} />
              <strong>{z.titulo || "Sin título"}</strong>
            </button>
            {profesor && (
              <button className="btn ghost sm" onClick={() => quitar(z.id, z.titulo)} aria-label={`Eliminar ${z.titulo}`}>
                Eliminar
              </button>
            )}
          </div>
        ))}
      </div>
      {sueltas.length > 0 && (
        <>
          <h2 className="pz-sueltas">Sin curso</h2>
          <p className="muted">Las creaste antes de que las pizarras fueran de cada curso.</p>
          <div className="pz-rejilla">
            {sueltas.map((p) => (
              <div key={p!.id} className="pz-ficha">
                <strong>{A.pageTitle(p!) || "Sin título"}</strong>
                <button className="btn sm" onClick={() => void vincular(p!.id, A.pageTitle(p!)).catch(() => toast("No se pudo agregar la pizarra"))}>
                  Agregar a este curso
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
