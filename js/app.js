import { iso, stats, merge, activeDays, rm, weekCount, mondayOf, META, dose, routine } from './logic.js';
import * as timer from './timer.js';
import * as sync from './sync.js';

const $ = s => document.querySelector(s);
const view = $('#view'), dlg = $('#dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PRUEBAS = { cuelgue: 'Cuelgue máx. 20 mm (s)', dominadas: 'Dominadas máx. (reps)', grado: 'Grado máximo de bloque' };

const KEY = 'escalada';
// Solo hay dos usuarios, creados de antemano. Firebase pide un email: se forma a partir del usuario.
const USERS = { escaladadani: 'Dani', escaladamiquel: 'Miquel' };
const GROUP = 'dani-miquel';
const DOMAIN = '@escalada-dani-y-miquel.firebaseapp.com';
let data = { profile: { name: '', group: '', ts: 0 }, sessions: {}, marks: {} };
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* datos corruptos */ }

let exercises = [], plan = { entrenos: [] }, log = { personas: [] }, lifts = [];
let tab = 'calendario', month = new Date(), user = null, members = [], unwatch = null, syncError = '';
let checking = sync.enabled; // true hasta saber si hay una sesión guardada
let offline = false; // sin conexión en un móvil que ya había entrado

const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); upload(); };

function fail(e) { syncError = e.code || e.message; render(); }
function upload() {
  if (user) sync.push(GROUP, user.uid, data).catch(fail);
}

async function connect() {
  unwatch?.();
  unwatch = null;
  members = [];
  syncError = '';
  if (!user) return render();
  const id = user.email.split('@')[0], g = GROUP;
  // Si en este móvil había datos de otra persona, no se mezclan
  if (USERS[data.owner] && data.owner !== id) data = { profile: { ts: 0 }, sessions: {}, marks: {} };
  data.owner = id;
  data.profile = { ...data.profile, name: USERS[id] };
  try {
    const remote = await sync.pull(g, user.uid);
    if (remote) data = merge(data, remote);
    data.profile = { ...data.profile, name: USERS[id] };
    save();
    unwatch = sync.watch(g, m => { members = m.filter(x => USERS[x.owner] && x.owner !== id).map(x => ({ ...x, profile: { ...x.profile, name: USERS[x.owner] } })); if (['calendario', 'plan', 'pique'].includes(tab)) render(); /* Pesos no, para no borrar lo que se escribe */ }, fail);
  } catch (e) { fail(e); }
  render();
}

// Sin Firebase, los datos salen de data/registro.json (lo mantiene Claude)
const fromLog = p => ({ uid: p.id, profile: { name: p.nombre, taunt: p.mensaje, ts: 0 }, sessions: p.sesiones, marks: p.marcas });
function mine() {
  if (sync.enabled) return data;
  const me = members.find(m => m.uid === data.me) || members[0];
  return { ...me, sessions: { ...me.sessions, ...data.sessions }, marks: { ...me.marks, ...data.marks } };
}
const myId = () => sync.enabled ? user?.uid : mine().uid;
const others = () => members.filter(m => m.uid !== myId());
const friend = () => others()[0];

/* ---------- Calendario ---------- */
function calendario() {
  const me = mine(), other = friend();
  const y = month.getFullYear(), m = month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const initial = other ? esc(other.profile.name[0]) : '';
  let cells = 'LMXJVSD'.split('').map(d => `<div class="dow">${d}</div>`).join('') + '<div></div>'.repeat(offset);
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const k = iso(new Date(y, m, d));
    const state = status(me.sessions[k]), theirs = status(other?.sessions?.[k]);
    cells += `<button data-day="${k}" class="${state} ${k === iso(new Date()) ? 'today' : ''}">${d}${theirs ? `<em class="${theirs}">${initial}</em>` : ''}</button>`;
  }
  const row = (name, s) => `<h2>${name}</h2><div class="stats"><div><b>${s.week}/${META}</b>semana${s.week >= META ? ' ✅' : ''}</div><div><b>${s.month}</b>este mes</div><div><b>${s.streak}</b>racha de semanas</div></div>`;
  view.innerHTML = `
    <h1>Calendario</h1>
    <div class="row between"><button data-month="-1">‹</button><h2 style="margin:0">${esc(month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h2><button data-month="1">›</button></div>
    <div class="cal" style="margin-top:10px">${cells}</div>
    <p class="muted">Color del día: tú. ${other ? `Círculo con ${initial}: ${esc(other.profile.name)}. ` : ''}Verde: entrenado · Rojo: no.</p>
    ${row(esc(me.profile?.name || 'Yo') + ' (tú)', stats(me.sessions))}${other ? row(esc(other.profile.name), stats(other.sessions)) : ''}`;
}

