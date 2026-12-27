# Cómo mantener el registro

Dani y Miquel planifican con Claude el mes; Claude lo escribe en `data/plan.json`
(`desde`, `hasta` y `entrenos: [{"id", "titulo", "ejercicios": [ids de data/exercises.json], "parejas"}]`; con `parejas: true`
la rutina alterna las series de cada dos ejercicios seguidos y descansa tras cada biserie).
Son 4 entrenos por semana sin días fijos; la semana se completa al hacer los 4 (`META` en `js/logic.js`).
Ellos marcan en el móvil si han entrenado. Antes de planificar, pregunta cómo fue el mes anterior.

Las dosis (se ven y se apuntan en la pestaña Ejercicios) están en `data/pesos.json` (`series`, `reps`, `descanso` en segundos; `corporal: true`
si el peso es lastre, y entonces no se calcula la RM; `peso` es el de partida; `sinPeso: true` si es con goma). Añade ahí cada ejercicio con peso, repeticiones o tiempo
que se proponga: su tarjeta muestra esa dosis. Usa `segundos` en vez de `reps` si es por tiempo, el mismo `id` que en
`exercises.json` (o `ejercicio` si difiere) y no repitas los números en `pasos`.
Cada ejercicio del plan lleva su dibujo animado en `js/anim.js` (lo comprueba `npm test`).

El repositorio es público: solo nombres o motes, sin datos de salud ni lugares concretos.
Tras editar: `npm test`, commit y push a `main`, que es desde donde publica GitHub Pages.
