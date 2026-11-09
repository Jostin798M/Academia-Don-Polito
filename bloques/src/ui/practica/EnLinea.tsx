// Texto en línea de enunciados y opciones: `código`, **negrita**, fórmulas $…$ y saltos de línea.
import katex from "katex";
import { Fragment, type ReactNode } from "react";

/** Texto con `código`, **negrita**, fórmulas $\bar{x}$ y saltos de línea. */
export function EnLinea({ texto, saltos = true }: { texto: string; saltos?: boolean }) {
  const partes: ReactNode[] = texto.split(/(`[^`]+`|\*\*[^*]+\*\*|\$[^$\n]+\$)/).map((p, i) => {
    if (p.startsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.length > 2 && p.startsWith("$") && p.endsWith("$")) return <span key={i} className="pr-formula" dangerouslySetInnerHTML={{ __html: katex.renderToString(p.slice(1, -1), { throwOnError: false }) }} />;
    // Sin saltos: el texto queda tal cual (las opciones de examen ya muestran sus saltos con CSS).
    if (!saltos) return <Fragment key={i}>{p}</Fragment>;
    const lineas = p.split("\n");
    return (
      <Fragment key={i}>
        {lineas.map((l, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {l}
          </Fragment>
        ))}
      </Fragment>
    );
  });
  return <>{partes}</>;
}

