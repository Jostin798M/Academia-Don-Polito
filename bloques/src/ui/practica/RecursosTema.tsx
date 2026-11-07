// Los PDF de cada tema, en una tarjeta por tema y un recuadro por tipo, para distinguir de un vistazo diapositivas, guía y hoja.
import type { ReactNode } from "react";
import { pdfsPorTema, type PdfPublicado } from "./modelo";

const VSCODE = "https://vscode.dev/?vscode-lang=es-es";

const TIPOS: Record<string, { clase: string; ayuda: string; icono: ReactNode }> = {
  Diapositivas: {
    clase: "rc-diapositivas",
    ayuda: "Para seguir la clase",
    icono: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M12 16v4M8 20h8M8 12l3-3 2 2 3-3" />
      </>
    ),
  },
  Guías: {
    clase: "rc-guia",
    ayuda: "Teoría con ejemplos",
    icono: <path d="M12 6.5C10.5 5 8 4.5 4 4.5v14c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-14c-4 0-6.5.5-8 2zM12 6.5v14" />,
  },
  Formularios: {
    clase: "rc-formulario",
    ayuda: "Funciones y métodos, con ejemplos",
    icono: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
  },
  "Hojas de ejercicios": {
    clase: "rc-hoja",
    ayuda: "Ejercicios para resolver",
    icono: (
      <>
        <path d="M7 3h7l5 5v13H7z" />
        <path d="M14 3v5h5M10 13l1.5 1.5L14 12M10 18h6" />
      </>
    ),
  },
};

export function RecursosPorTema({ pdfs, acciones, oculto }: { pdfs: PdfPublicado[]; acciones?: (p: PdfPublicado) => ReactNode; oculto?: (archivo: string) => boolean }) {
  return (
    <>
      <section className="rc-tema">
        <h2>Sección de pruebas</h2>
        <div className="rc-tipos">
          <div className="rc-recurso rc-pruebas">
            <a className="rc-enlace" href={VSCODE} target="_blank" rel="noopener noreferrer">
              <span className="rc-icono" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
                </svg>
              </span>
              <span className="rc-texto">
                <strong>VS Code en el navegador</strong>
                <small>Un editor para escribir y probar código</small>
              </span>
              <span className="rc-formato">Abrir</span>
            </a>
          </div>
        </div>
      </section>
      {pdfsPorTema(pdfs).map((g) => (
        <section key={g.tema} className="rc-tema">
          <h2>{g.titulo}</h2>
          <div className="rc-tipos">
            {g.pdfs.map((p) => {
              const tipo = TIPOS[p.grupo];
              return (
                <div key={p.archivo} className={`rc-recurso ${tipo?.clase ?? ""}${oculto?.(p.archivo) ? " oc-apagado" : ""}`}>
                  <a className="rc-enlace" href={`/materia/pdfs/${encodeURIComponent(p.archivo)}`} target="_blank" rel="noreferrer">
                    <span className="rc-icono" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {tipo?.icono ?? <path d="M7 3h7l5 5v13H7z" />}
                      </svg>
                    </span>
                    <span className="rc-texto">
                      <strong>{p.nombre}</strong>
                      <small>{tipo?.ayuda ?? "PDF"}</small>
                    </span>
                    <span className="rc-formato">PDF</span>
                  </a>
                  {acciones && <div className="rc-acciones">{acciones(p)}</div>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
