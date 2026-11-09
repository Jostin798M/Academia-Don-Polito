"""Piezas para escribir los temas: ejercicios con respuesta calculada, opciones, preguntas abiertas y banco de examen.

Cada respuesta se calcula aquí con numpy y scipy; nunca se escribe a mano. Así un ejercicio no puede tener una
respuesta mal copiada. La respuesta viaja al servidor dentro de cada caso y el servidor la quita antes de entregar
el ejercicio al estudiante.
"""
from __future__ import annotations

import math

# Tolerancias habituales (absolutas). Si no se indica, el servidor usa 0,5 % del valor.
PROB = 0.0006        # probabilidad exacta escrita con 4 decimales
TABLA = 0.003        # probabilidad leída en tabla normal o t (z con 2 decimales)
DESC = 0.01          # medidas descriptivas con 2 decimales


def r(x, d=4):
    """Redondeo para mostrar en una solución."""
    return round(float(x) + 0.0, d)


def fmt(x, d=4):
    """Número con coma decimal, sin ceros sobrantes, para las soluciones escritas."""
    s = f"{float(x):.{d}f}".rstrip("0").rstrip(".")
    return s.replace(".", ",") if s not in ("-0", "") else "0"


class Tema:
    def __init__(self, numero: int, titulo: str, indicacion: str = ""):
        self.numero = numero
        self.titulo = titulo
        self.indicacion = indicacion or f"Resuelve con lo visto hasta el Tema {numero}. Usa 4 decimales si no se indica otra cosa."
        self.apartados: list[dict] = []
        self.referencia: list[tuple[str, list[str]]] = []
        self.ejercicios: list[dict] = []
        self.tareas: list[dict] = []
        self.banco: list[dict] = []

    # ---- Estructura ----
    def apartado(self, id_: str, titulo: str, aprendes: list[str]):
        self.apartados.append({"id": id_, "titulo": titulo, "aprendes": aprendes, "ejercicios": []})

    def formulas(self, titulo: str, lista: list[str]):
        self.referencia.append((titulo, lista))

    def _nuevo(self, tarea: bool, nivel: str, apartado: str, titulo: str, enunciado: str, tabla, formula, solucion: str):
        destino = self.tareas if tarea else self.ejercicios
        prefijo = "et" if tarea else "es"
        e = {
            "id": f"{prefijo}{self.numero}-{len(destino) + 1:02d}",
            "nivel": nivel,
            "tema": apartado,
            "titulo": titulo,
            "enunciado": enunciado.strip(),
            "prohibir": [],
        }
        if tabla:
            e["tabla"] = [[str(c) for c in fila] for fila in tabla]
        if formula:
            e["formula"] = formula
        e["_solucion"] = solucion.strip()
        destino.append(e)
        if not tarea:
            for a in self.apartados:
                if a["id"] == apartado:
                    a["ejercicios"].append(e["id"])
        return e

    # ---- Tipos de ejercicio ----
    def numerica(self, nivel, apartado, titulo, enunciado, partes, *, tabla=None, formula=None, solucion="", tarea=False):
        """partes: [(etiqueta, valor, tolerancia o None, unidad o None, [otros valores válidos])]."""
        e = self._nuevo(tarea, nivel, apartado, titulo, enunciado, tabla, formula, solucion)
        e["tipo"] = "numerica"
        e["casos"] = []
        for p in partes:
            etiqueta, valor = p[0], float(p[1])
            if not math.isfinite(valor):
                raise ValueError(f"{e['id']}: respuesta no finita en «{etiqueta}»")
            caso = {"entradas": [], "etiqueta": etiqueta, "valor": valor}
            if len(p) > 2 and p[2] is not None:
                caso["tolerancia"] = float(p[2])
            if len(p) > 3 and p[3]:
                caso["unidad"] = p[3]
            if len(p) > 4 and p[4]:
                # Otros valores válidos (por ejemplo, el cuantil con la regla de R/Excel además de la del curso).
                caso["otros"] = [float(v) for v in p[4]]
            e["casos"].append(caso)
        return e

    def opcion(self, nivel, apartado, titulo, enunciado, opciones, correcta: int, *, tabla=None, formula=None, solucion="", tarea=False):
        if not 0 <= correcta < len(opciones):
            raise ValueError(f"{titulo}: opción correcta fuera de rango")
        e = self._nuevo(tarea, nivel, apartado, titulo, enunciado, tabla, formula, solucion)
        e["tipo"] = "opcion"
        e["opciones"] = opciones
        e["casos"] = [{"entradas": [], "correcta": correcta}]
        return e

    def abierta(self, nivel, apartado, titulo, enunciado, *, tabla=None, formula=None, solucion="", tarea=False):
        """Interpretación o justificación: la revisa el profesor."""
        e = self._nuevo(tarea, nivel, apartado, titulo, enunciado, tabla, formula, solucion)
        e["tipo"] = "pregunta"
        e["casos"] = []
        return e

    # ---- Banco de preguntas de examen (formato de la plataforma) ----
    def pregunta(self, tipo: str, enunciado: str, **kw):
        q = {"unidad": self.numero, "tema": self.numero, "tipo": tipo, "enunciado": enunciado.strip(), **kw}
        self.banco.append(q)
        return q


def op(correcta, *resto):
    """Opciones de examen: la primera es la correcta (la plataforma las mezcla)."""
    return [{"texto": correcta, "correcta": True}, *({"texto": t} for t in resto)]
