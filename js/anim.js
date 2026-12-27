// Dibujos animados de cada ejercicio (propios, en SVG). Cada uno alterna dos posturas, A y B.
// "l" son líneas (trazos del cuerpo), "h" la cabeza y "w" un peso o una rueda: [A, B].
const floor = '<path d="M5 94H115"/>';
const bar = '<path d="M20 11H100"/>';
const edge = '<rect x="30" y="7" width="60" height="7" rx="2"/>';
const hang = (up, grip = 45, out = 36) => ({
  l: [`${grip},12 48,26 52,40`, `${120 - grip},12 72,26 68,40`, '52,40 68,40', '60,40 60,64', '60,64 56,76 56,89', '60,64 64,76 64,89'],
  b: [`${grip},12 ${out},${up + 8} 52,${up}`, `${120 - grip},12 ${120 - out},${up + 8} 68,${up}`, `52,${up} 68,${up}`, `60,${up} 60,${up + 24}`, `60,${up + 24} 56,${up + 36} 56,${up + 49}`, `60,${up + 24} 64,${up + 36} 64,${up + 49}`],
});
const split = x => ({ l: x.l.map((a, i) => [a, x.b[i]]) });

const ANIM = {
  dominadas: { bg: bar, ...split(hang(20)), h: [[60, 32], [60, 9]], w: [[60, 70], [60, 50]] },
  'dominadas-biceps': { bg: bar, ...split(hang(20, 52, 49)), h: [[60, 32], [60, 9]] },
  suspensiones: { bg: edge, ...split(hang(36, 45, 47)), h: [[60, 32], [60, 28]], w: [[60, 70], [60, 66]] },
  repeaters: { bg: edge + floor, l: [['45,12 48,26 52,40', '42,66 44,54 52,42'], ['75,12 72,26 68,40', '78,66 76,54 68,42'], ['52,40 68,40', '52,42 68,42'],
    ['60,40 60,64', '60,42 60,66'], ['60,64 56,76 56,89', '60,66 56,80 56,93'], ['60,64 64,76 64,89', '60,66 64,80 64,93']], h: [[60, 32], [60, 33]] },
  hollow: { bg: floor, l: [['12,90 40,90', '18,70 42,83'], ['40,90 62,90', '42,83 62,90'], ['62,90 80,90 98,90', '62,90 79,83 96,75']], h: [[32, 87], [34, 77]] },
  lumbares: { bg: floor, l: [['14,90 42,90', '14,76 42,81'], ['42,90 62,90', '42,81 62,90'], ['62,90 80,90 98,90', '62,90 80,85 97,75']], h: [[34, 87], [33, 76]] },
  'fondos-hombro': { bg: floor, l: [['24,92 40,66 56,42', '24,92 42,68 62,48'], ['56,42 74,62', '62,48 82,76'], ['74,62 83,77 92,92', '82,76 76,86 92,92']], h: [[78, 70], [92, 84]] },
  flexiones: { bg: floor, l: [['18,91 48,77 76,63', '18,91 47,86 76,82'], ['76,63 78,77 79,92', '76,82 64,76 79,92']], h: [[86, 59], [87, 80]] },
  'fondos-triceps': { bg: floor + '<path d="M22 62H48M25 62V94M45 62V94M24 62V38"/>', l: [['48,62 48,49 52,36', '48,62 36,53 52,52'], ['52,36 56,62', '52,52 58,78'],
    ['56,62 76,66 94,92', '58,78 78,72 94,92']], h: [[54, 27], [54, 43]] },
  'bloqueo-piernas': { bg: floor + '<path d="M28 8V94"/>', l: [['34,30 35,54', '34,44 35,68'], ['35,54 50,72 58,92', '35,68 58,68 58,92'], ['34,32 42,44 46,54', '34,46 42,58 46,66']], h: [[37, 20], [37, 34]] },
  // Tumbado, codo a 90º sobre una toalla: la goma viene de detrás de la cabeza y la mano va hacia los pies
  'compensatorios-hombro': { bg: '<path d="M5 88H115"/><rect x="50" y="79" width="22" height="7" rx="3"/>', l: [['8,83 30,83 72,81', '8,83 30,83 72,81'], ['72,81 92,81', '72,81 92,81'], ['92,81 62,74', '92,81 62,74'], ['62,74 62,38', '62,74 34,54']], h: [[103, 79], [103, 79]], g: ['116,40 62,38', '116,40 34,54'] },
  'compensatorios-muneca': { bg: '<path d="M10 66H74M16 66V94M68 66V94"/>', l: [['14,60 72,60'], ['72,60 92,74', '72,60 91,45']], w: [[95, 76], [94, 42]] },
  'rueda-abdominal': { bg: floor, l: [['18,91 36,91'], ['36,91 40,66', '36,91 54,78'], ['40,66 62,58', '54,78 80,76'], ['62,58 66,85', '80,76 104,85']], h: [[72, 56], [90, 74]], w: [[66, 86], [104, 86]] },
};

// Ida y vuelta, con una pausa en cada extremo
const move = (attr, a, b) => b === undefined || a === b ? '' :
  `<animate attributeName="${attr}" values="${a};${b};${b};${a};${a}" keyTimes="0;0.35;0.5;0.85;1" dur="3s" repeatCount="indefinite"/>`;

export const hasAnim = id => id in ANIM;

export function anim(id, label = '') {
  const x = ANIM[id];
  if (!x) return '';
  const lines = x.l.map(([a, b]) => `<polyline points="${a}">${move('points', a, b)}</polyline>`).join('');
  const dot = (p, r, cls) => p ? `<circle class="${cls}" cx="${p[0][0]}" cy="${p[0][1]}" r="${r}">${move('cx', p[0][0], p[1][0])}${move('cy', p[0][1], p[1][1])}</circle>` : '';
  const band = x.g ? `<polyline class="band" points="${x.g[0]}">${move('points', ...x.g)}</polyline>` : '';
  return `<svg class="anim" viewBox="0 0 120 100" role="img" aria-label="${label}"><g class="bg">${x.bg || ''}</g>${band}${lines}${dot(x.h, 7, 'head')}${dot(x.w, 5, 'weight')}</svg>`;
}
