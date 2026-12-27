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
  hollow: { once: true, bg: floor, l: [['12,90 40,90', '18,70 42,83'], ['40,90 62,90', '42,83 62,90'], ['62,90 80,90 98,90', '62,90 79,83 96,75']], h: [[32, 87], [34, 77]] },
  lumbares: { bg: floor, l: [['14,90 42,90', '14,76 42,81'], ['42,90 62,90', '42,81 62,90'], ['62,90 80,90 98,90', '62,90 80,85 97,75']], h: [[34, 87], [33, 76]] },
  'fondos-hombro': { bg: floor, l: [['24,92 40,66 56,42', '24,92 42,68 62,48'], ['56,42 74,62', '62,48 82,76'], ['74,62 83,77 92,92', '82,76 76,86 92,92']], h: [[78, 70], [92, 84]] },
  flexiones: { bg: floor, l: [['18,91 48,77 76,63', '18,91 47,86 76,82'], ['76,63 78,77 79,92', '76,82 64,76 79,92']], h: [[86, 59], [87, 80]] },
  'fondos-triceps': { bg: floor + '<path d="M22 62H48M25 62V94M45 62V94M24 62V38"/>', l: [['48,62 48,49 52,36', '48,62 36,53 52,52'], ['52,36 56,62', '52,52 58,78'],
    ['56,62 76,66 94,92', '58,78 78,72 94,92']], h: [[54, 27], [54, 43]] },
  'bloqueo-piernas': { once: true, bg: floor + '<path d="M28 8V94"/>', l: [['34,30 35,54', '34,44 35,68'], ['35,54 50,72 58,92', '35,68 58,68 58,92'], ['34,32 42,44 46,54', '34,46 42,58 46,66']], h: [[37, 20], [37, 34]] },
  // Visto desde la cabeza: codo a 90º sobre la toalla; la goma viene de detrás y la mano gira hacia los pies
  'compensatorios-hombro': {
    bg: '<rect class="bed" x="2" y="82" width="116" height="16" rx="4"/><rect class="towel" x="8" y="76" width="40" height="7" rx="3.5"/><rect class="towel" x="11" y="69" width="34" height="7" rx="3.5"/>'
      + '<path class="skin" d="M70 82C70 66 80 56 96 58C108 59 118 68 118 82Z"/>',
    band: ['2,12 27,30', '2,12 46,47'],
    l: [['26,63 80,68', '26,63 80,68'], ['26,63 27,30', '26,63 46,47']],
    fist: [[27, 25], [51, 47]],
    fg: '<circle class="skin" cx="101" cy="72" r="13"/><path class="hair" d="M89 77C90 62 112 58 115 73C117 87 96 90 89 77Z"/>',
  },
  'compensatorios-muneca': { bg: '<path d="M10 66H74M16 66V94M68 66V94"/>', l: [['14,60 72,60'], ['72,60 92,74', '72,60 91,45']], w: [[95, 76], [94, 42]] },
  'rueda-abdominal': { bg: floor, l: [['18,91 36,91'], ['36,91 40,66', '36,91 54,78'], ['40,66 62,58', '54,78 80,76'], ['62,58 66,85', '80,76 104,85']], h: [[72, 56], [90, 74]], w: [[66, 86], [104, 86]] },
};

// Ida y vuelta, con una pausa en cada extremo. Con `once` va una sola vez y se queda (posturas que se aguantan)
const move = (attr, a, b, once) => b === undefined || a === b ? '' : once
  ? `<animate attributeName="${attr}" values="${a};${b}" begin="0.8s" dur="1.2s" fill="freeze"/>`
  : `<animate attributeName="${attr}" values="${a};${b};${b};${a};${a}" keyTimes="0;0.35;0.5;0.85;1" dur="3s" repeatCount="indefinite"/>`;

export const hasAnim = id => id in ANIM;

export function anim(id, label = '') {
  const x = ANIM[id];
  if (!x) return '';
  const line = ([a, b], cls = '') => `<polyline class="${cls}" points="${a}">${move('points', a, b, x.once)}</polyline>`;
  const dot = (p, r, cls) => p ? `<circle class="${cls}" cx="${p[0][0]}" cy="${p[0][1]}" r="${r}">${move('cx', p[0][0], p[1][0], x.once)}${move('cy', p[0][1], p[1][1], x.once)}</circle>` : '';
  const body = x.l.map(a => line(a, x.fist ? 'arm' : '')).join('') + dot(x.h, 7, 'head') + dot(x.w, 5, 'weight') + dot(x.fist, 7, 'skin');
  return `<svg class="anim" viewBox="0 0 120 100" role="img" aria-label="${label}"><g class="bg">${x.bg || ''}</g>${body}${x.fg || ''}${x.band ? line(x.band, 'band') : ''}</svg>`;
}

// Para el descanso: un perezoso colgado, echando la siesta
const loop = (type, values, dur, extra = '') => `<animateTransform attributeName="transform" type="${type}" values="${values}" dur="${dur}" repeatCount="indefinite" ${extra}/>`;
const zzz = [0, 1, 2].map(i => `<text class="zzz" x="${86 + i * 8}" y="${44 - i * 9}" font-size="${9 + i * 3}" opacity="0">z<animate attributeName="opacity" values="0;1;0" begin="${i * 0.6}s" dur="2.4s" repeatCount="indefinite"/></text>`).join('');

export const sleepySloth = () => `<svg class="anim sloth" viewBox="0 0 120 100" role="img" aria-label="Un perezoso dormido, colgado de la barra"><path class="bg" d="M8 14H112"/>
  <g>${loop('rotate', '-7 60 14;7 60 14;-7 60 14', '4s')}
    <path class="fur limb" d="M44 14Q40 40 52 56M76 14Q80 40 68 56"/><path class="claw" d="M40 16q4-9 8 0M72 16q4-9 8 0"/>
    <ellipse class="fur" cx="60" cy="68" rx="19" ry="22"/><path class="fur limb" d="M50 82L46 94M70 82L74 94"/>
    <circle class="fur" cx="60" cy="46" r="17"/><ellipse class="face" cx="60" cy="48" rx="13" ry="11"/>
    <path class="mask" d="M49 44q6-4 9 2M71 44q-6-4-9 2"/><path class="eye" d="M50 45q3 3 6 0M64 45q3 3 6 0"/>
    <ellipse class="nose" cx="60" cy="50" rx="3" ry="2"/>
    <ellipse class="nose" cx="60" cy="55" rx="2.5" ry="1"><animate attributeName="ry" values="1;3.5;1" dur="2.4s" repeatCount="indefinite"/></ellipse>
  </g>${zzz}</svg>`;
