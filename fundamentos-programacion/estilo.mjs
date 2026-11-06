import { readFileSync } from "node:fs";

// Icono y portada de cada página, por número de archivo. Las portadas son SVG propios:
// un degradado con líneas de código de cada tema, sin imágenes externas.

const COLORES = { 1: ["#1d4ed8", "#06b6d4"], 2: ["#1e40af", "#7c3aed"], 3: ["#6d28d9", "#2563eb"], 4: ["#047857", "#0ea5e9"], 5: ["#0f172a", "#2563eb"] };
const { temas } = JSON.parse(readFileSync(new URL("./fuente/temario.json", import.meta.url), "utf8"));

const PAGINAS = {
  "00": { icono: "🐍", colores: ["#0b3c6f", "#1f7a8c"], codigo: ['print("Fundamentos de Programación")', 'import pandas as pd', 'def resolver(problema):', 'for tema in curso:'] },
  ...Object.fromEntries(temas.map((t) => [String(t.n).padStart(2, "0"), { icono: t.icono, colores: COLORES[t.origen], codigo: t.codigo }])),
  "17": { icono: "📋", colores: ["#334155", "#64748b"], codigo: ["CCPG1043", "horas = 48", "temas = 16", 'objetivos = ["modelar", "depurar"]'] },
  "18": { icono: "📝", colores: ["#7c2d12", "#ca8a04"], codigo: ["# Primera evaluación", "# Segunda evaluación", "# Tercera evaluación", "palabras = texto.split()", 'if valor.isdigit():'] },
  "19": { icono: "🏆", colores: ["#4c1d95", "#f59e0b"], codigo: ['evento = "PyWeekend"', "horas = 48", "equipos.append(nuevo)", 'print("¡A programar!")'] },
  "20": { icono: "🎥", colores: ["#134e4a", "#2563eb"], codigo: ["# Ayudantía 1", 'for video in lista:', 'df = pd.read_csv("ventas.csv")', "repaso = True"] },
  "21": { icono: "✍️", colores: ["#be123c", "#f97316"], codigo: ["# Fácil", "# Intermedio", "# Avanzado", "assert resultado == esperado", "print(solucion)"] },
};

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function portada({ colores: [a, b], codigo }) {
  const lineas = codigo
    .map((t, i) => {
      // Lejos de los bordes, que se recortan según el ancho, y de la esquina donde va el icono.
      const x = 200 + ((i * 210) % 520);
      const y = 70 + i * (190 / codigo.length);
      return `<text x="${x}" y="${y}" xml:space="preserve" opacity="${0.5 - (i % 3) * 0.09}">${esc(t)}</text>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="320" viewBox="0 0 1500 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1500" height="320" fill="url(#g)"/><circle cx="1320" cy="50" r="190" fill="#fff" opacity=".07"/><circle cx="1130" cy="310" r="130" fill="#fff" opacity=".05"/><g font-family="DejaVu Sans Mono, Menlo, Consolas, monospace" font-size="27" fill="#fff">${lineas}</g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const ESTILO = Object.fromEntries(Object.entries(PAGINAS).map(([n, p]) => [n, { icono: p.icono, portada: portada(p) }]));