const status = s => !s || s.deleted ? '' : s.done === false ? 'missed' : 'done';
const longDate = k => new Date(k + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const dayExercises = p => p.ejercicios.map(id => exercises.find(e => e.id === id)).filter(Boolean);

const inPlan = k => k >= plan.desde && k <= plan.hasta;
const entreno = id => plan.entrenos.find(x => x.id === id);
// Entrenos ya hechos en la semana del día dado
const doneInWeek = (sessions, k) => new Set(activeDays(sessions).filter(d => mondayOf(d) === mondayOf(k)).map(d => sessions[d].s));

function editDay(k, pick) {
  const other = friend();
  const s = mine().sessions[k], theirs = other?.sessions?.[k], state = status(s);
  const result = x => status(x) === 'done' ? `✅ ${esc(entreno(x.s)?.titulo || 'Entrenado')}` : status(x) === 'missed' ? '❌ No entrenado' : 'Sin marcar';
  const line = (name, x) => `<p><b>${name}:</b> ${result(x)}${status(x) && x.note ? ` · ${esc(x.note)}` : ''}</p>`;
  let form = '';
  if (k <= iso(new Date())) {
    const done = doneInWeek(mine().sessions, k);
    const chosen = pick || (state === 'done' && s.s) || plan.entrenos.find(x => !done.has(x.id))?.id;
    const select = inPlan(k) ? `<label>¿Qué entreno?<select name="s">${plan.entrenos.map(x => `<option value="${esc(x.id)}" ${x.id === chosen ? 'selected' : ''}>${esc(x.titulo)}${done.has(x.id) ? ' (hecho)' : ''}</option>`).join('')}</select></label>` : '';
    form = `<form id="dayForm" data-day="${k}">${select}<label>Nota (opcional)<textarea name="note" rows="2" maxlength="300">${state ? esc(s.note) : ''}</textarea></label>
      <div class="row"><button class="primary" value="si">✅ He entrenado</button><button value="no">❌ No he entrenado</button>${state ? '<button type="button" data-delete>Quitar marca</button>' : ''}</div></form>`;
  }
  dlg.innerHTML = `<h3>${esc(longDate(k))}</h3>${line('Tú', s)}${other ? line(esc(other.profile.name), theirs) : ''}${status(s) === 'done' && entreno(s.s) ? `<p><button type="button" data-open="${esc(s.s)}">▶️ Ver la rutina</button></p>` : ''}${form}<p><button type="button" data-close>Cerrar</button></p>`;
  dlg.showModal();
}

/* ---------- Plan y ejercicios ---------- */
const exCard = e => `<div class="card"><div class="row between"><h3>${esc(e.nombre)}</h3><span class="tag">${esc(e.cat)}</span></div>
  <p class="muted">${esc(e.para)}</p>${e.aviso ? `<p>⚠️ ${esc(e.aviso)}</p>` : ''}
  ${doseBlock(e)}
  <details><summary>Cómo se hace</summary><ol>${e.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol></details>
  ${e.crono ? `<button data-timer="${esc(e.id)}">⏱️ Cronometrar</button>` : ''}</div>`;

function planView() {
  const today = iso(new Date()), me = mine(), other = friend();
  const header = `<h1>${esc(plan.nombre)}</h1><p class="muted">${esc(plan.nota)}</p>`;
  if (today > plan.hasta) { view.innerHTML = header + '<p>Este plan ha terminado: toca planificar el siguiente.</p>'; return; }
  const current = mondayOf(today < plan.desde ? plan.desde : today);
  const done = doneInWeek(me.sessions, current);
  const progress = (sessions, monday) => { const n = weekCount(sessions, monday); return `${n}/${META}${n >= META ? ' ✅' : ''}`; };
  const weeks = [];
  for (const d = new Date(plan.desde + 'T12:00'); iso(d) <= plan.hasta; d.setDate(d.getDate() + 7)) weeks.push(iso(d));
  view.innerHTML = header + `<div class="card"><table><tr><th>Semana del</th><th>${esc(me.profile?.name || 'Tú')}</th>${other ? `<th>${esc(other.profile.name)}</th>` : ''}</tr>
      ${weeks.map(w => `<tr><td>${w === current ? '<b>' : ''}${shortDate(w)}${w === current ? '</b>' : ''}</td><td>${progress(me.sessions, w)}</td>${other ? `<td>${progress(other.sessions, w)}</td>` : ''}</tr>`).join('')}</table></div>
    <h2>${today < plan.desde ? `Empieza el ${esc(longDate(plan.desde))}` : 'Los entrenos de esta semana'}</h2>` +
    plan.entrenos.map(x => `<div class="card"><h3>${done.has(x.id) ? '✅ ' : ''}${esc(x.titulo)}</h3>
      <details><summary>Ver ejercicios</summary>${dayExercises(x).map(exCard).join('')}</details>
      <p><button data-open="${esc(x.id)}">▶️ Empezar rutina</button></p>
      ${inPlan(today) && !done.has(x.id) ? `<button class="primary" data-day="${today}" data-pick="${esc(x.id)}">Marcarlo hoy</button>` : ''}</div>`).join('');
}

// Solo los del plan actual, en el orden de los entrenos y sin repetir
const ejercicios = () => { view.innerHTML = '<h1>Ejercicios</h1>' + dayExercises({ ejercicios: [...new Set(plan.entrenos.flatMap(x => x.ejercicios))] }).map(exCard).join(''); };

/* ---------- Rutina paso a paso ---------- */
let session = null; // { id, i, resting }

function sessionSteps() {
  const p = entreno(session.id);
  return routine(dayExercises(p).map(e => {
    const l = liftFor(e.id), d = l && current(l);
    return { id: e.id, sets: d ? +d.sets : 1, rest: d ? +d.rest : 60 };
  }), p.parejas);
}

function openSession(id) {
  timer.stop();
  session = { id, i: 0, resting: false };
  dlg.close(); tab = 'sesion'; render(); scrollTo(0, 0);
}

// Pasa al descanso (con el cronómetro ya en marcha) o a otro paso
function goTo(i, resting = false) {
  timer.stop();
  Object.assign(session, { i, resting });
  if (resting) {
    const secs = sessionSteps()[i].rest;
    timer.setConfig({ prep: 0, work: secs, rest: 0, reps: 1, sets: 1, setRest: 0 }, 'Descanso');
    timer.start([{ type: 'rest', secs, rep: 1, set: 1 }]);
  }
  render(); scrollTo(0, 0);
}

function sesion() {
  const p = entreno(session.id), steps = sessionSteps();
  const head = `<h1>${esc(p.titulo)}</h1>`;
  const mark = `<p><button data-mark="${iso(new Date())}" data-pick="${esc(session.id)}">Marcarlo como hecho hoy</button></p>`;
  if (session.i >= steps.length) {
    view.innerHTML = `${head}<div class="timer work"><div class="num">💪</div><p>¡Rutina terminada!</p></div>${mark}<button data-step="${steps.length - 1}">← Atrás</button>`;
    return;
  }
  const i = Math.max(0, session.i), s = steps[i], next = steps[i + 1];
  const name = id => esc(exercises.find(e => e.id === id).nombre);
  if (session.resting) {
    view.innerHTML = `${head}<div id="clock"></div><p>Después: <b>${name(next.id)}</b> · serie ${next.set} de ${next.sets}</p>
      <div class="row"><button class="primary" data-step="${i + 1}">Siguiente ejercicio →</button><button data-toggle>Pausa / Seguir</button><button data-step="${i}">← Atrás</button></div>`;
    return paintClock();
  }
  const e = exercises.find(x => x.id === s.id), l = liftFor(e.id), d = l && current(l);
  const amount = !d ? '' : l.segundos ? `${l.veces ? `${esc(l.veces)} × ` : ''}${esc(d.secs)} s` : `${esc(d.reps)} repeticiones`;
  view.innerHTML = `${head}<p class="muted">Paso ${i + 1} de ${steps.length}</p>
    <div class="card"><h2 style="margin-top:0">${esc(e.nombre)}</h2>
      ${d ? `<p>Serie ${s.set} de ${s.sets}</p><p class="big">${amount}${d.weight || l.peso === 0 ? ` · ${esc(d.weight)} kg` : ''}</p>` : `<p>${esc(e.para)}</p>`}
      ${e.aviso ? `<p>⚠️ ${esc(e.aviso)}</p>` : ''}
      ${l?.segundos ? '<button data-work>⏱️ Cronómetro</button><div id="clock"></div>' : ''}
      <details${d ? '' : ' open'}><summary>Cómo se hace</summary><ol>${e.pasos.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>
      ${l ? `<details><summary class="btn">✏️ Cambiar peso y ${l.segundos ? 'tiempo' : 'repeticiones'}</summary>${liftForm(l)}</details>` : ''}</div>
    <div class="row">${!next ? `<button class="primary" data-step="${steps.length}">Terminar</button>`
      : s.rest ? `<button class="primary" data-rest>Descanso ${s.rest} s</button>`
      : `<button class="primary" data-step="${i + 1}">Siguiente ejercicio →</button>`}
      ${i ? `<button data-step="${i - 1}">← Atrás</button>` : ''}</div>${mark}`;
  paintClock();
}

/* ---------- Cronómetro ---------- */
const FIELDS = { prep: 'Preparación (s)', work: 'Trabajo (s)', rest: 'Descanso (s)', reps: 'Repeticiones', sets: 'Series', setRest: 'Descanso entre series (s)' };
function crono() {
  const running = timer.view();
  view.innerHTML = `<h1>Cronómetro</h1><p class="muted">${esc(timer.label)}</p><div id="clock"></div>
    <div class="row" style="margin:12px 0">${running ? '<button class="primary" data-toggle>Pausa / Seguir</button><button data-stop>Parar</button>' : '<button class="primary" data-start>Empezar</button>'}</div>
    ${running ? '' : `<form id="timerForm" class="card grid2">${Object.entries(FIELDS).map(([k, t]) => `<label>${t}<input type="number" name="${k}" min="${k === 'work' || k === 'reps' || k === 'sets' ? 1 : 0}" max="3600" value="${esc(timer.config[k])}"></label>`).join('')}</form>`}`;
  paintClock();
}
function paintClock() {
  const el = $('#clock');
  if (!el) return;
  const v = timer.view();
  if (tab !== 'crono' && !v) return void (el.innerHTML = '');
  const names = { prep: 'Prepárate', work: '¡APRIETA!', rest: 'Descansa' };
  if (!v) el.innerHTML = '<div class="timer"><div class="num">0:00</div></div>';
  else if (v.done) el.innerHTML = '<div class="timer work"><div class="num">💪</div><p>¡Terminado!</p></div>';
  else el.innerHTML = `<div class="timer ${v.type}"><p>${names[v.type]}${v.paused ? ' (pausado)' : ''}</p><div class="num">${Math.floor(v.left / 60)}:${String(v.left % 60).padStart(2, '0')}</div>${tab !== 'crono' ? '' : `<p>Rep ${v.rep}/${esc(timer.config.reps)} · Serie ${v.set}/${esc(timer.config.sets)}</p>`}</div>`;
}

/* ---------- Pesos ---------- */
const liftsOf = (marks, id) => Object.entries(marks || {}).filter(([, x]) => x.test === 'peso' && x.ex === id && !x.deleted)
  .sort(([, a], [, b]) => b.date.localeCompare(a.date) || b.ts - a.ts);
const liftText = (e, x) => `${esc(x.weight)} kg · ${esc(x.sets)}×${esc(e.segundos ? `${x.secs} s` : x.reps)} · descanso ${esc(x.rest)} s${e.corporal ? '' : ` · RM ≈ ${rm(x.weight, x.reps)} kg`}`;
const liftFor = exId => lifts.find(l => (l.ejercicio || l.id) === exId);
// Lo que toca ahora: lo último que has guardado o, si no hay nada, lo propuesto
const current = l => dose(l, liftsOf(mine().marks, l.id)[0]?.[1]);

function liftForm(l) {
  const d = current(l);
  const field = (name, label, value, min, step = 1) => `<label>${label}<input type="number" inputmode="decimal" name="${name}" min="${min}" max="999" step="${step}" value="${esc(value)}" required></label>`;
  return `<form class="liftForm grid2" data-lift="${esc(l.id)}">
    ${field('weight', l.corporal ? 'Peso añadido (kg)' : 'Peso (kg)', d.weight, 0, 0.25)}${l.segundos ? field('secs', 'Tiempo (s)', d.secs, 1) : field('reps', 'Repeticiones', d.reps, 1)}
    ${field('sets', 'Series', d.sets, 1)}${field('rest', 'Descanso (s)', d.rest, 0)}
    <button class="primary">Guardar</button></form>`;
}

// El cronómetro usa tus segundos, series y descanso
function timerFor(e) {
  const l = liftFor(e.id);
  if (!l?.segundos) return e.crono;
  const d = current(l);
  return l.veces ? { ...e.crono, work: d.secs, sets: d.sets, setRest: d.rest } : { ...e.crono, work: d.secs, rest: d.rest, reps: d.sets };
}

function doseBlock(e) {
  const l = liftFor(e.id);
  if (!l) return '';
  const d = current(l);
  return `<p><b>${esc(d.sets)} series × ${l.segundos ? `${l.veces ? `${esc(l.veces)} × ` : ''}${esc(d.secs)} s` : `${esc(d.reps)} repeticiones`}</b> · descanso ${esc(d.rest)} s${d.weight || l.peso === 0 ? ` · ${esc(d.weight)} kg` : ''}</p>
    <p><button type="button" data-pause="${esc(d.rest)}">⏱️ Descanso ${esc(d.rest)} s</button></p>
    <details><summary class="btn">✏️ Cambiar peso y ${l.segundos ? 'tiempo' : 'repeticiones'}</summary>${liftForm(l)}</details>`;
}
const shortDate = k => new Date(k + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

function pesos() {
  const me = mine(), other = friend();
  view.innerHTML = '<h1>Pesos</h1>' + lifts.map(e => {
    const history = liftsOf(me.marks, e.id), last = history[0]?.[1], theirs = liftsOf(other?.marks, e.id)[0]?.[1];
    return `<div class="card"><h3>${esc(e.nombre)}</h3><p class="muted">Propuesto: ${esc(e.series)}×${esc(e.segundos ? `${e.segundos} s` : e.reps)}, descanso ${esc(e.descanso)} s${e.peso != null ? `, ${esc(e.peso)} kg` : ''}. ${esc(e.nota)}</p>
      <p>${last ? `<b>Última (${shortDate(last.date)}):</b> ${liftText(e, last)}` : 'Aún no has apuntado nada.'}</p>
      ${theirs ? `<p class="muted">${esc(other.profile.name)} (${shortDate(theirs.date)}): ${liftText(e, theirs)}</p>` : ''}
      <details><summary class="btn">✏️ Cambiar peso y ${e.segundos ? 'tiempo' : 'repeticiones'}</summary>${liftForm(e)}</details>
      ${history.length ? `<details><summary>Historial (${history.length})</summary>${history.map(([id, x]) => `<div class="row between"><span class="muted">${shortDate(x.date)}: ${liftText(e, x)}</span><button data-unlift="${esc(id)}" aria-label="Borrar">✕</button></div>`).join('')}</details>` : ''}</div>`;
  }).join('');
}

/* ---------- Pique ---------- */
function best(marks, test) {
  const values = Object.values(marks || {}).filter(x => x.test === test && !x.deleted).map(x => x.value);
  if (!values.length) return '—';
  // Los grados (6a+, V4…) se comparan como texto "natural"
  return values.sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true })).at(-1);
}

