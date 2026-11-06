import { HOJAS_NUEVAS } from "../nuevos/hojas.mjs";
// Hoja de la Unidad 3: funciones que colaboran entre sí, con condicionales y bucles.
export const INDICACION = "Reto de la Unidad 3. Toda función recibe sus datos por parámetro y no usa variables externas. Puedes usar condicionales y bucles. Estos ejercicios no están en la plataforma.";
export const EJERCICIOS = [
  {
    nivel: "Intermedio", tema: "12.6", titulo: "Primos en un rango",
    enunciado: "Implementa la función booleana `es_primo(n)` y `primos_en_rango(inicio, fin)`, que la usa para retornar la lista de primos entre `inicio` y `fin`, ambos incluidos.",
    solucion: `def es_primo(n):
    divisor = 2
    while divisor * divisor <= n and n % divisor != 0:
        divisor = divisor + 1
    return n > 1 and divisor * divisor > n

def primos_en_rango(inicio, fin):
    primos = []
    for numero in range(inicio, fin + 1):
        if es_primo(numero):
            primos.append(numero)
    return primos`,
    llamadas: `print(es_primo(1), es_primo(2), es_primo(21))
print(primos_en_rango(10, 30))`,
    revisar: "El 1 no es primo: por eso `n > 1`. Una función decide y la otra recorre.",
  },
  {
    nivel: "Intermedio", tema: "12.4", titulo: "Simplificar una fracción",
    enunciado: "Implementa `mcd(a, b)` con el algoritmo de Euclides: mientras `b` no sea 0, `a` pasa a ser `b`, y `b` el residuo de `a` entre `b`. Luego implementa `simplificar(numerador, denominador)`, que la usa y retorna los dos valores simplificados.",
    solucion: `def mcd(a, b):
    while b != 0:
        a, b = b, a % b
    return a

def simplificar(numerador, denominador):
    comun = mcd(numerador, denominador)
    return numerador // comun, denominador // comun`,
    llamadas: `print(mcd(48, 18))
print(simplificar(8, 12))
print(simplificar(7, 13))`,
    revisar: "`a, b = b, a % b` asigna a la vez. En dos líneas separadas se perdería el valor de `a`.",
  },
  {
    nivel: "Intermedio", tema: "12.3", titulo: "Cuota de un préstamo",
    enunciado: "Implementa `cuota(monto, meses=12, tasa_anual=0.12)`. El interés es simple: `monto * tasa_anual * meses / 12`. Retorna la cuota mensual redondeada a dos decimales, con el monto más el interés dividido para los meses.",
    solucion: `def cuota(monto, meses=12, tasa_anual=0.12):
    interes = monto * tasa_anual * meses / 12
    return round((monto + interes) / meses, 2)`,
    llamadas: `print(cuota(1200))
print(cuota(1200, 6))
print(cuota(1200, tasa_anual=0.24))`,
    revisar: "La tercera llamada usa un parámetro por nombre para saltarse `meses`.",
  },
  {
    nivel: "Intermedio", tema: "12.6", titulo: "Validar un ISBN",
    enunciado: "Implementa `isbn_valido(codigo)` para un ISBN de 10 dígitos: se multiplica el primer dígito por 10, el segundo por 9 y así hasta el último por 1. Es válido si la suma es divisible para 11. Si no tiene 10 dígitos, retorna `False`.",
    solucion: `def isbn_valido(codigo):
    if len(codigo) != 10 or not codigo.isdigit():
        return False
    suma = 0
    for i, digito in enumerate(codigo):
        suma = suma + int(digito) * (10 - i)
    return suma % 11 == 0`,
    llamadas: `print(isbn_valido("0306406152"))
print(isbn_valido("0306406153"))
print(isbn_valido("12345"))`,
    revisar: "`enumerate` da la posición, y el multiplicador es `10 - i`.",
  },
  {
    nivel: "Avanzado", tema: "12.1 y 12.3", titulo: "Cifrado César",
    enunciado: "Implementa `cifrar(texto, clave=3)`, que desplaza cada letra minúscula `clave` lugares en `abcdefghijklmnopqrstuvwxyz`, volviendo al inicio al pasar la z, y deja igual lo demás. Implementa `descifrar(texto, clave=3)` usando `cifrar`.",
    solucion: `def cifrar(texto, clave=3):
    alfabeto = "abcdefghijklmnopqrstuvwxyz"
    resultado = ""
    for letra in texto:
        if letra in alfabeto:
            resultado = resultado + alfabeto[(alfabeto.index(letra) + clave) % 26]
        else:
            resultado = resultado + letra
    return resultado

def descifrar(texto, clave=3):
    return cifrar(texto, -clave)`,
    llamadas: `print(cifrar("hola, xyz"))
print(descifrar(cifrar("python 3", 10), 10))`,
    revisar: "`% 26` da la vuelta al alfabeto y también funciona con claves negativas: por eso `descifrar` es una línea.",
  },
  {
    nivel: "Avanzado", tema: "12.4", titulo: "Informe de notas",
    enunciado: "Implementa `informe(notas, minima=6)` que retorna tres valores: el promedio redondeado a dos decimales, cuántas alcanzan la mínima y la mejor nota. Si la lista está vacía, retorna `0, 0, None`. No uses `max` ni `sum`.",
    sinUsar: ["max", "sum"],
    solucion: `def informe(notas, minima=6):
    if len(notas) == 0:
        return 0, 0, None
    total = 0
    aprobadas = 0
    mejor = notas[0]
    for nota in notas:
        total = total + nota
        if nota >= minima:
            aprobadas = aprobadas + 1
        if nota > mejor:
            mejor = nota
    return round(total / len(notas), 2), aprobadas, mejor`,
    llamadas: `print(informe([7, 4, 9.5, 6]))
print(informe([7, 4], 8))
print(informe([]))`,
    revisar: "Sin la comprobación inicial, la lista vacía daría un error al leer `notas[0]`.",
  },
  {
    nivel: "Avanzado", tema: "12.4", titulo: "Ordenar por burbuja",
    enunciado: "Implementa `ordenar(numeros)`, que retorna una lista nueva de menor a mayor sin cambiar la original, comparando pares vecinos e intercambiándolos. No uses `sort` ni `sorted`.",
    sinUsar: ["sort", "sorted"],
    solucion: `def ordenar(numeros):
    lista = numeros[:]
    for vuelta in range(len(lista) - 1):
        for i in range(len(lista) - 1 - vuelta):
            if lista[i] > lista[i + 1]:
                lista[i], lista[i + 1] = lista[i + 1], lista[i]
    return lista`,
    llamadas: `datos = [5, 1, 4, 2]
print(ordenar(datos))
print(datos)
print(ordenar([]))`,
    revisar: "`numeros[:]` crea la copia: sin ella, la lista original cambiaría.",
  },
  {
    nivel: "Avanzado", tema: "12.4", titulo: "Búsqueda binaria",
    enunciado: "Implementa `buscar(lista, valor)`, que recibe una lista ordenada y retorna la posición del valor o `-1` si no está. En cada paso mira el elemento del medio y descarta la mitad que no sirve. Sin `break` ni `index`.",
    sinUsar: ["index"],
    solucion: `def buscar(lista, valor):
    inicio = 0
    fin = len(lista) - 1
    medio = (inicio + fin) // 2
    while inicio <= fin and lista[medio] != valor:
        if lista[medio] < valor:
            inicio = medio + 1
        else:
            fin = medio - 1
        medio = (inicio + fin) // 2
    if inicio <= fin:
        return medio
    return -1`,
    llamadas: `print(buscar([1, 3, 5, 7, 9], 7))
print(buscar([1, 3, 5, 7, 9], 4))
print(buscar([], 1))`,
    revisar: "La condición dice cuándo termina, y el `inicio <= fin` final indica si se encontró.",
  },
  {
    nivel: "Avanzado", tema: "12.1 y 12.4", titulo: "Reto de índices: ventana de mayor suma",
    enunciado: "Escribe `mejor_ventana(lista, k)`, que devuelve la posición inicial y la suma de los `k` elementos seguidos con la mayor suma. Si hay empate, gana la primera. Resuélvelo por índices, actualizando la suma sin volver a sumar toda la ventana. Prueba con `[2, 7, 1, 8, 2, 8]` y `k` igual a 2 y a 3.",
    solucion: `def mejor_ventana(lista, k):
    suma = sum(lista[:k])
    mayor = suma
    inicio = 0
    for i in range(k, len(lista)):
        suma = suma + lista[i] - lista[i - k]
        if suma > mayor:
            mayor = suma
            inicio = i - k + 1
    return inicio, mayor

print(mejor_ventana([2, 7, 1, 8, 2, 8], 2))
print(mejor_ventana([2, 7, 1, 8, 2, 8], 3))`,
    casos: [{}],
    revisar: "Al avanzar entra `lista[i]` y sale `lista[i - k]`. La ventana empieza en `i - k + 1`.",
  },
  ...HOJAS_NUEVAS[3],
];
