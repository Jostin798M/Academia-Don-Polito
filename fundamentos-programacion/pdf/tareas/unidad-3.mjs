import { TAREAS_NUEVAS } from "../nuevos/tareas.mjs";
// Tareas de la Unidad 3. Funciones que ya pueden usar condicionales y bucles.
export const TAREAS = [
  {
    nivel: "Fácil", tema: "12.1 y 12.3", titulo: "Convertir temperaturas",
    enunciado: "Implementa `convertir(valor, a=\"F\")`. Si `a` es `F`, convierte de Celsius a Fahrenheit; si es `C`, de Fahrenheit a Celsius. Retorna el resultado redondeado a un decimal.",
    solucion: `def convertir(valor, a="F"):
    if a == "F":
        resultado = valor * 9 / 5 + 32
    else:
        resultado = (valor - 32) * 5 / 9
    return round(resultado, 1)`,
    llamadas: `print(convertir(100))
print(convertir(212, "C"))
print(convertir(36.6, a="F"))`,
    revisar: "Que retorne el valor en lugar de imprimirlo.",
  },
  {
    nivel: "Intermedio", tema: "12.4", titulo: "Contar letras y dígitos",
    enunciado: "Implementa `contar_tipos(texto)` que retorna dos valores: cuántas letras y cuántos dígitos tiene el texto.",
    solucion: `def contar_tipos(texto):
    letras = 0
    digitos = 0
    for caracter in texto:
        if caracter.isdigit():
            digitos = digitos + 1
        elif caracter.isalpha():
            letras = letras + 1
    return letras, digitos`,
    llamadas: `print(contar_tipos("Aula 305-B"))
letras, digitos = contar_tipos("123")
print(letras, digitos)`,
    revisar: "Un espacio o un guion no cuenta en ninguno de los dos: por eso `elif` y no `else`.",
  },
  {
    nivel: "Intermedio", tema: "12.6", titulo: "Índice de masa corporal",
    enunciado: "Implementa `calcular_imc(peso, altura)` que retorna el índice redondeado a un decimal, y la función `categoria_imc(imc)` que retorna `Bajo` si es menor que 18.5, `Normal` si es menor que 25 y `Alto` en otro caso. Muestra ambos resultados usando las dos funciones.",
    solucion: `def calcular_imc(peso, altura):
    return round(peso / altura ** 2, 1)

def categoria_imc(imc):
    if imc < 18.5:
        categoria = "Bajo"
    elif imc < 25:
        categoria = "Normal"
    else:
        categoria = "Alto"
    return categoria`,
    llamadas: `print(calcular_imc(70, 1.75), categoria_imc(calcular_imc(70, 1.75)))
print(categoria_imc(18.5), categoria_imc(17), categoria_imc(25))`,
    revisar: "Una función calcula y la otra clasifica: la segunda recibe el resultado por parámetro.",
  },
  {
    nivel: "Avanzado", tema: "12.6", titulo: "Palabras capicúa",
    enunciado: "Implementa la función booleana `es_capicua(palabra)`, que no distingue mayúsculas de minúsculas, y `filtrar_capicuas(palabras)`, que usa la primera para retornar una lista solo con las palabras capicúa.",
    solucion: `def es_capicua(palabra):
    limpia = palabra.lower()
    return limpia == limpia[::-1]

def filtrar_capicuas(palabras):
    resultado = []
    for palabra in palabras:
        if es_capicua(palabra):
            resultado.append(palabra)
    return resultado`,
    llamadas: `print(es_capicua("Ana"), es_capicua("Luis"))
print(filtrar_capicuas(["oso", "sol", "Reconocer", "mar"]))`,
    revisar: "`return limpia == limpia[::-1]` basta: la comparación ya es un booleano.",
  },
  ...TAREAS_NUEVAS[3],
];
