// Funciones puras (sin DOM), probadas en tests/logic.test.js
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const activeDays = sessions => Object.keys(sessions || {}).filter(k => !sessions[k].deleted && sessions[k].done !== false).sort();

const monday = d => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - (m.getDay() + 6) % 7); return m; };

export const META = 4; // entrenos para completar una semana

// Entrenos distintos hechos en la semana que empieza el lunes dado (repetir el mismo cuenta una vez)
export function weekCount(sessions, mondayIso) {
  const end = new Date(mondayIso + 'T12:00');
  end.setDate(end.getDate() + 6);
  const days = activeDays(sessions).filter(k => k >= mondayIso && k <= iso(end));
  return new Set(days.map(k => sessions[k].s || k)).size;
}

export const mondayOf = k => iso(monday(new Date(k + 'T12:00')));

export function stats(sessions, now = new Date()) {
  const days = activeDays(sessions);
  const today = iso(now), month = today.slice(0, 7);
  const full = w => weekCount(sessions, iso(w)) >= META;
  // Racha: semanas completas seguidas (la actual aún puede estar a medias)
  let streak = 0;
  const w = monday(now);
  if (!full(w)) w.setDate(w.getDate() - 7);
  while (full(w)) { streak++; w.setDate(w.getDate() - 7); }
  return {
    week: weekCount(sessions, iso(monday(now))),
    month: days.filter(k => k.startsWith(month) && k <= today).length,
    total: days.length,
    streak,
  };
}

// RM estimada (fórmula de Epley): peso máximo para una repetición
export const rm = (weight, reps) => reps <= 1 ? weight : Math.round(weight * (1 + reps / 30) * 2) / 2;

// Dosis actual de un ejercicio: la última apuntada y, si falta algo, la propuesta
export const dose = (def, last) => ({
  weight: last?.weight ?? def.peso ?? 0,
  sets: last?.sets ?? def.series,
  rest: last?.rest ?? def.descanso,
  ...(def.segundos ? { secs: last?.secs ?? def.segundos } : { reps: last?.reps ?? def.reps }),
});

// Orden de la sesión, serie a serie. Por parejas (biseries) se alternan los dos y solo se descansa tras la segunda
export function routine(items, pairs) {
  const out = [], size = pairs ? 2 : 1;
  for (let i = 0; i < items.length; i += size) {
    const group = items.slice(i, i + size);
    for (let set = 1; set <= Math.max(...group.map(x => x.sets)); set++) {
      const turn = group.filter(x => x.sets >= set);
      const rest = Math.max(...turn.map(x => x.rest));
      turn.forEach((x, j) => out.push({ id: x.id, set, sets: x.sets, rest: j === turn.length - 1 && (!pairs || set === 2) ? rest : 0 }));
    }
  }
  if (out.length) out.at(-1).rest = 0;
  return out;
}

// Fusiona dos copias de los datos: en cada entrada gana la más reciente
export function merge(a, b) {
  const out = { ...a, sessions: { ...a.sessions }, marks: { ...a.marks } };
  for (const field of ['sessions', 'marks'])
    for (const [k, v] of Object.entries(b[field] || {}))
      if (!out[field][k] || v.ts > out[field][k].ts) out[field][k] = v;
  if (b.profile && (b.profile.ts || 0) > (a.profile?.ts || 0)) out.profile = b.profile;
  return out;
}

// Convierte una configuración de cronómetro en la lista de fases
export function phases({ prep, work, rest, reps, sets, setRest }) {
  const list = [];
  if (prep > 0) list.push({ type: 'prep', secs: prep, rep: 1, set: 1 });
  for (let set = 1; set <= sets; set++)
    for (let rep = 1; rep <= reps; rep++) {
      list.push({ type: 'work', secs: work, rep, set });
      if (rep < reps && rest > 0) list.push({ type: 'rest', secs: rest, rep, set });
      else if (rep === reps && set < sets && setRest > 0) list.push({ type: 'rest', secs: setRest, rep, set });
    }
  return list;
}
