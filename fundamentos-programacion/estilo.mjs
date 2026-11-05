// Icono y portada de cada página, por número de archivo. Las portadas son SVG propios:
// un degradado con líneas de código de cada tema, sin imágenes externas.

const PAGINAS = {
  "00": { icono: "🐍", colores: ["#0b3c6f", "#1f7a8c"], codigo: ['print("Fundamentos de Programación")', 'import pandas as pd', 'def resolver(problema):', 'for tema in curso:'] },
  "01": { icono: "📦", colores: ["#1d4ed8", "#06b6d4"], codigo: ["edad = 18", 'nombre = "Ana"', "notas = [8, 9, 10]", "type(3.14)", 'f"Hola, {nombre}"'] },
  "03": { icono: "🧩", colores: ["#6d28d9", "#db2777"], codigo: ["def area(base, altura):", "    return base * altura", "area(3, 4)", "def es_par(n):", "    return n % 2 == 0"] },
  "02": { icono: "🔀", colores: ["#b45309", "#ef4444"], codigo: ["if nota >= 6:", "elif nota > 4:", "for x in lista:", "while n > 0:", "range(1, 10)"] },
  "04": { icono: "📖", colores: ["#047857", "#14b8a6"], codigo: ['{"clave": "valor"}', 'd.get("edad", 0)', "for k, v in d.items():", '"nombre" in d', 'd["notas"] = [8, 9]'] },
  "05": { icono: "📊", colores: ["#0f172a", "#2563eb"], codigo: ['pd.read_csv("datos.csv")', 'df.groupby("ciudad")', "np.array([1, 2, 3])", 'df[df["nota"] > 6]', 'df.to_csv("salida.csv")'] },
  "06": { icono: "✍️", colores: ["#be123c", "#f97316"], codigo: ["# Fácil", "# Intermedio", "# Avanzado", "assert resultado == esperado", "print(solucion)"] },
  "07": { icono: "📋", colores: ["#334155", "#64748b"], codigo: ["CCPG1043", "horas = 48", "ects = 5.8", 'objetivos = ["modelar", "depurar"]'] },
  "08": { icono: "📝", colores: ["#7c2d12", "#ca8a04"], codigo: ["# Primera evaluación", "# Segunda evaluación", "# Tercera evaluación", "palabras = texto.split()", 'if valor.isdigit():'] },
  "09": { icono: "🏆", colores: ["#4c1d95", "#f59e0b"], codigo: ['evento = "PyWeekend"', "horas = 48", "equipos.append(nuevo)", 'print("¡A programar!")'] },
  "10": { icono: "🎥", colores: ["#134e4a", "#2563eb"], codigo: ["# Ayudantía 1", 'for video in lista:', 'df = pd.read_csv("ventas.csv")', "repaso = True"] },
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