function pique() {
  const all = [{ ...mine(), uid: myId() }, ...others()];
  const rows = all.map(m => ({ m, s: stats(m.sessions) })).sort((a, b) => b.s.month - a.s.month || b.s.week - a.s.week);
  const name = m => esc(m.profile?.name || 'Yo');
  const taunts = all.filter(m => m.profile?.taunt).sort((a, b) => b.profile.ts - a.profile.ts);
  view.innerHTML = `<h1>Pique 🔥</h1>
    <div class="card"><table><tr><th></th><th>Semana</th><th>Mes</th><th>Total</th><th>Racha</th></tr>
      ${rows.map((r, i) => `<tr><td>${all.length > 1 && i === 0 && r.s.month ? '👑 ' : ''}${name(r.m)}</td><td>${r.s.week}/${META}</td><td>${r.s.month}</td><td>${r.s.total}</td><td>${r.s.streak}</td></tr>`).join('')}</table></div>
    <div class="card"><h3>Récords</h3><table><tr><th></th>${all.map(m => `<th>${name(m)}</th>`).join('')}</tr>
      ${Object.entries(PRUEBAS).map(([k, t]) => `<tr><td>${t}</td>${all.map(m => `<td>${esc(best(m.marks, k))}</td>`).join('')}</tr>`).join('')}</table>
      ${sync.enabled ? `<form id="markForm" class="row" style="margin-top:10px"><select name="test">${Object.entries(PRUEBAS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><input name="value" placeholder="Tu marca (ej. 25 o 6b+)" maxlength="10" required><button>Apuntar marca</button></form>` : ''}</div>
    ${taunts.map(m => `<div class="card">💬 <b>${name(m)}:</b> ${esc(m.profile.taunt)}</div>`).join('')}
    ${account()}`;
}

const ERRORS = {
  'auth/invalid-credential': 'usuario o contraseña incorrectos',
  'auth/configuration-not-found': 'falta activar Authentication en Firebase',
  'auth/operation-not-allowed': 'falta activar Correo/contraseña en Firebase',
  'permission-denied': 'revisa la base de datos y las reglas en Firebase',
};

function account() {
  const p = data.profile;
  const err = syncError ? `<p>⚠️ No se pudo (${esc(ERRORS[syncError] || syncError)})</p>` : '';
  if (!sync.enabled) return `<div class="card"><h3>¿Quién eres en este móvil?</h3><div class="row">${members.map(m => `<button data-me="${esc(m.uid)}" class="${m.uid === myId() ? 'primary' : ''}">${esc(m.profile.name)}</button>`).join('')}</div>
    <p class="muted">Marca tus días en el calendario. Para que os veáis el uno al otro falta activar la sincronización.</p></div>`;
  if (!user) return `<div class="card"><p class="muted">Sin conexión: los cambios se subirán cuando vuelvas a abrir la app con internet.</p></div>`;
  return `<form id="profileForm" class="card"><h3>${esc(p.name)}</h3>${err}
    <label>Mensaje para picar<input name="taunt" maxlength="120" value="${esc(p.taunt)}" placeholder="¿Hoy tampoco vas al roco?"></label>
    <div class="row"><button class="primary">Guardar</button><button type="button" data-logout>Cerrar sesión</button></div></form>`;
}

async function enter(name, pass) {
  const id = name.trim().toLowerCase();
  if (!USERS[id]) return fail({ code: 'auth/invalid-credential' });
  try { await sync.login(id + DOMAIN, pass.trim().toLowerCase()); }
  catch (e) { fail(e); }
}

/* ---------- Eventos ---------- */
const VIEWS = { calendario, plan: planView, ejercicios, crono, pesos, pique, sesion };
// Sin sesión solo se ve la pantalla de entrada
function loginView() {
  view.innerHTML = checking ? '<p class="muted">Cargando…</p>' : `<h1>Escalada 🧗</h1><form id="authForm" class="card">
    ${syncError ? `<p>⚠️ No se pudo entrar (${esc(ERRORS[syncError] || syncError)})</p>` : ''}
    <label>Usuario<input name="user" required autocomplete="username" autocapitalize="none"></label>
    <label>Contraseña<input name="pass" type="password" required autocomplete="current-password"></label>
    <button class="primary">Entrar</button></form>`;
}

function render() {
  const locked = sync.enabled && !user && !offline;
  $('#tabs').hidden = locked;
  if (locked) { dlg.close(); return loginView(); }
  VIEWS[tab]();
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === (tab === 'sesion' ? 'plan' : tab)));
}

