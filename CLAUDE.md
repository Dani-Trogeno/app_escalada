# Cómo mantener el registro

El usuario dice qué han entrenado y se apunta en `data/registro.json` (una entrada por persona en `personas`).

- `sesiones`: `"AAAA-MM-DD": {"type": "Bloque|Vías|Roca|Fuerza|Dedos|Otro", "minutes": 90, "note": ""}`
- `marcas`: `"<id único>": {"test": "cuelgue|dominadas|grado", "value": 25, "date": "AAAA-MM-DD"}`
- `mensaje`: texto corto para picar al otro.

El repositorio es público: solo nombres o motes, sin datos de salud ni lugares concretos.
Tras editar: `npm test`, commit y push a `main`, que es desde donde publica GitHub Pages.
