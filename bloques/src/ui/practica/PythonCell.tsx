// Barra «Ejecutar» y salida de un bloque de código Python, como una celda de cuaderno.
// Cada celda corre sola: no comparte variables con las demás.
import { useState } from "react";
import { ejecutarPython, leerEntradas, TEXTO_ESTADO, usaInput } from "../../python/client";
import type { PythonResult } from "../../python/protocol";
import { Icon } from "../icons";

export function PythonCell({ codigo }: { codigo: string }) {
  const [entradas, setEntradas] = useState("");
  const [estado, setEstado] = useState("");
  const [resultado, setResultado] = useState<PythonResult | null>(null);
  const ocupado = estado !== "";
  const conInput = usaInput(codigo);

  const ejecutar = async () => {
    setEstado(TEXTO_ESTADO.cargando);
    const r = await ejecutarPython({ codigo, entradas: leerEntradas(entradas) }, (s) => setEstado(TEXTO_ESTADO[s]));
    setResultado(r);
    setEstado("");
  };

  return (
    <div className="py-cell" contentEditable={false}>
      {conInput && (
        <label className="py-entradas">
          <span>Entradas, una por línea</span>
          <textarea value={entradas} onChange={(e) => setEntradas(e.target.value)} rows={2} spellCheck={false} />
        </label>
      )}
      <div className="py-cell-bar">
        <button className="btn sm primary" onClick={() => void ejecutar()} disabled={ocupado || !codigo.trim()}>
          <Icon.play className="ico" size={12} /> Ejecutar
        </button>
        {ocupado && <span className="muted py-estado">{estado}</span>}
        {resultado && !ocupado && (
          <button className="btn ghost sm" onClick={() => setResultado(null)}>
            Limpiar salida
          </button>
        )}
      </div>
      {resultado && <SalidaPython resultado={resultado} />}
    </div>
  );
}

export function SalidaPython({ resultado }: { resultado: PythonResult }) {
  const vacio = !resultado.salida && !resultado.error;
  return (
    <div className="py-salida">
      {resultado.salida && <pre>{recortar(resultado.salida)}</pre>}
      {resultado.error && <pre className="py-error">{resultado.error}</pre>}
      {vacio && <pre className="muted">El programa terminó sin mostrar nada.</pre>}
    </div>
  );
}

export const recortar = (t: string, max = 20_000) => (t.length > max ? `${t.slice(0, max)}\n… salida recortada` : t);
