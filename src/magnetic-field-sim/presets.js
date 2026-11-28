// Escenarios de Biot–Savart basados en los ejercicios del curso. Posiciones en metros, ángulos en radianes.
// `expected.B` es la respuesta analítica (T) para comprobar la simulación.

const PI = Math.PI;
const MU = 4 * PI * 1e-7;

// Ejercicio 1: el alambre llega por el eje x, se dobla en un arco de radio a centrado en P que barre
// el ángulo θ (horario) y sigue en línea recta alejándose de P. Los tramos rectos apuntan a P (dl ∥ r), así que
// aportan 0 sin importar su largo: en el enunciado son semi-infinitos; aquí se dibujan finitos (largo a).
const A1 = 0.05, TH = (45 * PI) / 180, U1 = [Math.cos(PI - TH), Math.sin(PI - TH)];

/** Grupos del menú de escenarios, en orden. */
export const BS_GROUPS = [
  ['basico', 'Casos de libro'],
  ['curso', 'Ejercicios del curso'],
  ['examen', 'Exámenes'],
  ['libre', 'Dibujo libre'],
];

/** B_z de una espira circular en un punto de su plano a distancia rho del centro (integrales elípticas, AGM). */
function loopOffAxis(I, R, rho) {
  const q = (R + rho) ** 2, k2 = (4 * R * rho) / q;
  let a = 1, b = Math.sqrt(1 - k2), sum = k2 / 2, p = 0.5;
  for (let i = 0; i < 30; i++) { const c = (a - b) / 2, an = (a + b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; sum += p * c * c; }
  const K = PI / (2 * a), E = K * (1 - sum);
  return (MU * I) / (2 * PI * Math.sqrt(q)) * (K + ((R * R - rho * rho) / (R - rho) ** 2) * E);
}

export const BS_PRESETS = {
  recto: {
    name: 'Tramo recto finito', group: 'basico',
    note: 'Un solo tramo de 12 cm. Mueve P o los extremos y observa cómo cambian β₁ y β₂.',
    I: 8, view: 0.2, a: 0.02, probe: { x: 0.03, y: 0.05, z: 0 },
    elements: [{ type: 'seg', ax: -0.06, ay: -0.02, bx: 0.06, by: -0.02, infA: false, infB: false }],
  },

  largo: {
    name: 'Tramo muy largo ≈ alambre infinito', group: 'basico',
    note: 'Tramo de 2 m (100 veces la distancia d = 2 cm a P), I = 10 A. β₁ ≈ −90° y β₂ ≈ +90°, así que B ≈ μ₀I/(2πd): la diferencia con el alambre infinito es de solo 0,02 %.',
    I: 10, view: 0.1, a: 2, probe: { x: 0, y: 0.02, z: 0 },
    elements: [{ type: 'seg', ax: -1, ay: 0, bx: 1, by: 0, infA: false, infB: false }],
    expected: { B: [0, 0, (MU * 10) / (2 * PI * 0.02) / Math.sqrt(1 + 4 * 0.02 ** 2 / 4)], text: 'B = μ₀I/(2πd)·L/√(L² + 4d²) = 99,98 µT ≈ μ₀I/(2πd) = 100 µT, saliendo (+k̂)' },
  },

  cuadrada: {
    name: 'Espira cuadrada, P en el centro', group: 'basico',
    note: 'Lado L = 10 cm, I = 5 A, antihoraria. Cada lado aporta μ₀I/(4π·L/2)·(sin45° + sin45°); los cuatro suman 2√2 μ₀I/(πL).',
    I: 5, view: 0.1, a: 0.1, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'seg', ax: -0.05, ay: -0.05, bx: 0.05, by: -0.05, infA: false, infB: false },
      { type: 'seg', ax: 0.05, ay: -0.05, bx: 0.05, by: 0.05, infA: false, infB: false },
      { type: 'seg', ax: 0.05, ay: 0.05, bx: -0.05, by: 0.05, infA: false, infB: false },
      { type: 'seg', ax: -0.05, ay: 0.05, bx: -0.05, by: -0.05, infA: false, infB: false },
    ],
    expected: { B: [0, 0, (2 * Math.SQRT2 * MU * 5) / (PI * 0.1)], text: 'B = 2√2 μ₀I/(πL) = 56,6 µT, saliendo del plano (+k̂)' },
  },

  espira: {
    name: 'Espira circular, P en el centro', group: 'basico',
    note: 'R = 5 cm, I = 5 A, antihoraria. En el centro B = μ₀I/(2R). Mueve P fuera del centro para ver la integral numérica.',
    I: 5, view: 0.1, a: 0.05, probe: { x: 0, y: 0, z: 0 },
    elements: [{ type: 'arc', cx: 0, cy: 0, R: 0.05, p1: 0, p2: 2 * PI }],
    expected: { B: [0, 0, (MU * 5) / (2 * 0.05)], text: 'B = μ₀I/(2R) = 62,8 µT, saliendo del plano (+k̂)' },
  },

  espiraFuera: {
    name: 'Espira circular, P fuera del centro', group: 'basico',
    note: 'R = 5 cm, I = 5 A, antihoraria, P a R/2 del centro (en el plano). Fuera del centro, r y θ cambian a lo largo de la espira y la integral no tiene forma cerrada simple: solo hay resultado numérico. B es mayor que en el centro porque P está más cerca del alambre.',
    I: 5, view: 0.1, a: 0.05, probe: { x: 0.025, y: 0, z: 0 },
    elements: [{ type: 'arc', cx: 0, cy: 0, R: 0.05, p1: 0, p2: 2 * PI }],
    expected: { B: [0, 0, loopOffAxis(5, 0.05, 0.025)], text: `B = ${(loopOffAxis(5, 0.05, 0.025) * 1e6).toFixed(2).replace('.', ',')} µT, saliendo (+k̂); en el centro sería 62,83 µT` },
  },

  doblado: {
    name: 'Arco de 45° entre dos tramos radiales', group: 'curso',
    note: 'θ = 45° (π/4), a = 5 cm e I = 10 A. Los dos tramos rectos (semi-infinitos en el enunciado; aquí se dibujan de largo a) están sobre rectas que pasan por P, así que aportan 0 sin importar su largo: solo aporta el arco.',
    I: 10, view: 0.1, focus: 1, a: 0.05, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'seg', ax: -2 * A1, ay: 0, bx: -A1, by: 0, infA: false, infB: false },
      { type: 'arc', cx: 0, cy: 0, R: A1, p1: PI, p2: PI - TH },
      { type: 'seg', ax: A1 * U1[0], ay: A1 * U1[1], bx: 2 * A1 * U1[0], by: 2 * A1 * U1[1], infA: false, infB: false },
    ],
    expected: { B: [0, 0, -(MU * 10 * TH) / (4 * PI * A1)], text: 'B = −μ₀I/(16a) k̂ = 15,7 µT, entrando al plano' },
  },

  cuarto: {
    name: 'Cuarto de circunferencia entre dos tramos radiales', group: 'curso', focus: 1, a: 0.03,
    note: 'I = 10 A y R = 3 cm. Los tramos rectos apuntan hacia O (dl ∥ r), así que solo aporta el arco.',
    I: 10, view: 0.1, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'seg', ax: 0, ay: 0.06, bx: 0, by: 0.03, infA: false, infB: false },
      { type: 'arc', cx: 0, cy: 0, R: 0.03, p1: PI / 2, p2: 0 },
      { type: 'seg', ax: 0.03, ay: 0, bx: 0.06, by: 0, infA: false, infB: false },
    ],
    expected: { B: [0, 0, -(MU * 10) / (8 * 0.03)], text: 'B = μ₀I/(8R) = 52,4 µT, entrando al plano (−k̂)' },
  },

  ele: {
    name: 'Dos tramos en L, P en la esquina opuesta', group: 'curso',
    note: 'Dos tramos de longitud a = 10 cm con I = 5 A, con el origen en la unión. P está en la esquina opuesta del cuadrado de lado a: P = (a; a).',
    I: 5, view: 0.2, a: 0.1, probe: { x: 0.1, y: 0.1, z: 0 },
    elements: [
      { type: 'seg', ax: 0, ay: 0.1, bx: 0, by: 0, infA: false, infB: false },
      { type: 'seg', ax: 0, ay: 0, bx: 0.1, by: 0, infA: false, infB: false },
    ],
    expected: { B: [0, 0, (Math.SQRT2 * MU * 5) / (4 * PI * 0.1)], text: 'B = √2 μ₀I/(4πa) = 7,07 µT, saliendo del plano (+k̂)' },
  },

  espira60: {
    name: 'Sector de 60°: dos arcos (a y b) y dos radios', group: 'curso',
    note: 'I = 5 A, a = 20 cm, b = 40 cm. Los tramos radiales no aportan; los arcos aportan con signos opuestos.',
    I: 5, view: 0.5, a: 0.2, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'arc', cx: 0, cy: 0, R: 0.4, p1: PI, p2: (2 * PI) / 3 },
      { type: 'seg', ax: 0.4 * Math.cos((2 * PI) / 3), ay: 0.4 * Math.sin((2 * PI) / 3), bx: 0.2 * Math.cos((2 * PI) / 3), by: 0.2 * Math.sin((2 * PI) / 3), infA: false, infB: false },
      { type: 'arc', cx: 0, cy: 0, R: 0.2, p1: (2 * PI) / 3, p2: PI },
      { type: 'seg', ax: -0.2, ay: 0, bx: -0.4, by: 0, infA: false, infB: false },
    ],
    expected: { B: [0, 0, ((MU * 5) / 12) * (1 / 0.2 - 1 / 0.4)], text: 'B = (μ₀I/12)(1/a − 1/b) = 1,31 µT, saliendo del plano (+k̂)' },
  },

  dosArcos: {
    name: 'Dos arcos concéntricos (R y R/2), sentido horario', group: 'curso',
    note: 'R = 10 cm, I = 5 A, sentido horario. Los tramos rectos son radiales (apuntan a O): aportan 0. Arco de radio R: μ₀I/(6R); arco de radio R/2: 2μ₀I/(3R); total 5μ₀I/(6R), entrando.',
    I: 5, view: 0.2, a: 0.1, focus: 0, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'arc', cx: 0, cy: 0, R: 0.1, p1: -PI / 6, p2: -5 * PI / 6 },
      { type: 'seg', ax: 0.1 * Math.cos(7 * PI / 6), ay: 0.1 * Math.sin(7 * PI / 6), bx: 0.05 * Math.cos(7 * PI / 6), by: 0.05 * Math.sin(7 * PI / 6), infA: false, infB: false },
      { type: 'arc', cx: 0, cy: 0, R: 0.05, p1: 7 * PI / 6, p2: -PI / 6 },
      { type: 'seg', ax: 0.05 * Math.cos(-PI / 6), ay: 0.05 * Math.sin(-PI / 6), bx: 0.1 * Math.cos(-PI / 6), by: 0.1 * Math.sin(-PI / 6), infA: false, infB: false },
    ],
    expected: { B: [0, 0, -(5 * MU * 5) / (6 * 0.1)], text: 'B = 5μ₀I/(6R) = 52,4 µT, entrando al plano (−k̂)' },
  },

  horquilla: {
    name: 'Horquilla: semicírculo con dos tramos paralelos', group: 'curso',
    note: 'R = 6 cm, tramos de largo L = 4R/3 = 8 cm, I = 5 A; P en el centro del semicírculo. El arco aporta μ₀I/(4R); cada tramo, μ₀I/(4πR)·sin β con sin β = L/√(L² + R²) = 4/5.',
    I: 5, view: 0.1, a: 0.06, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'arc', cx: 0, cy: 0, R: 0.06, p1: PI / 2, p2: 1.5 * PI },
      { type: 'seg', ax: 0, ay: -0.06, bx: 0.08, by: -0.06, infA: false, infB: false },
      { type: 'seg', ax: 0.08, ay: 0.06, bx: 0, by: 0.06, infA: false, infB: false },
    ],
    expected: { B: [0, 0, (MU * 5) / (4 * 0.06) + (2 * MU * 5) / (5 * PI * 0.06)], text: 'B = μ₀I/(4R) + 2μ₀I/(5πR) = 39,5 µT, saliendo del plano (+k̂)' },
  },

  rectoEspira: {
    name: 'Espira circular junto a un tramo recto (L = 6R)', group: 'curso',
    note: 'R = 10 cm, L = 6R = 60 cm, P en el centro de la espira (a R del alambre). I = 5 mA. Se dibuja primero la espira para que a = R.',
    I: 0.005, view: 0.5, a: 0.1, focus: 0, probe: { x: 0, y: 0, z: 0 },
    elements: [
      { type: 'arc', cx: 0, cy: 0, R: 0.1, p1: -PI / 2, p2: 1.5 * PI },
      { type: 'seg', ax: -0.3, ay: -0.1, bx: 0.3, by: -0.1, infA: false, infB: false },
    ],
    expected: { B: [0, 0, (MU * 0.005) / (2 * 0.1) * (1 + 3 / (PI * Math.sqrt(10)))], text: 'B = μ₀I/(2R)·(1 + 3/(π√10)) = 4,09 × 10⁻⁸ T = 40,9 nT, saliendo (+k̂)' },
  },

  examen: {
    name: 'Examen II 2025 (I sem.), problema 2: alambre doblado a 90°', group: 'examen',
    note: 'a = 10 cm, I = 5 A. Origen en la unión; el vertical va de 0 a a (corriente hacia +y) y el horizontal de a a 0 (corriente hacia −x). P = (a; a/2).',
    I: 5, view: 0.2, a: 0.1, focus: 0, probe: { x: 0.1, y: 0.05, z: 0 },
    elements: [
      { type: 'seg', ax: 0, ay: 0, bx: 0, by: 0.1, infA: false, infB: false },
      { type: 'seg', ax: 0.1, ay: 0, bx: 0, by: 0, infA: false, infB: false },
    ],
    expected: { B: [0, 0, -(1.5 * MU * 5) / (PI * 0.1 * Math.sqrt(5))], text: 'B = −(3/2) μ₀I/(π a √5) k̂ = 13,4 µT, entrando' },
  },

  libre: {
    name: 'Lienzo vacío', group: 'libre',
    note: 'Dibuja tramos rectos y arcos con las herramientas de arriba y coloca P.',
    I: 5, view: 0.2, a: 0.05, probe: { x: 0, y: 0, z: 0 },
    elements: [],
  },
};

let uid = 0;
export const withIds = els => els.map(e => ({ ...e, id: ++uid }));
export const newId = () => ++uid;