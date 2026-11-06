import { TAREAS_NUEVAS } from "../nuevos/tareas.mjs";
// Tareas de la Unidad 5. Pandas con un inventario distinto al de la práctica.
const INVENTARIO = `producto,categoria,precio,stock
Cuaderno,Papeleria,2.5,40
Lapiz,Papeleria,0.5,8
Mouse,Tecnologia,15,5
Teclado,Tecnologia,25,12
Mochila,Accesorios,30,3
Botella,Accesorios,8,20
`;
const archivos = { "inventario.csv": INVENTARIO };

export const TAREAS = [
  {
    nivel: "Fácil", tema: "16.6", titulo: "Productos por reponer", archivos,
    enunciado: "Lee `inventario.csv` y muestra los nombres de los productos con menos de 10 unidades en `stock`, uno por línea. Usa `to_string(index=False)`.",
    solucion: `import pandas as pd

df = pd.read_csv("inventario.csv")
print(df[df["stock"] < 10]["producto"].to_string(index=False))`,
    revisar: "Que filtre primero y seleccione la columna después.",
  },
  {
    nivel: "Intermedio", tema: "16.3", titulo: "Valor del inventario", archivos,
    enunciado: "Lee `inventario.csv`, agrega la columna `valor` con `precio * stock`, y muestra la suma de esa columna con `Total: ` delante.",
    solucion: `import pandas as pd

df = pd.read_csv("inventario.csv")
df["valor"] = df["precio"] * df["stock"]
print(f"Total: {df['valor'].sum()}")`,
    revisar: "La operación se aplica a toda la columna, sin bucle.",
  },
  {
    nivel: "Intermedio", tema: "16.9", titulo: "Valor por categoría", archivos,
    enunciado: "Lee `inventario.csv`, calcula el valor de cada producto y muestra el valor total por `categoria`, de mayor a menor.",
    solucion: `import pandas as pd

df = pd.read_csv("inventario.csv")
df["valor"] = df["precio"] * df["stock"]
print(df.groupby("categoria")["valor"].sum().sort_values(ascending=False))`,
    revisar: "`sort_values` va después de agrupar y sumar.",
  },
  {
    nivel: "Avanzado", tema: "16.5 y 16.6", titulo: "Pedido a proveedor", archivos,
    enunciado: "Lee `inventario.csv`. Guarda en `pedido.csv`, sin el índice, las columnas `producto` y `stock` de los productos con `stock` menor que 10 o de la categoría `Tecnologia`. Lee ese archivo de nuevo y muestra cuántas filas tiene con `Filas: ` delante.",
    solucion: `import pandas as pd

df = pd.read_csv("inventario.csv")
filtro = (df["stock"] < 10) | (df["categoria"] == "Tecnologia")
df[filtro][["producto", "stock"]].to_csv("pedido.csv", index=False)
print(f"Filas: {len(pd.read_csv('pedido.csv'))}")`,
    revisar: "Cada condición entre paréntesis, y `|` en lugar de `or`.",
  },
  ...TAREAS_NUEVAS[5],
];
