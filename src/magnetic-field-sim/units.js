// Unidad de longitud que se muestra en Biot–Savart. Internamente todo está en metros; esto solo
// cambia cómo se escriben las posiciones, qué acercamientos (zoom) se ofrecen y la escala inicial (def)
// que toma el lienzo al elegir la unidad.

export const LEN_UNITS = {
  mm: { f: 1000, label: 'mm', d: 1, views: [0.01, 0.02, 0.05], def: 0.02 },
  cm: { f: 100, label: 'cm', d: 1, views: [0.1, 0.2, 0.5], def: 0.2 },
  m: { f: 1, label: 'm', d: 1, views: [10, 20, 50], def: 20 },
};
export const LEN_ORDER = ['mm', 'cm', 'm'];
// En las tres unidades el zoom es ±10, ±20 o ±50 de esa unidad, así los ejes siempre muestran números enteros.

/** Unidad cuyo zoom incluye esta vista (los presets están en cm). */
export const unitForView = v => LEN_ORDER.find(u => LEN_UNITS[u].views.some(w => Math.abs(w - v) < 1e-9)) || 'cm';

/** Número con coma decimal, sin ceros de más (para ejes y botones). */
export const shortNum = v => String(Number(v.toPrecision(6))).replace('.', ',').replace('-', '−');

/** Separación de las líneas principales de la cuadrícula para una vista de ±half metros (1, 2 o 5 × 10ⁿ… a la mitad). */
export function majorStep(half) {
  const base = 10 ** Math.floor(Math.log10(half) + 1e-9);
  return half / base >= 3 ? base : base / 2;
}
/** Paso del ajuste a la cuadrícula (al dibujar o mover). */
export const snapStep = half => majorStep(half) / 10;
/** Separación de los números en los ejes. */
export function labelStep(half) {
  const r = half / 5, base = 10 ** Math.floor(Math.log10(r) + 1e-9), m = r / base;
  return base * (m <= 1 + 1e-9 ? 1 : m <= 2 + 1e-9 ? 2 : m <= 5 + 1e-9 ? 5 : 10);
}