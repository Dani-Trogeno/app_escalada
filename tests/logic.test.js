import test from 'node:test';
import assert from 'node:assert/strict';
import { stats, merge, phases, rm, dose, routine } from '../js/logic.js';

const s = (...days) => Object.fromEntries(days.map(d => [d, { ts: 1 }]));

test('semana, mes y racha de semanas completas', () => {
  const r = stats(s('2026-12-14', '2026-12-15', '2026-12-17', '2026-12-19', '2026-12-22'), new Date(2026, 11, 25));
  assert.deepEqual(r, { week: 1, month: 5, total: 5, streak: 1 });
});

test('con 3 entrenos la semana no se completa', () => {
  assert.equal(stats(s('2026-12-14', '2026-12-15', '2026-12-17'), new Date(2026, 11, 21)).streak, 0);
});

test('repetir el mismo entreno cuenta una sola vez', () => {
  const r = stats({ '2026-12-21': { s: 'casa1', ts: 1 }, '2026-12-22': { s: 'casa1', ts: 1 }, '2026-12-23': { s: 'casa2', ts: 1 } }, new Date(2026, 11, 25));
  assert.equal(r.week, 2);
});

test('un día marcado como no entrenado no cuenta', () => {
  assert.equal(stats({ '2026-12-23': { done: false, ts: 1 } }, new Date(2026, 11, 25)).total, 0);
});

test('la racha no se rompe si la semana actual está a medias', () => {
  assert.equal(stats(s('2026-12-14', '2026-12-15', '2026-12-17', '2026-12-19'), new Date(2026, 11, 21)).streak, 1);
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

test('rutina por biseries: 3 vueltas y descanso solo tras la segunda', () => {
  const r = routine([{ id: 'a', sets: 3, rest: 180 }, { id: 'b', sets: 3, rest: 60 }], true);
  assert.deepEqual(r.map(x => [x.id, x.set, x.rest]), [['a', 1, 0], ['b', 1, 0], ['a', 2, 0], ['b', 2, 180], ['a', 3, 0], ['b', 3, 0]]);
});

test('dosis: peso de partida', () => {
  const def = { series: 3, reps: 5, descanso: 120, peso: 10 };
  assert.equal(dose(def).weight, 10);
  assert.equal(dose(def, { weight: 0 }).weight, 0);
});
