// Nombres de componentes con subíndices Unicode (R_{12} → R₁₂). Va aparte del lienzo para que
// el archivo del componente solo exporte componentes (si no, Vite no puede recargar en caliente).
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
export const uName = n => (n || '').replace(/_\{?(\w+)\}?/, (_, d) => d.split('').map(c => (/\d/.test(c) ? SUBS[+c] : c)).join(''));