// Circuitos de ejemplo en la cuadrícula (coordenadas enteras, y hacia abajo).
// W = cable, R = resistencia (Ω), E = fuente ε (V); en la fuente, a es el terminal − y b el +.
const W = (a, b) => ({ type: 'W', a, b });
const R = (a, b, value) => ({ type: 'R', a, b, value });
const E = (a, b, value) => ({ type: 'E', a, b, value });

/** Grupos del menú de escenarios, en orden (los grupos vacíos no se muestran). */
export const C_GROUPS = [
  ['basico', 'Casos básicos'],
  ['especial', 'Casos especiales'],
  ['curso', 'Ejercicios del curso'],
  ['examen', 'Exámenes'],
  ['libre', 'Dibujo libre'],
];

export const C_PRESETS = {
  serie: {
    name: 'Dos resistencias en serie', group: 'basico',
    note: 'ε = 12 V, R₁ = 4 Ω y R₂ = 8 Ω en serie: R_eq = R₁ + R₂.',
    comps: [E([2, 6], [2, 2], 12), W([2, 2], [4, 2]), R([4, 2], [7, 2], 4), W([7, 2], [9, 2]), R([9, 2], [9, 6], 8), W([9, 6], [2, 6])],
  },
  mixto: {
    name: 'Serie con un paralelo', group: 'basico',
    note: 'ε = 12 V; R₁ = 2 Ω en serie con R₂ = 6 Ω ∥ R₃ = 3 Ω.',
    comps: [E([2, 6], [2, 2], 12), W([2, 2], [3, 2]), R([3, 2], [6, 2], 2), W([6, 2], [10, 2]), R([7, 2], [7, 6], 6), R([10, 2], [10, 6], 3), W([10, 6], [2, 6])],
  },
  escalera: {
    name: 'Escalera de dos mallas', group: 'basico',
    note: 'ε = 10 V; R₁ = 2 Ω, luego R₂ = 6 Ω en paralelo con la rama R₃ = 1 Ω + R₄ = 2 Ω.',
    comps: [E([2, 6], [2, 2], 10), W([2, 2], [3, 2]), R([3, 2], [5, 2], 2), W([5, 2], [6, 2]), R([6, 2], [6, 6], 6), W([6, 2], [7, 2]), R([7, 2], [10, 2], 1), W([10, 2], [11, 2]), R([11, 2], [11, 6], 2), W([11, 6], [2, 6])],
  },
  puente: {
    name: 'Puente: no se reduce en serie ni en paralelo', group: 'especial',
    note: 'ε = 10 V; R₁ = 10, R₂ = 20, R₃ = 20, R₄ = 10 y el puente R₅ = 5 Ω. Se resuelve con Kirchhoff.',
    comps: [
      E([1, 7], [1, 3], 10), W([1, 3], [3, 3]), W([3, 1], [3, 5]), W([9, 1], [9, 7]), W([1, 7], [9, 7]),
      R([3, 1], [6, 1], 10), R([6, 1], [9, 1], 20), R([3, 5], [6, 5], 20), R([6, 5], [9, 5], 10), R([6, 1], [6, 5], 5),
    ],
  },
  cruzado: {
    name: 'Diagonales cruzadas sin conexión', group: 'especial',
    note: 'ε = 12 V; los dos cables inclinados se cruzan sin tocarse (no hay punto de conexión en el cruce). Kirchhoff usa lazos independientes.',
    comps: [
      E([2, 6], [2, 2], 12), W([2, 2], [5, 2]), W([2, 6], [5, 6]), R([5, 2], [5, 6], 6),
      W([5, 2], [8, 6]), W([5, 6], [8, 2]), R([8, 6], [11, 6], 4), R([11, 6], [11, 2], 3), R([11, 2], [8, 2], 12),
    ],
  },
  cuadrado: {
    name: 'Rombo de resistencias inclinadas', group: 'curso',
    note: 'ε = 12 V, 5 Ω en serie, el rombo (20 Ω + 10 Ω) ∥ (10 Ω + 20 Ω) y 12 Ω.',
    comps: [
      E([1, 7], [1, 3], 12), W([1, 3], [2, 3]), R([2, 3], [4, 3], 5), W([4, 3], [5, 3]),
      R([5, 3], [7, 1], 20), R([7, 1], [9, 3], 10), R([5, 3], [7, 5], 10), R([7, 5], [9, 3], 20),
      W([9, 3], [12, 3]), R([12, 3], [12, 7], 12), W([12, 7], [1, 7]),
    ],
  },
  practica7_1: {
    name: 'Dos fuentes, dos mallas', group: 'curso',
    note: 'Todas las resistencias valen R = 2,00 Ω; ε₁ = 12 V y ε₂ = 8 V. Corrientes de malla en sentido horario. Respuesta del folleto: i₁ = 1,60 A e i₂ = 2,80 A.',
    expected: { mesh: [1.6, 2.8] },
    comps: [
      R([2, 1], [6, 1], 2), W([6, 1], [7, 1]), W([7, 1], [12, 1]),
      R([2, 1], [2, 3], 2), E([2, 5], [2, 3], 12), W([2, 5], [2, 6]),
      E([7, 3], [7, 1], 8), R([7, 3], [7, 6], 2),
      R([12, 1], [12, 6], 2),
      W([2, 6], [7, 6]), W([7, 6], [12, 6]),
    ],
  },
  practica7_2: {
    name: 'Tres ramas con fuente, una resistencia por rama', group: 'curso',
    note: 'R₁ = 5 Ω, R₂ = 10 Ω, R₃ = 12 Ω; ε₁ = 12 V, ε₂ = 6 V, ε₃ = 9 V. Corrientes de rama hacia arriba. Respuesta del folleto: I₁ = 51/115 A ≈ 443 mA, I₂ = −87/230 A ≈ −378 mA, I₃ = −3/46 A ≈ −65,2 mA.',
    expected: { branch: [51 / 115, -87 / 230, -3 / 46] },
    comps: [
      R([2, 1], [2, 3], 5), W([2, 3], [2, 4]), E([2, 6], [2, 4], 12), W([2, 6], [2, 7]),
      R([7, 1], [7, 3], 10), W([7, 3], [7, 4]), E([7, 6], [7, 4], 6), W([7, 6], [7, 7]),
      R([12, 1], [12, 3], 12), W([12, 3], [12, 4]), E([12, 6], [12, 4], 9), W([12, 6], [12, 7]),
      W([2, 1], [7, 1]), W([7, 1], [12, 1]), W([2, 7], [7, 7]), W([7, 7], [12, 7]),
    ],
  },
  diagonal: {
    name: 'Resistencia en diagonal', group: 'curso',
    note: 'ε = 220 V; R₁ = 14 Ω en serie con R₂ = 40 Ω ∥ R₃ = 60 Ω ∥ R₄ = 12 Ω (la diagonal une los mismos dos nodos). Respuesta del folleto: R_eq = 22 Ω; I_R₁ = 10,0 A, I_R₂ = 2,00 A, I_R₃ = 4/3 A ≈ 1,33 A, I_R₄ = 20/3 A ≈ 6,67 A.',
    expected: { Req: 22, I: [10, 2, 4 / 3, 20 / 3] },
    comps: [
      E([2, 6], [2, 2], 220), W([2, 2], [3, 2]), R([3, 2], [5, 2], 14), W([5, 2], [10, 2]),
      R([6, 2], [6, 6], 40), R([6, 6], [10, 2], 60), R([10, 2], [10, 6], 12), W([10, 6], [2, 6]),
    ],
  },
  practica7_4: {
    name: 'Tres mallas, tres fuentes', group: 'curso',
    note: 'ε₁ = 6,5 V, ε₂ = 4,8 V, ε₃ = 2,8 V. El folleto usa corrientes de malla en sentido antihorario; el simulador las toma horarias, así que salen con el signo contrario. Respuesta del folleto: i₁ = 1,090 A, i₂ = 0,872 A, i₃ = 0,725 A, i₄ = 0,365 A, i₅ = 0,147 A, i₆ = 0,218 A.',
    expected: { meshAbs: [1.09, 0.872, 0.725] },
    comps: [
      R([2, 1], [7, 1], 3.2), R([7, 1], [12, 1], 6.1),
      W([2, 1], [2, 2]), E([2, 2], [2, 4], 6.5),
      R([7, 1], [7, 4], 4.1),
      E([12, 3], [12, 1], 4.8), W([12, 3], [12, 4]),
      R([2, 4], [7, 4], 5.8), R([7, 4], [12, 4], 2.6),
      W([2, 4], [2, 7]), W([12, 4], [12, 7]),
      R([2, 7], [6, 7], 7.3), W([6, 7], [8, 7]), E([8, 7], [10, 7], 2.8), W([10, 7], [12, 7]),
    ],
  },
  practica7_5: {
    name: 'Red de once resistencias', group: 'curso',
    note: 'V = 80,0 V; R₁ = R₂ = 1 Ω, R₃ = 2, R₄ = 3, R₅ = 4, R₆ = 5, R₇ = 6, R₈ = 7, R₉ = 8, R₁₀ = 9 y R₁₁ = 10 Ω. El dibujo está reacomodado para que no se crucen cables, pero las conexiones son las mismas del enunciado. Respuesta del folleto: R_eq = 2,441 Ω e I = 32,8 A.',
    expected: { Req: 2.441, I: 32.8 },
    comps: [
      // los resistores van en orden para que el simulador los nombre R₁ … R₁₁ como el enunciado
      R([1, 2], [1, 6], 1), R([1, 2], [5, 6], 1), R([1, 2], [3, 2], 2), R([3, 2], [5, 2], 3),
      R([7, 1], [10, 1], 4), R([10, 1], [10, 3], 5), R([12, 1], [12, 3], 6),
      R([7, 2], [7, 4], 7), R([7, 4], [7, 6], 8), R([7, 4], [9, 4], 9), R([9, 4], [9, 6], 10),
      // fuente
      W([5, 6], [5, 5]), E([5, 5], [5, 3], 80), W([5, 3], [5, 2]),
      // cables: abajo a la izquierda, R₆ ∥ R₇ y su retorno al polo inferior, y R₉ ∥ (R₁₀ + R₁₁)
      W([1, 6], [5, 6]), W([5, 2], [7, 2]), W([7, 2], [7, 1]), W([10, 1], [12, 1]), W([10, 3], [12, 3]),
      W([12, 3], [13, 3]), W([13, 3], [13, 7]), W([13, 7], [5, 7]), W([5, 7], [5, 6]),
      W([9, 6], [7, 6]), W([7, 6], [5, 6]),
    ],
  },
  practica7_6: {
    name: 'Tres ramas con fuente, cinco resistencias', group: 'curso',
    note: 'ε₁ = 4,00 V, ε₂ = 3,80 V, ε₃ = 5,00 V; resistencias de 1,20 Ω y 2,30 Ω. El simulador toma cada corriente de rama saliendo por el + de su fuente (hacia arriba); el folleto toma I₂ e I₃ hacia abajo, así que esas dos salen con el signo contrario. Respuesta del folleto: I₁ = −13/120 A ≈ −108 mA, I₂ = 1/5 A = 200 mA, I₃ = −37/120 A ≈ −308 mA. Con P = I²R del resistor de 2,30 Ω (0,092 W), 60,0 J tardan t = 60,0 / 0,092 = 652,17 s.',
    expected: { branchAbs: [13 / 120, 1 / 5, 37 / 120] },
    comps: [
      R([2, 1], [5, 1], 1.2), R([7, 1], [10, 1], 1.2), R([7, 1], [7, 3], 2.3), R([12, 4], [12, 7], 1.2), R([5, 7], [2, 7], 1.2),
      E([2, 5], [2, 3], 4), E([7, 6], [7, 4], 3.8), E([12, 4], [12, 2], 5),
      W([2, 7], [2, 5]), W([2, 3], [2, 1]), W([5, 1], [7, 1]), W([10, 1], [12, 1]), W([12, 1], [12, 2]),
      W([7, 3], [7, 4]), W([7, 6], [7, 7]), W([5, 7], [7, 7]), W([7, 7], [12, 7]),
    ],
  },
  examen2_2025ii: {
    name: 'Tres fuentes y una resistencia en diagonal', group: 'examen',
    note: 'Examen II, II semestre 2025. ε₁ = 16 V, ε₂ = 12 V, ε₃ = 15 V; R₁ = R₂ = 4 Ω, R₃ = 3 Ω, R₄ = 7 Ω, R₅ = 10 Ω. Respuesta de la solución: i₁ = 1,97 A, i₂ = −4,07 A, i₃ = 2,11 A (todas hacia arriba). El simulador toma I₂ saliendo por el + de ε₂, que está abajo, así que sale +4,07 A. Para R₅, la tabla de la solución dice 0,010 A, pero con sus propias corrientes i₄ = i₁ + i₂ + i₃ = 0,020 A (V₅ = 0,20 V, P₅ = 0,004 W).',
    expected: { branch: [1.9745, 4.0679, 2.1138, 0.0204] },
    comps: [
      R([2, 1], [7, 1], 4), R([2, 7], [7, 7], 4), R([7, 4], [7, 6], 3), R([7, 1], [12, 1], 7), R([7, 1], [12, 7], 10),
      E([2, 5], [2, 3], 16), E([7, 2], [7, 4], 12), E([12, 5], [12, 3], 15),
      W([2, 1], [2, 3]), W([2, 5], [2, 7]), W([7, 1], [7, 2]), W([7, 6], [7, 7]), W([7, 7], [12, 7]), W([12, 1], [12, 3]), W([12, 5], [12, 7]),
    ],
  },
  examen2_2025i: {
    name: 'Cuadrado de resistencias y tres fuentes', group: 'examen',
    note: 'Examen II, I semestre 2025. El cuadrado tiene dos ramas de 20 Ω + 10 Ω en paralelo (15 Ω). Respuesta de la solución: corrientes de malla I₁ = 0,68 A (arriba) e I₂ = 0,25 A (la de la resistencia de 12 Ω); cada resistencia de 20 Ω lleva I₁/2 y disipa 2,312 W (4,624 W las dos); V₅ = 3,4 V. Sin redondear: I₁ = 0,678 A, I₂ = 0,249 A, P₂₀ = 2,298 W (4,596 W las dos) y V₅ = 3,39 V.',
    expected: { mesh: [1200 / 1770, 440 / 1770] },
    comps: [
      R([1, 2], [4, 2], 5),
      R([5, 2], [7, 0], 20), R([7, 0], [9, 2], 10), R([5, 2], [7, 4], 10), R([7, 4], [9, 2], 20),
      R([1, 5], [5, 5], 15), R([1, 5], [1, 7], 12), R([1, 7], [4, 7], 15), R([10, 7], [13, 7], 15),
      E([1, 5], [1, 3], 12), E([11, 5], [9, 5], 8), E([8, 7], [6, 7], 12),
      W([1, 3], [1, 2]), W([4, 2], [5, 2]), W([9, 2], [13, 2]), W([13, 2], [13, 5]), W([13, 5], [13, 7]),
      W([5, 5], [9, 5]), W([11, 5], [13, 5]), W([4, 7], [6, 7]), W([8, 7], [10, 7]),
    ],
  },
  examen2_2025i_ext: {
    name: 'Escalera de resistencias en kΩ', group: 'examen',
    note: 'Examen II extraordinario, I semestre 2025. ε = 12 V; R₁ = R₂ = R₄ = 6 kΩ, R₃ = 8 kΩ, R₅ = 12 kΩ, R₆ = 4 kΩ, y la R = 3 kΩ del enunciado es aquí R₇. Respuesta de la solución: R_eq = 9 kΩ, I = 1,333 mA, V₆ = 1,333 V y P₆ = 4,442 × 10⁻⁴ W.',
    expected: { Req: 9000, I: 12 / 9000, V6: 4 / 3 },
    comps: [
      R([5, 1], [5, 4], 6000), R([9, 1], [9, 4], 6000), R([9, 4], [12, 4], 8000), R([5, 4], [5, 7], 6000), R([9, 4], [9, 7], 12000), R([12, 4], [12, 7], 4000),
      R([1, 1], [4, 1], 3000),
      E([1, 5], [1, 3], 12),
      W([1, 1], [1, 3]), W([1, 5], [1, 7]), W([4, 1], [5, 1]), W([5, 1], [9, 1]), W([5, 4], [9, 4]),
      W([1, 7], [5, 7]), W([5, 7], [9, 7]), W([9, 7], [12, 7]),
    ],
  },
  examen2_2024ii: {
    name: 'Dos fuentes con una resistencia en paralelo arriba', group: 'examen',
    note: 'Examen II, II semestre 2024. El examen da las corrientes (i₁ = 2,0 A por R, i₂ = 3,0 A por la de 4 Ω, i₃ = 4,0 A por la de 10 Ω) y pide ε₁, ε₂ y R. Aquí el circuito ya tiene los valores de la solución: ε₁ = 4 V, ε₂ = 48 V y R = 26 Ω (R₁ en el simulador); con ellos se recuperan esas tres corrientes, 1 A por la de 8 Ω y 308 W consumidos por las resistencias.',
    expected: { I: { R_1: 2, R_2: 3, R_3: 4, R_4: 1 }, Pres: 308 },
    comps: [
      R([5, 1], [9, 1], 26), R([2, 4], [7, 4], 4), R([7, 4], [12, 4], 10), R([7, 4], [7, 7], 8),
      E([2, 6], [2, 4], 4), E([12, 4], [12, 6], 48),
      W([2, 1], [5, 1]), W([9, 1], [12, 1]), W([2, 1], [2, 4]), W([12, 1], [12, 4]),
      W([2, 6], [2, 7]), W([12, 6], [12, 7]), W([2, 7], [7, 7]), W([7, 7], [12, 7]),
    ],
  },
  examen2_2024i: {
    name: 'Dos fuentes y una resistencia compartida', group: 'examen',
    note: 'Examen II, I semestre 2024. ε₁ = 50 V, ε₂ = 25 V; R₁ = 20 Ω, R₂ = 15 Ω, R₃ = 10 Ω, R₄ = 5 Ω. Respuesta de la solución: I₁ = 1,30 A (por R₁ y R₄), I₂ = 0,48 A (por R₂) y 1,78 A por R₃; las dos fuentes entregan potencia. Sin redondear: I₁ = 40/31 A ≈ 1,29 A, I₂ = 15/31 A ≈ 0,48 A, I_R₃ = 55/31 A ≈ 1,77 A.',
    expected: { I: { R_1: 40 / 31, R_2: 15 / 31, R_3: 55 / 31, R_4: 40 / 31 } },
    comps: [
      R([2, 1], [7, 1], 20), R([7, 1], [12, 1], 15), R([7, 1], [7, 7], 10), R([2, 7], [7, 7], 5),
      E([2, 5], [2, 3], 50), E([12, 5], [12, 3], 25),
      W([2, 1], [2, 3]), W([2, 5], [2, 7]), W([12, 1], [12, 3]), W([12, 5], [12, 7]), W([7, 7], [12, 7]),
    ],
  },
  examen2_2023ii: {
    name: 'Tres fuentes y una resistencia en paralelo con una fuente', group: 'examen',
    note: 'Examen II, II semestre 2023. V₁ = 24 V, V₂ = 12 V, V₃ = 8 V (ε₁, ε₂, ε₃ aquí); R₁ = 25 Ω, R₂ = 10 Ω, R₃ = 20 Ω, R₄ = 8 Ω, R₅ = 5 Ω. R₄ está en paralelo con V₃, así que lleva 8 V y 1 A. Respuesta de la solución (corriente / voltaje / potencia): R₁ 1,02 A / 25,5 V / 26,01 W; R₂ 1,35 A / 13,5 V / 18,23 W; R₃ 0,33 A / 6,6 V / 2,18 W; R₄ 1,00 A / 8,0 V / 8,00 W; R₅ 1,02 A / 5,1 V / 5,20 W. Sin redondear: I₁ = 56/55 A ≈ 1,018 A, por lo que P₁ = 25,9 W, P₂ = 18,1 W, P₃ = 2,14 W y P₅ = 5,18 W.',
    expected: { I: { R_1: 56 / 55, R_2: 1.34545, R_3: 0.32727, R_4: 1, R_5: 56 / 55 } },
    comps: [
      R([2, 1], [7, 1], 25), R([12, 1], [12, 5], 10), R([7, 1], [7, 5], 20), R([7, 5], [12, 5], 8), R([2, 7], [7, 7], 5),
      E([2, 5], [2, 3], 24), E([8, 1], [10, 1], 12), E([10, 7], [8, 7], 8),
      W([2, 1], [2, 3]), W([2, 5], [2, 7]), W([7, 1], [8, 1]), W([10, 1], [12, 1]), W([12, 5], [12, 7]),
      W([7, 5], [7, 7]), W([7, 7], [8, 7]), W([10, 7], [12, 7]),
    ],
  },
  libre: { name: 'Lienzo vacío', group: 'libre', note: 'Dibuja cables, resistencias y fuentes ε con las herramientas.', comps: [] },
};

let uid = 0;
export const newCid = () => ++uid;
/** Asigna id y nombres R₁, R₂… en el orden en que aparecen. */
export function withNames(comps) {
  return renameAll(comps.map(c => ({ ...c, id: ++uid })));
}
/** Nombres R₁, R₂… y, si hay más de una fuente, ε₁, ε₂… (con una sola fuente queda ε). */
export function renameAll(comps) {
  let k = 0, j = 0;
  const nE = comps.filter(c => c.type === 'E').length;
  return comps.map(c => (c.type === 'R' ? { ...c, name: `R_${++k}` } : c.type === 'E' ? { ...c, name: nE > 1 ? `ε_${++j}` : 'ε' } : c));
}