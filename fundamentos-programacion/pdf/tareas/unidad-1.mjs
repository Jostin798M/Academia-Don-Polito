import { TAREAS_NUEVAS } from "../nuevos/tareas.mjs";
// Tareas de la Unidad 1. Son distintas de los ejercicios de práctica y usan solo lo visto hasta aquí.
export const TAREAS = [
  {
    nivel: "Fácil", tema: "5.1", titulo: "Recibo de cafetería",
    enunciado: "Pide el nombre de un producto, su precio y la cantidad. Muestra una línea con el formato `Café x 3: $4.50`, con el total a dos decimales.",
    solucion: `producto = input("Producto: ")
precio = float(input("Precio: "))
cantidad = int(input("Cantidad: "))
total = precio * cantidad
print(f"{producto} x {cantidad}: \${total:.2f}")`,
    casos: [{ entradas: ["Café", "1.5", "3"] }, { entradas: ["Jugo", "2.25", "2"] }],
    revisar: "Que convierta el precio y la cantidad antes de multiplicar, y que use `:.2f`.",
  },
  {
    nivel: "Intermedio", tema: "4.2 y 8.1", titulo: "Correo institucional",
    enunciado: "Pide un nombre y un apellido separados por un espacio, escritos de cualquier forma. Muestra el correo en minúsculas con el formato `nombre.apellido@espol.edu.ec` y, en otra línea, las iniciales en mayúsculas.",
    solucion: `texto = input("Nombre y apellido: ")
partes = texto.strip().lower().split(" ")
print(f"{partes[0]}.{partes[1]}@espol.edu.ec")
print((partes[0][0] + partes[1][0]).upper())`,
    casos: [{ entradas: ["  ANA Perez "] }, { entradas: ["luis Rio"] }],
    revisar: "`strip` debe ir antes de `split`: si no, los espacios de los extremos crean elementos vacíos.",
  },
  {
    nivel: "Intermedio", tema: "8.1", titulo: "Agenda de pendientes",
    enunciado: "A partir de `pendientes = [\"leer\", \"programar\", \"repasar\"]`, pide un pendiente nuevo y agrégalo al final. Luego quita el primero. Muestra la lista y cuántos quedan.",
    solucion: `pendientes = ["leer", "programar", "repasar"]
nuevo = input("Nuevo: ")
pendientes.append(nuevo)
pendientes.pop(0)
print(pendientes)
print(len(pendientes))`,
    casos: [{ entradas: ["entregar"] }],
    revisar: "`pop(0)` quita por posición; `remove` lo haría por valor.",
  },
  {
    nivel: "Avanzado", tema: "4.2 y 8.1", titulo: "Placa vehicular",
    enunciado: "Pide una placa con el formato `gye-1234`. Muestra la provincia en mayúsculas y el número siguiente al de la placa, con el formato `GYE: siguiente 1235`.",
    solucion: `placa = input("Placa: ")
partes = placa.split("-")
provincia = partes[0].upper()
numero = int(partes[1]) + 1
print(f"{provincia}: siguiente {numero}")`,
    casos: [{ entradas: ["gye-1234"] }, { entradas: ["uio-0099"] }],
    revisar: "`int` quita los ceros de la izquierda: `0099` más uno da `100`.",
  },
  ...TAREAS_NUEVAS[1],
];
