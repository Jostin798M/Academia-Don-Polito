// Color de un curso: los azules de la marca a la vista y, al lado, una rueda RGB propia.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { COLORES_CURSO, esColorPropio, hexAHsv, hsvAHex, normalizarHex, type Hsv } from "./cursos";

function Rueda({ hsv, cambiar }: { hsv: Hsv; cambiar: (c: Partial<Hsv>) => void }) {
  const rueda = useRef<HTMLDivElement>(null);
  const elegir = (e: PointerEvent) => {
    const r = rueda.current!.getBoundingClientRect();
    const radio = r.width / 2;
    const x = e.clientX - r.left - radio;
    const y = e.clientY - r.top - radio;
    cambiar({ h: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(x, y) / radio) });
  };
  const teclas = (e: KeyboardEvent) => {
    const paso = e.shiftKey ? 15 : 5;
    const cambios: Record<string, Partial<Hsv>> = {
      ArrowLeft: { h: (hsv.h - paso + 360) % 360 },
      ArrowRight: { h: (hsv.h + paso) % 360 },
      ArrowUp: { s: Math.min(1, hsv.s + paso / 100) },
      ArrowDown: { s: Math.max(0, hsv.s - paso / 100) },
    };
    if (!cambios[e.key]) return;
    e.preventDefault();
    cambiar(cambios[e.key]);
  };
  const angulo = (hsv.h * Math.PI) / 180;
  return (
    <div
      ref={rueda}
      className="color-rueda"
      role="slider"
      tabIndex={0}
      aria-label="Tono y saturación. Flechas a los lados: tono. Flechas arriba y abajo: saturación."
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hsv.h)}
      aria-valuetext={`Tono ${Math.round(hsv.h)} grados, saturación ${Math.round(hsv.s * 100)} por ciento`}
      onKeyDown={teclas}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        elegir(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) elegir(e);
      }}
    >
      <span className="color-rueda-brillo" style={{ opacity: 1 - hsv.v }} />
      <span
        className="color-rueda-punto"
        style={{
          left: `${50 + 50 * hsv.s * Math.sin(angulo)}%`,
          top: `${50 - 50 * hsv.s * Math.cos(angulo)}%`,
          backgroundColor: hsvAHex(hsv),
        }}
      />
    </div>
  );
}

export function SelectorColor({ color, cambiar }: { color: string; cambiar: (c: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  // El tono se guarda aparte: en negro o en gris se perdería al convertir desde el color.
  const [hsv, setHsv] = useState<Hsv>(() => hexAHsv(color));
  const [texto, setTexto] = useState(color);
  const panel = useRef<HTMLDivElement>(null);
  const propio = esColorPropio(color);

  useEffect(() => {
    if (abierto) panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [abierto]);

  const aplicar = (c: Partial<Hsv>) => {
    const nuevo = { ...hsv, ...c };
    // Con brillo mínimo la rueda no mostraría ningún cambio al elegir un tono.
    if ((c.h !== undefined || c.s !== undefined) && nuevo.v < 0.15) nuevo.v = 1;
    setHsv(nuevo);
    const hex = hsvAHex(nuevo);
    setTexto(hex);
    cambiar(hex);
  };
  const escribir = (valor: string) => {
    setTexto(valor);
    const hex = normalizarHex(valor);
    if (!hex) return;
    setHsv(hexAHsv(hex));
    cambiar(hex);
  };
  const valido = !!normalizarHex(texto);

  return (
    <fieldset className="hoja-colores">
      <legend>Color</legend>
      <div className="color-fila">
        {COLORES_CURSO.map((c, i) => (
          <label key={c} style={{ backgroundColor: c }} title={`Azul ${i + 1}`}>
            <input
              type="radio"
              name="color-curso"
              aria-label={`Azul ${i + 1}`}
              checked={c === color}
              onChange={() => {
                cambiar(c);
                setHsv(hexAHsv(c));
                setTexto(c);
                setAbierto(false);
              }}
            />
          </label>
        ))}
        <span className="color-separador" aria-hidden="true" />
        <button
          type="button"
          className={`hoja-rgb${propio ? " elegido" : ""}${abierto ? " abierto" : ""}`}
          aria-expanded={abierto}
          aria-label="Elegir otro color"
          title="Elegir otro color"
          onClick={() => {
            if (!abierto) {
              // Los azules son oscuros: partiendo de ellos, la rueda se vería apagada.
              const base = hexAHsv(color);
              setHsv(propio ? base : { ...base, v: 1 });
              setTexto(color);
            }
            setAbierto(!abierto);
          }}
        >
          {propio && <span style={{ backgroundColor: color }} />}
        </button>
      </div>
      {abierto && (
        <div ref={panel} className="color-panel">
          <Rueda hsv={hsv} cambiar={aplicar} />
          <div className="color-controles">
            <div className="color-control">
              <span id="color-brillo">Brillo</span>
              <input
                type="range"
                className="color-brillo"
                aria-labelledby="color-brillo"
                min={0}
                max={100}
                value={Math.round(hsv.v * 100)}
                style={{ ["--pleno" as string]: hsvAHex({ ...hsv, v: 1 }) }}
                onChange={(e) => aplicar({ v: Number(e.target.value) / 100 })}
              />
            </div>
            <div className="color-control">
              <label htmlFor="color-hex">Código</label>
              <div className={`color-hex${valido ? "" : " invalido"}`}>
                <span style={{ backgroundColor: valido ? normalizarHex(texto)! : "transparent" }} aria-hidden="true" />
                <input
                  id="color-hex"
                  value={texto}
                  maxLength={7}
                  spellCheck={false}
                  autoCapitalize="off"
                  aria-invalid={!valido}
                  onChange={(e) => escribir(e.target.value)}
                  onBlur={() => {
                    if (!valido) setTexto(color);
                    else setTexto(normalizarHex(texto)!);
                  }}
                  onKeyDown={(e) => {
                    // Enter aquí no debe crear el curso.
                    if (e.key === "Enter") e.preventDefault();
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </fieldset>
  );
}
