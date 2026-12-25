import test from 'node:test';
import assert from 'node:assert/strict';
import { stats, merge, phases, rm, dose, routine } from '../js/logic.js';

const s = (...days) => Object.fromEntries(days.map(d => [d, { ts: 1 }]));

test('semana, mes y racha', () => {
  const r = stats(s('2026-12-14', '2026-12-23', '2026-12-24', '2026-11-30'), new Date(2026, 11, 25));
  assert.deepEqual(r, { week: 2, month: 3, total: 4, streak: 2 });
});

test('un día marcado como no entrenado no cuenta', () => {
  assert.equal(stats({ '2026-12-23': { done: false, ts: 1 } }, new Date(2026, 11, 25)).total, 0);
});

test('la racha no se rompe si la semana actual aún está vacía', () => {
  assert.equal(stats(s('2026-12-16'), new Date(2026, 11, 21)).streak, 1);
});

test('merge: gana la entrada más reciente, incluidos los borrados', () => {
  const a = { sessions: { d: { ts: 1 }, e: { ts: 5 } }, marks: {}, profile: { ts: 2 } };
  const b = { sessions: { d: { ts: 2, deleted: true }, e: { ts: 3, deleted: true } }, marks: {}, profile: { ts: 1 } };
  const m = merge(a, b);
  assert.equal(m.sessions.d.deleted, true);
  assert.equal(m.sessions.e.deleted, undefined);
  assert.equal(m.profile.ts, 2);
});

test('fases de repeaters', () => {
  const p = phases({ prep: 10, work: 7, rest: 3, reps: 6, sets: 3, setRest: 180 });
  assert.equal(p.filter(x => x.type === 'work').length, 18);
  assert.equal(p.reduce((n, x) => n + x.secs, 0), 10 + 18 * 7 + 15 * 3 + 2 * 180);
});

test('RM estimada', () => {
  assert.equal(rm(60, 1), 60);
  assert.equal(rm(60, 5), 70);
});

test('dosis: la propuesta hasta que apuntas la tuya', () => {
  const def = { series: 4, segundos: 30, descanso: 60 };
  assert.deepEqual(dose(def), { weight: 0, sets: 4, rest: 60, secs: 30 });
  assert.equal(dose(def, { secs: 45, sets: 3, rest: 0, weight: 2 }).secs, 45);
});

test('rutina por parejas: alterna series y descansa tras cada vuelta', () => {
  const r = routine([{ id: 'a', sets: 2, rest: 180 }, { id: 'b', sets: 1, rest: 60 }, { id: 'c', sets: 1, rest: 90 }], true);
  assert.deepEqual(r.map(x => [x.id, x.set, x.rest]), [['a', 1, 0], ['b', 1, 180], ['a', 2, 180], ['c', 1, 0]]);
});