let wasDone = false;
function onTimer() {
  if (tab !== 'crono') return paintClock();
  const done = !!timer.view()?.done;
  if (done && !wasDone) crono(); else paintClock();
  wasDone = done;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.tab) { if (tab === 'sesion') timer.stop(); tab = d.tab; render(); scrollTo(0, 0); }
  else if (d.day) editDay(d.day, d.pick);
  else if (d.open) openSession(d.open);
  else if (d.mark) editDay(d.mark, d.pick);
  else if (d.step) goTo(+d.step);
  else if ('rest' in d) goTo(session.i, true);
  else if (d.pause) {
    // La cuenta atrás sale debajo del botón, sin moverse de la pantalla
    const secs = +d.pause;
    timer.setConfig({ prep: 0, work: secs, rest: 0, reps: 1, sets: 1, setRest: 0 }, 'Descanso');
    timer.start([{ type: 'rest', secs, rep: 1, set: 1 }]);
    $('#clock')?.remove();
    b.parentElement.insertAdjacentHTML('afterend', '<div id="clock"></div>');
    paintClock();
  }
  else if ('work' in d) {
    const e = exercises.find(x => x.id === sessionSteps()[session.i].id), secs = current(liftFor(e.id)).secs;
    timer.setConfig({ prep: 5, work: +secs, rest: liftFor(e.id).veces ? e.crono.rest : 0, reps: liftFor(e.id).veces || 1, sets: 1, setRest: 0 }, e.nombre);
    timer.start();
  }
  else if (d.unlift) { if (confirm('¿Borrar este registro?')) { data.marks[d.unlift] = { ...data.marks[d.unlift], deleted: true, ts: Date.now() }; save(); render(); } }
  else if (d.month) { month = new Date(month.getFullYear(), month.getMonth() + +d.month, 1); render(); }
  else if (d.me) { data.me = d.me; save(); render(); }
  else if ('close' in d) dlg.close();
  else if ('delete' in d) { data.sessions[$('#dayForm').dataset.day] = { deleted: true, ts: Date.now() }; save(); dlg.close(); render(); }
  else if (d.timer) { dlg.close(); const ex = exercises.find(x => x.id === d.timer); if (!(timer.label === ex.nombre && timer.view() && !timer.view().done)) timer.setConfig(timerFor(ex), ex.nombre); tab = 'crono'; render(); scrollTo(0, 0); }
  else if ('start' in d) { if ($('#timerForm').reportValidity()) { timer.start(); crono(); } }
  else if ('toggle' in d) timer.toggle();
  else if ('stop' in d) { timer.stop(); crono(); }
  else if ('logout' in d) sync.logout();
});

