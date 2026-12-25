import { iso, stats, merge, activeDays } from './logic.js';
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

let exercises = [], plan = { dias: {} }, log = { personas: [] };
let tab = 'calendario', month = new Date(), user = null, members = [], unwatch = null, syncError = '';
let shown = null; // uid del amigo cuyo calendario se está viendo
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
  if (data.owner && data.owner !== id) data = { profile: { ts: 0 }, sessions: {}, marks: {} };
  data.owner = id;
  try {
    const remote = await sync.pull(g, user.uid);
    if (remote) data = merge(data, remote);
    data.profile = { ...data.profile, name: USERS[id] || id };
    save();
    unwatch = sync.watch(g, m => { members = m; if (tab === 'pique' || tab === 'calendario') render(); }, fail);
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

/* ---------- Calendario ---------- */
function calendario() {
  const friend = others().find(m => m.uid === shown);
  const src = friend || mine();
  const s = stats(src.sessions);
  const y = month.getFullYear(), m = month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  let cells = 'LMXJVSD'.split('').map(d => `<div class="dow">${d}</div>`).join('') + '<div></div>'.repeat(offset);
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const date = new Date(y, m, d), k = iso(date);
    const state = status(src.sessions[k]);
    cells += `<button data-day="${k}" class="${state} ${k === iso(new Date()) ? 'today' : ''}">${d}${plan.dias[k] && !state ? '<i></i>' : ''}</button>`;
  }
  view.innerHTML = `
    <h1>${friend ? 'Calendario de ' + esc(friend.profile?.name) : 'Mi calendario'}</h1>
    ${others().length ? `<div class="row"><button data-who="" class="${friend ? '' : 'primary'}">Yo</button>${others().map(o => `<button data-who="${esc(o.uid)}" class="${o.uid === shown ? 'primary' : ''}">${esc(o.profile?.name)}</button>`).join('')}</div>` : ''}
    <div class="stats"><div><b>${s.week}</b>semana</div><div><b>${s.month}</b>mes</div><div><b>${s.streak}</b>sem. de racha</div></div>
    <div class="row between"><button data-month="-1">‹</button><h2 style="margin:0">${esc(month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h2><button data-month="1">›</button></div>
    <div class="cal" style="margin-top:10px">${cells}</div>
    <p class="muted">Verde: entrenado · Rojo: no · Punto azul: toca entrenar. Toca un día para verlo.</p>`;
}

