# Cómo mantener el registro

Dani y Miquel planifican con Claude el mes; Claude lo escribe en `data/plan.json`
(`dias["AAAA-MM-DD"] = {"titulo", "ejercicios": [ids de data/exercises.json], "nota"}`).
Ellos marcan en el móvil si han entrenado. Antes de planificar, pregunta cómo fue el mes anterior.

La lista de la pestaña Pesos está en `data/pesos.json` (`series`, `reps`, `descanso` en segundos; `corporal: true`
si el peso es lastre, y entonces no se calcula la RM). Añade ahí cada ejercicio con peso que se proponga.

El repositorio es público: solo nombres o motes, sin datos de salud ni lugares concretos.
Tras editar: `npm test`, commit y push a `main`, que es desde donde publica GitHub Pages.
