# Curso de Estadística (ESTG1034) en Academia Don Polito

Segunda materia de la plataforma, junto a Fundamentos de Programación. Pedido: «curso completo usando todas las
herramientas de los bloques y de los cursos, como el de FP», con las 6 unidades del cronograma.

Fuente: `~/Documentos/estudio/propio/Estadistica/` (diapositivas de la Prof. Pamela Crow, formulario 1P,
deber resuelto, lecciones). Son de terceros: se usan como guía de contenido; el curso se escribe con texto,
ejemplos y datos propios. Ningún PDF de esa carpeta se publica.

## Temas (parcial 1: 1–8; parcial 2: 9–12)
1. Datos, variables y tabulación (1.1)
2. Medidas descriptivas (1.2)
3. Gráficos y análisis exploratorio (1.3)
4. Probabilidad (2.1–2.4)
5. Variables aleatorias y modelos discretos (3.1–3.2)
6. Modelos continuos (3.3)
7. Distribuciones conjuntas (3.4–3.5)
8. Distribuciones muestrales y TLC (4)
9. Intervalos de confianza (5)
10. Pruebas de hipótesis y ji-cuadrado (5)
11. Regresión lineal simple (6)
12. Regresión lineal múltiple (6)

## Fase 1 · Plataforma multimateria
- [x] `Paralelo.materiaId` ("fp" por defecto, "estadistica"); selector en «Nuevo curso».
- [x] Servidor: registro de materias (carpeta publicada, nº de temas, corte de parciales, prefijo de ids).
- [x] `/materia/ejercicios.json?m=<id>`, PDF por materia, ruta por materia, banco del profesor por materia.
- [x] `accesoMaterial(req, materia)` y `parcialDeTema` por materia; `/api/comprobar` sabe de qué materia es el id.
- [x] Ejercicios nuevos: `numerica` (valor + tolerancia) y `opcion`; se corrigen en el servidor.
- [x] Cliente: la materia activa sigue al curso abierto; práctica, ruta, recursos y exámenes la usan.
- [x] Material del profesor: cada materia con su página raíz y su versión.
- [x] Importador de apuntes: bloques ricos (llamada, desplegable, tabla, gráfico estadístico, estructura).
- [x] Vercel: `nube/construir.mjs` empaqueta también Estadística.

## Fase 2 · Contenido (`estadistica/`)
- [x] `fuente/NN Tema N - ….md` apuntes con fórmulas, gráficos, tablas, ejemplos resueltos y Python (numpy/scipy).
- [x] `ejercicios.py`: enunciados con datos; respuestas calculadas con scipy → `publico/ejercicios.json`.
- [x] `ruta.json` por apartados; formulario 1P y 2P y hojas de ejercicios en PDF; banco de preguntas de examen.

## Fase 3 · Verificación y publicación
- [x] Pruebas e2e de FP siguen pasando; prueba nueva de un curso de Estadística (profesor y estudiante).
- [x] commit, push, `publicar.sh`.

## Cómo regenerar
1. Edita `paginas/*.md` (apuntes) o `temas/tNN.py` (ejercicios, tareas, banco).
2. `.venv/bin/python generar.py` → ejercicios, ruta, soluciones y banco.
3. `node pdf.mjs` y otra vez `generar.py` → formularios y hojas de ejercicios.
4. El profesor recibe los apuntes nuevos al entrar (la versión cambia sola).
