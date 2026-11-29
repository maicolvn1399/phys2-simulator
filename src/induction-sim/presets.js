// Escenarios del simulador, agrupados como en las otras simulaciones.
// Unidades de la interfaz: N (vueltas), r, L, a, b en cm, B en T, β en T/s, f en Hz, v en cm/s, ω en rad/s, Rc en Ω.
export const BASE = {
  shape: 'lineal', N: 50, r: 10, B0: 0.8, beta: -0.2, Bm: 0.5, f: 0.5,
  Bu: 0.5, dirB: 1, bshape: 'unif', C: 2, L: 30, v: 15, a: 10, b: 10, w: 6, Rc: 5,
  i0: 5, ww: Math.PI / 3, aw: 20, Hw: 10, lw: 5, lay: 'h',
};

export const I_GROUPS = [
  ['basico', 'Casos básicos'],
  ['curso', 'Ejercicios del curso'],
  ['examen', 'Exámenes'],
];

export const I_PRESETS = {
  decrece: {
    name: 'Espira con B que decrece linealmente', group: 'basico', mode: 'field',
    note: 'Ejemplo del simulador. Φ disminuye, así que la corriente inducida crea un campo que refuerza al original (antihoraria si B sale).',
    p: { shape: 'lineal', N: 50, r: 10, B0: 0.8, beta: -0.2, Rc: 5 },
  },
  seno: {
    name: 'Espira con B senoidal', group: 'basico', mode: 'field',
    note: 'Ejemplo del simulador. Con B(t) = B_m sen(2πft), ε(t) va desfasada 90° respecto de Φ(t) (es proporcional a −cos).',
    p: { shape: 'seno', N: 50, r: 10, Bm: 0.5, f: 0.5, Rc: 5 },
  },
  barra: {
    name: 'Barra deslizante sobre rieles', group: 'basico', mode: 'bar',
    note: 'Ejemplo del simulador. Fem de movimiento |ε| = B L v (con signo: ε = −B_z L v, con n̂ = +ẑ): la barra al moverse aumenta el área y por tanto el flujo.',
    p: { bshape: 'unif', Bu: 0.6, dirB: 1, L: 30, v: 15, Rc: 3 },
  },
  generador: {
    name: 'Espira giratoria (generador de CA)', group: 'basico', mode: 'rot',
    note: 'Ejemplo del simulador. Φ = N B A cos ωt y ε = N B A ω sen ωt: una fem alterna que se anula cuando el flujo es máximo.',
    p: { N: 100, Bu: 0.4, a: 10, b: 10, w: 6, Rc: 20 },
  },
  barraCx: {
    name: 'Barra en rieles con B = C x', group: 'curso', mode: 'bar',
    note: 'El enunciado deja C, D, v y R en general; aquí C = 2 T/m, D = L = 30 cm, v = 15 cm/s y R = 3 Ω. El campo B = C x ĵ es perpendicular al plano de los rieles (en el dibujo sale de la página, ⊙) y la barra parte del extremo cerrado (x = v t). Respuesta: i(t) = C D v² t / R, en sentido horario visto desde donde apunta B.',
    p: { bshape: 'lin', C: 2, dirB: 1, L: 30, v: 15, Rc: 3 },
  },
  cableVertical: {
    name: 'Espira al lado de un cable con I = I₀ sen ωt', group: 'curso', mode: 'wire',
    note: 'El enunciado deja I₀, ω, a, b y c en general; aquí I₀ = 10 A, ω = 4 rad/s, a = 5 cm, b = 10 cm, c = 20 cm y R = 1 Ω. Respuestas: B = μ₀I/2πr; Φ = (μ₀Ic/2π) ln((a+b)/a); ε = (μ₀c/2π) ln((a+b)/a) I₀ω cos ωt. El signo de Φ depende de n̂: con n̂ hacia afuera (+z), como usa el simulador, B entra en la espira y Φ sale negativa (su magnitud es la de la respuesta). Con esa misma convención ε coincide con la respuesta, incluido el signo.',
    p: { lay: 'v', i0: 10, ww: 4, aw: 20, Hw: 10, lw: 5, Rc: 1 },
  },
  examen3_2026i: {
    name: 'Espira junto a un cable con i = i₀ sen ωt', group: 'examen', mode: 'wire', t0: 2,
    note: 'Examen III ordinario, I semestre 2026. Datos de la parte D (i₀ = 5,00 A, ω = π/3 rad/s, R = 2,00 Ω, a = 0,200 m, H = 0,100 m, l = 0,0500 m) en t = 2,00 s. Respuesta de la solución: Φ = (μ₀ a i₀/2π) ln((l+H)/l) sen ωt; ε = −(μ₀ a i₀ ω/2π) ln((l+H)/l) cos ωt; i_ind = ε/R = 5,75 × 10⁻⁸ A = 57,5 nA, antihoraria.',
    p: { lay: 'h', i0: 5, ww: Math.PI / 3, aw: 20, Hw: 10, lw: 5, Rc: 2 },
  },
};

export const MODE_DEFAULT = { field: 'decrece', bar: 'barra', rot: 'generador', wire: 'examen3_2026i' };
export const fullP = key => ({ ...BASE, ...I_PRESETS[key].p });