document.addEventListener('input', e => {
  if (e.target.form?.id !== 'timerForm') return;
  const values = Object.fromEntries([...new FormData(e.target.form)].map(([k, v]) => [k, Math.max(0, Math.min(3600, +v || 0))]));
  timer.setConfig(values);
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.classList.contains('liftForm')) {
    const amount = 'secs' in v ? { secs: +v.secs } : { reps: +v.reps };
    data.marks[Date.now()] = { test: 'peso', ex: f.dataset.lift, weight: +v.weight, ...amount, sets: +v.sets, rest: +v.rest, date: iso(new Date()), ts: Date.now() };
    save();
    if (tab === 'sesion' || (tab === 'pesos' && !dlg.open)) return render();
    // En una tarjeta solo se repinta esa, para no cerrar el día ni mover la pantalla
    const l = lifts.find(x => x.id === f.dataset.lift);
    f.closest('.card').outerHTML = exCard(exercises.find(x => x.id === (l.ejercicio || l.id)));
  } else if (f.id === 'dayForm') {
    const done = e.submitter?.value !== 'no';
    data.sessions[f.dataset.day] = { done, ...(done && v.s ? { s: v.s } : {}), note: v.note, ts: Date.now() };
    save(); dlg.close(); render();
  } else if (f.id === 'markForm') {
    const value = v.test === 'grado' ? v.value.trim() : parseFloat(v.value.replace(',', '.'));
    if (value === '' || Number.isNaN(value)) return alert('Escribe un número');
    data.marks[Date.now()] = { test: v.test, value, date: iso(new Date()), ts: Date.now() };
    save(); render();
  } else if (f.id === 'authForm') {
    syncError = '';
    await enter(v.user, v.pass);
  } else if (f.id === 'profileForm') {
    data.profile = { ...data.profile, taunt: v.taunt.trim(), ts: Date.now() };
    save(); render();
  }
});

timer.onChange(onTimer);

const load = async url => (await fetch(url)).json();
[exercises, plan, log, lifts] = await Promise.all(['exercises', 'plan', 'registro', 'pesos'].map(n => load(`data/${n}.json`)));
if (!sync.enabled) members = log.personas.map(fromLog);
render();
if (sync.enabled) sync.init(u => {
  if (u && !USERS[u.email.split('@')[0]]) return sync.logout();
  user = u;
  checking = false;
  offline = false;
  if (!u) { tab = 'calendario'; timer.stop(); }
  connect();
}).catch(e => { checking = false; offline = !!data.owner; fail(e); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
