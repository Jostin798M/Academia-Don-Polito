// Lee los ejercicios escritos en texto simple, en pdf/retos/ (hojas) y pdf/clase/ (plataforma y diapositivas).
import { readdirSync, readFileSync } from "node:fs";

// Formato de pdf/retos/tema-NN.txt: «=== Nivel | apartado | Título», el enunciado y las secciones
// «--- sol», «--- dado», «--- llamadas», «--- casos» (una línea por caso; entradas separadas por « | »), «--- rev» y «--- flags».
const EMPLEADOS = `nombre,area,ciudad,sueldo,anios,evaluacion
Ana,Sistemas,Guayaquil,1500,5,9
Luis,Ventas,Quito,900,2,7
Sofia,Sistemas,Quito,1800,8,8
Pedro,Ventas,Guayaquil,1100,4,5
Marta,Finanzas,Cuenca,1300,6,9
Jorge,Finanzas,Guayaquil,950,1,6
Eva,Ventas,Cuenca,1000,3,8
Raul,Sistemas,Guayaquil,1200,2,6
`;
const INICIO_CSV = `import pandas as pd\n\ndf = pd.read_csv("empleados.csv")\n`;

function leerRetos(carpeta, archivo) {
  return readFileSync(new URL(archivo, carpeta), "utf8").split(/^=== /m).slice(1).map((bloque) => {
    const [cabecera, ...resto] = bloque.split("\n");
    const [nivel, tema, titulo] = cabecera.split(" | ").map((x) => x.trim());
    const partes = resto.join("\n").split(/^--- (\w+)\n/m);
    const e = { nivel, tema, titulo, enunciado: partes[0].trim().replace(/\n/g, " ") };
    const seccion = {};
    for (let i = 1; i < partes.length; i += 2) seccion[partes[i]] = partes[i + 1].replace(/^\n+|\s+$/g, "");
    if (seccion.dado) e.dado = seccion.dado;
    if (seccion.llamadas) e.llamadas = seccion.llamadas;
    if (seccion.sol) e.solucion = seccion.sol;
    e.revisar = seccion.rev;
    e.casos = seccion.casos ? seccion.casos.split("\n").map((l) => ({ entradas: l.split(" | ") })) : [{}];
    for (const f of (seccion.flags ?? "").split(/\s+/).filter(Boolean)) {
      if (f.startsWith("permitir=")) e.permitir = f.slice(9).split(",");
      else if (f === "csv") {
        e.archivos = { "empleados.csv": EMPLEADOS };
        e.solucion = INICIO_CSV + e.solucion;
      } else e[f] = true;
    }
    if (e.tema.startsWith("15.")) e.permitir = [...(e.permitir ?? []), "numpy", "anidada"];
    if (!e.revisar || !e.titulo) throw new Error(`Reto incompleto en ${archivo}: ${cabecera}`);
    return e;
  });
}
const temario = JSON.parse(readFileSync(new URL("../../fuente/temario.json", import.meta.url), "utf8")).temas;
/** Los ejercicios escritos para un origen, en la carpeta indicada de `pdf/`. */
export const leerCarpeta = (nombre, origen) => {
  const carpeta = new URL(`../${nombre}/`, import.meta.url);
  return readdirSync(carpeta).filter((f) => temario.find((t) => t.n === Number(f.slice(5, 7)))?.origen === origen).sort().flatMap((f) => leerRetos(carpeta, f));
};

