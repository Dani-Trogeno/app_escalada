import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasAnim } from '../js/anim.js';

test('todos los ejercicios del plan tienen dibujo', () => {
  const plan = JSON.parse(readFileSync(new URL('../data/plan.json', import.meta.url)));
  assert.deepEqual(plan.entrenos.flatMap(x => x.ejercicios).filter(id => !hasAnim(id)), []);
});
