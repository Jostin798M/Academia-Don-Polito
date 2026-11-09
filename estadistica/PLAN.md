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
- [ ] `Paralelo.materiaId` ("fp" por defecto, "estadistica"); selector en «Nuevo curso».
- [ ] Servidor: registro de materias (carpeta publicada, nº de temas, corte de parciales, prefijo de ids).
- [ ] `/materia/ejercicios.json?m=<id>`, PDF por materia, ruta por materia, banco del profesor por materia.
- [ ] `accesoMaterial(req, materia)` y `parcialDeTema` por materia; `/api/comprobar` sabe de qué materia es el id.
- [ ] Ejercicios nuevos: `numerica` (valor + tolerancia) y `opcion`; se corrigen en el servidor.
- [ ] Cliente: la materia activa sigue al curso abierto; práctica, ruta, recursos y exámenes la usan.
- [ ] Material del profesor: cada materia con su página raíz y su versión.
- [ ] Importador de apuntes: bloques ricos (llamada, desplegable, tabla, gráfico estadístico, estructura).
- [ ] Vercel: `nube/construir.mjs` empaqueta también Estadística.

## Fase 2 · Contenido (`estadistica/`)
- [ ] `fuente/NN Tema N - ….md` apuntes con fórmulas, gráficos, tablas, ejemplos resueltos y Python (numpy/scipy).
- [ ] `ejercicios.py`: enunciados con datos; respuestas calculadas con scipy → `publico/ejercicios.json`.
- [ ] `ruta.json` por apartados; formulario 1P y 2P y hojas de ejercicios en PDF; banco de preguntas de examen.

## Fase 3 · Verificación y publicación
- [ ] Pruebas e2e de FP siguen pasando; prueba nueva de un curso de Estadística (profesor y estudiante).
- [ ] commit, push, `publicar.sh`.
