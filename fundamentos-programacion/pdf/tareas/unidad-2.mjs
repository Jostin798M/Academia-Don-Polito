import { TAREAS_NUEVAS } from "../nuevos/tareas.mjs";
// Tareas de la Unidad 2. Programas directos, sin funciones propias.
export const TAREAS = [
  {
    nivel: "Fácil", tema: "6.2", titulo: "Tarifa de bus",
    enunciado: "Pide una edad y muestra la tarifa: `0.15` para menores de 12 o mayores de 64, y `0.30` para los demás.",
    solucion: `edad = int(input("Edad: "))
if edad < 12 or edad > 64:
    tarifa = 0.15
else:
    tarifa = 0.30
print(tarifa)`,
    casos: [{ entradas: ["8"] }, { entradas: ["30"] }, { entradas: ["65"] }, { entradas: ["64"] }],
    revisar: "Los límites: 64 paga completo y 65 no.",
  },
  {
    nivel: "Intermedio", tema: "10.1", titulo: "Promedio sin extremos",
    enunciado: "Pide notas separadas por comas, por ejemplo `7,9,4,8`. Muestra el promedio sin contar la mayor ni la menor, con dos decimales. Hay al menos tres notas.",
    solucion: `texto = input("Notas: ")
notas = []
for parte in texto.split(","):
    notas.append(float(parte))
suma = sum(notas) - max(notas) - min(notas)
print(f"{suma / (len(notas) - 2):.2f}")`,
    casos: [{ entradas: ["7,9,4,8"] }, { entradas: ["10,10,5"] }],
    revisar: "Hay que dividir para `len(notas) - 2`, no para el total de notas.",
  },
  {
    nivel: "Intermedio", tema: "11.1", titulo: "Cajero automático",
    enunciado: "El saldo inicial es 100. Pide retiros hasta que se escriba `0`. Si un retiro supera el saldo, muestra `Saldo insuficiente` y no lo descuentes. Al final muestra `Saldo: ` y lo que queda.",
    solucion: `saldo = 100
retiro = int(input("Retiro: "))
while retiro != 0:
    if retiro > saldo:
        print("Saldo insuficiente")
    else:
        saldo = saldo - retiro
    retiro = int(input("Retiro: "))
print(f"Saldo: {saldo}")`,
    casos: [{ entradas: ["30", "90", "20", "0"] }, { entradas: ["0"] }],
    revisar: "La lectura al final de cada vuelta: sin ella, el bucle no termina.",
  },
  {
    nivel: "Avanzado", tema: "10.5", titulo: "Control de asistencia",
    enunciado: "Pide un registro de asistencia con letras, por ejemplo `PPFPF`, donde `P` es presente y `F` es falta. Muestra el porcentaje de asistencia sin decimales, la mayor cantidad de faltas seguidas y `Aprobado` si la asistencia llega a 70, o `Reprobado` si no. Cada dato va en su propia línea.",
    solucion: `registro = input("Registro: ")
presentes = 0
seguidas = 0
mayor = 0
for letra in registro:
    if letra == "P":
        presentes = presentes + 1
        seguidas = 0
    else:
        seguidas = seguidas + 1
        if seguidas > mayor:
            mayor = seguidas
porcentaje = presentes * 100 / len(registro)
print(f"{porcentaje:.0f}")
print(mayor)
if porcentaje >= 70:
    print("Aprobado")
else:
    print("Reprobado")`,
    casos: [{ entradas: ["PPFPF"] }, { entradas: ["PPPPPPPFFF"] }],
    revisar: "Hay que reiniciar `seguidas` al encontrar una `P`, y comparar con el porcentaje sin redondear.",
  },
  ...TAREAS_NUEVAS[2],
];