const status = s => !s || s.deleted ? '' : s.done === false ? 'missed' : 'done';
const longDate = k => new Date(k + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const dayExercises = p => p.ejercicios.map(id => exercises.find(e => e.id === id)).filter(Boolean);

function editDay(k) {
  const friend = others().find(m => m.uid === shown);
  const s = (friend || mine()).sessions[k], p = plan.dias[k], state = status(s);
  const planned = p ? `<p><b>${esc(p.titulo)}</b></p>${p.nota ? `<p>${esc(p.nota)}</p>` : ''}${dayExercises(p).map(exCard).join('')}` : '<p class="muted">Sin entreno planificado.</p>';
  const result = state === 'done' ? '✅ Entrenado' : state === 'missed' ? '❌ No entrenado' : 'Sin marcar';
  let form = '';
  if (!friend && k <= iso(new Date()))
    form = `<form id="dayForm" data-day="${k}"><label>Nota (opcional)<textarea name="note" rows="2" maxlength="300">${state ? esc(s.note) : ''}</textarea></label>
      <div class="row"><button class="primary" value="si">✅ He entrenado</button><button value="no">❌ No he entrenado</button>${state ? '<button type="button" data-delete>Quitar marca</button>' : ''}</div></form>`;
  dlg.innerHTML = `<h3>${esc(longDate(k))}</h3><p>${result}</p>${friend && state && s.note ? `<p>${esc(s.note)}</p>` : ''}${planned}${form}<p><button type="button" data-close>Cerrar</button></p>`;
  dlg.showModal();
}

/* ---------- Plan y ejercicios ---------- */
const exCard = e => `<div class="card"><div class="row between"><h3>${esc(e.nombre)}</h3><span class="tag">${esc(e.cat)}</span></div>
  <p class="muted">${esc(e.para)}</p>${e.aviso ? `<p>⚠️ ${esc(e.aviso)}</p>` : ''}
  <details><summary>Cómo se hace</summary><ol>${e.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol></details>
  ${e.crono ? `<button data-timer="${esc(e.id)}">⏱️ Cronometrar</button>` : ''}</div>`;

function planView() {
  const today = iso(new Date());
  const next = Object.keys(plan.dias).filter(k => k > today).sort();
  const p = plan.dias[today];
  view.innerHTML = `<h1>${esc(plan.nombre)}</h1><p class="muted">${esc(plan.nota)}</p>
    <h2>Hoy</h2>${p ? `<p><b>${esc(p.titulo)}</b></p>${dayExercises(p).map(exCard).join('')}` : '<p>Descanso.</p>'}
    <button class="primary" data-day="${today}" data-own>Marcar hoy</button>
    <h2>Próximos días</h2>` + (next.map(k => `<div class="card"><button data-day="${k}" data-own>${esc(longDate(k))}</button> ${esc(plan.dias[k].titulo)}</div>`).join('') || '<p class="muted">Toca planificar el mes que viene.</p>');
}

const ejercicios = () => { view.innerHTML = '<h1>Ejercicios</h1>' + exercises.map(exCard).join(''); };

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
  const names = { prep: 'Prepárate', work: '¡APRIETA!', rest: 'Descansa' };
  if (!v) el.innerHTML = '<div class="timer"><div class="num">0:00</div></div>';
  else if (v.done) el.innerHTML = '<div class="timer work"><div class="num">💪</div><p>¡Terminado!</p></div>';
  else el.innerHTML = `<div class="timer ${v.type}"><p>${names[v.type]}${v.paused ? ' (pausado)' : ''}</p><div class="num">${Math.floor(v.left / 60)}:${String(v.left % 60).padStart(2, '0')}</div><p>Rep ${v.rep}/${esc(timer.config.reps)} · Serie ${v.set}/${esc(timer.config.sets)}</p></div>`;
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
      ${rows.map((r, i) => `<tr><td>${all.length > 1 && i === 0 && r.s.month ? '👑 ' : ''}${name(r.m)}</td><td>${r.s.week}</td><td>${r.s.month}</td><td>${r.s.total}</td><td>${r.s.streak}</td></tr>`).join('')}</table></div>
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
const VIEWS = { calendario, plan: planView, ejercicios, crono, pique };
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
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
}

let wasDone = false;
function onTimer() {
  if (tab !== 'crono') return;
  const done = !!timer.view()?.done;
  if (done && !wasDone) crono(); else paintClock();
  wasDone = done;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.tab) { tab = d.tab; render(); scrollTo(0, 0); }
  else if (d.day) { if ('own' in d) shown = null; editDay(d.day); }
  else if (d.month) { month = new Date(month.getFullYear(), month.getMonth() + +d.month, 1); render(); }
  else if (d.me) { data.me = d.me; shown = null; save(); render(); }
  else if ('who' in d) { shown = d.who || null; render(); }
  else if ('close' in d) dlg.close();
  else if ('delete' in d) { data.sessions[$('#dayForm').dataset.day] = { deleted: true, ts: Date.now() }; save(); dlg.close(); render(); }
  else if (d.timer) { dlg.close(); const ex = exercises.find(x => x.id === d.timer); timer.setConfig(ex.crono, ex.nombre); tab = 'crono'; render(); scrollTo(0, 0); }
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
  if (f.id === 'dayForm') {
    data.sessions[f.dataset.day] = { done: e.submitter?.value !== 'no', note: v.note, ts: Date.now() };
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
[exercises, plan, log] = await Promise.all(['exercises', 'plan', 'registro'].map(n => load(`data/${n}.json`)));
if (!sync.enabled) members = log.personas.map(fromLog);
render();
if (sync.enabled) sync.init(u => {
  user = u;
  checking = false;
  offline = false;
  if (!u) { shown = null; tab = 'calendario'; timer.stop(); }
  connect();
}).catch(e => { checking = false; offline = !!data.owner; fail(e); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
