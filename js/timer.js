import { phases } from './logic.js';

let audio, wake, tick;
let state = null; // { list, i, end, left, paused }
export let config = { prep: 10, work: 7, rest: 3, reps: 6, sets: 3, setRest: 180 };
export let label = '';
const listeners = new Set();
export const onChange = fn => { listeners.clear(); listeners.add(fn); };
const emit = () => listeners.forEach(f => f());

export function setConfig(c, name = '') { stop(); config = { ...c }; label = name; }

export function view() {
  if (!state) return null;
  const p = state.list[state.i];
  if (!p) return { done: true };
  const left = state.paused ? state.left : state.end - Date.now();
  return { ...p, left: Math.max(0, Math.ceil(left / 1000)), paused: state.paused };
}

function beep(freq, dur = 0.15) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq;
  g.gain.value = 0.4;
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + dur);
}

async function keepAwake() {
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* no disponible */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state && !state.paused && state.list[state.i]) keepAwake();
});

let lastSec = null;
function step() {
  if (!state || state.paused) return;
  let changed = false;
  // Usa la hora real: si el móvil se duerme, al volver se pone al día
  while (state.list[state.i] && Date.now() >= state.end) {
    state.i++;
    changed = true;
    if (state.list[state.i]) state.end += state.list[state.i].secs * 1000;
  }
  const v = view();
  if (v.done) { beep(1200, 0.6); clearInterval(tick); wake?.release().catch(() => {}); }
  else if (changed) beep(v.type === 'work' ? 1000 : 500, 0.4);
  else if (v.left <= 3 && v.left !== lastSec) beep(700);
  lastSec = v.left;
  emit();
}

export function start() {
  // El audio debe crearse al pulsar un botón (requisito de iPhone)
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const list = phases(config);
  if (!list.length) return;
  state = { list, i: 0, end: Date.now() + list[0].secs * 1000, paused: false };
  clearInterval(tick);
  tick = setInterval(step, 200);
  keepAwake();
  emit();
}

export function toggle() {
  if (!state) return;
  if (state.paused) state.end = Date.now() + state.left;
  else state.left = state.end - Date.now();
  state.paused = !state.paused;
  emit();
}

export function stop() {
  clearInterval(tick);
  wake?.release().catch(() => {});
  state = null;
  emit();
}
