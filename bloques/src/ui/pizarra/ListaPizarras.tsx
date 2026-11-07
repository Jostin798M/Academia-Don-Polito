// Sección «Pizarras» del profesor.
import * as A from "../../core/actions";
import { useStoreVersion } from "../../core/store";
import { sesionAtom } from "../plataforma/almacen";
import { navigate, useAtom } from "../state";

export const IconoPizarra = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="3.5" width="15" height="10.5" rx="2" />
    <path d="M6 10.5c1.4-2.6 2.6-2.6 3.4-1s1.8 1.4 3.6-1.4M7 17.5l3-3.5 3 3.5" />
  </svg>
);

export function ListaPizarras() {
  const sesion = useAtom(sesionAtom);
  useStoreVersion();
  if (sesion.rol !== "profesor") return <p className="pa-bloqueado">Esta sección es del profesor.</p>;
  const pizarras = A.getSpace().pages.map((id) => A.getBlock(id)).filter((b) => !!b?.alive && !!b.format.pizarra);
  const crear = () => {
    const p = A.createPage({ title: "Pizarra de clase" });
    A.setFormat(p.id, { pizarra: true });
    navigate(p.id);
  };
  return (
    <div className="pr-pagina pz-lista">
      <header className="pz-lista-cab">
        <div>
          <h1>Pizarras</h1>
          <p className="muted">Dibuja y coloca bloques en un lienzo entero. Para que tus estudiantes la vean, agrégala a un módulo como apunte.</p>
        </div>
        <button className="btn primary" onClick={crear}>
          Nueva pizarra
        </button>
      </header>
      {pizarras.length === 0 && <p className="muted">Aún no tienes pizarras.</p>}
      <div className="pz-rejilla">
        {pizarras.map((p) => (
          <div key={p!.id} className="pz-ficha">
            <button className="pz-abrir" onClick={() => navigate(p!.id)}>
              <IconoPizarra size={22} />
              <strong>{A.pageTitle(p!) || "Sin título"}</strong>
              <small className="muted">Editada el {new Date(p!.last_edited_time).toLocaleDateString("es-EC")}</small>
            </button>
            <button className="btn ghost sm" onClick={() => A.deleteBlocks([p!.id])} aria-label={`Enviar a la papelera ${A.pageTitle(p!)}`}>
              A la papelera
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
