// Formato numérico con coma decimal (es-CR), para la interfaz y para KaTeX.

const clean = (v, d) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v);

export function nf(v, d = 2) {
  return clean(v, d)
    .toLocaleString('es-CR', { minimumFractionDigits: d, maximumFractionDigits: d })
    .replace('-', '−');
}

function splitSci(v, d) {
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = Number((v / 10 ** e).toFixed(d));
  if (Math.abs(m) >= 10) { m /= 10; e += 1; }
  return [m, e];
}

/** Número para TeX: la coma va entre llaves para que KaTeX no agregue espacio. */
export function texNum(v, d = 2) {
  v = clean(v, d);
  const s = Math.abs(v).toFixed(d).replace('.', '{,}');
  return (v < 0 ? '-' : '') + s;
}

export function texSci(v, d = 2) {
  if (Math.abs(v) < 1e-14) return '0';
  const [m, e] = splitSci(v, d);
  return `${texNum(m, d)}\\times 10^{${e}}`;
}

export function sciText(v, d = 2) {
  if (Math.abs(v) < 1e-14) return '0';
  const [m, e] = splitSci(v, d);
  const sup = String(e).replace(/[-0-9]/g, c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
  return `${nf(m, d)} × 10${sup}`;
}

/** Etiqueta visible de un alambre: los numerados se muestran como I₁, I₂… (igual que en los enunciados). */
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const wlabel = n => (/^\d+$/.test(n) ? 'I' + [...n].map(d => SUB[+d]).join('') : n);

/** Vector en texto: (a î − b ĵ + c k̂), con los signos bien escritos. */
export function vecText(comps, units = ['î', 'ĵ', 'k̂']) {
  const out = [];
  comps.forEach((v, i) => {
    if (Math.abs(v) < 1e-14) return;
    const t = sciText(Math.abs(v));
    out.push(out.length ? `${v < 0 ? '− ' : '+ '}${t} ${units[i]}` : `${v < 0 ? '−' : ''}${t} ${units[i]}`);
  });
  return out.length ? `(${out.join(' ')})` : '0';
}

/* ---------- prefijos del SI (n, µ, m, —, k) para corriente y campo magnético ---------- */
const PRE = [['n', 1e-9, 'n'], ['µ', 1e-6, '\\mu '], ['m', 1e-3, 'm'], ['', 1, ''], ['k', 1e3, 'k']];
/** Prefijo adecuado para |v| (el mayor cuyo factor no supera a |v|). `def` = símbolo si v = 0. */
export function siPre(v, def = '') {
  const a = Math.abs(v);
  if (!(a > 0)) return PRE.find(p => p[0] === def) || PRE[3];
  for (let i = PRE.length - 1; i >= 0; i--) if (a >= PRE[i][1] * 0.9995) return PRE[i];
  return PRE[0];
}
/** Prefijo común para varios valores (usa el mayor), para que una suma o tabla use una sola unidad. */
export const siScale = (vals, def = 'µ') => siPre(Math.max(0, ...vals.map(Math.abs)), def);
export const PREFIXES = PRE;
/** Texto con prefijo automático: 0,0409 µT → "40,90 nT". */
export const siText = (v, unit, d = 2, def = '') => { const [p, f] = siPre(v, def); return `${nf(v / f, d)} ${p}${unit}`; };
export const bText = (v, d = 2) => siText(v, 'T', d, 'µ');
// 1 decimal cuando alcanza (5,0 A); si el valor tiene centésimas (2,35 A) se muestran 2, para no redondear lo que se ingresó
const iDec = I => { const [, f] = siPre(I, ''), x = Math.abs(I / f) * 10; return Math.abs(x - Math.round(x)) < 1e-6 ? 1 : 2; };
export const iText = (I, d = iDec(I)) => siText(I, 'A', d, '');
/** Unidad en TeX para un prefijo: µ → \mu\text{T}. */
export const preTex = (p, unit) => (p[0] === 'µ' ? `\\mu\\text{${unit}}` : `\\text{${p[0]}${unit}}`);
/** Corriente en TeX para sustituir: 5 mA → "5{,}0\ \text{mA} = 5{,}0\times 10^{-3}\ \text{A}". */
export function iTex(I, d = iDec(I)) {
  const p = siPre(I, '');
  if (p[0] === '') return `${texNum(I, d)}\\ \\text{A}`;
  return `${texNum(I / p[1], d)}\\ ${preTex(p, 'A')} = ${texSci(I, d)}\\ \\text{A}`;
}
/** Corriente en amperes para sustituir dentro de una fórmula: 5 → "5{,}0"; 0,005 → "5{,}0\times 10^{-3}". */
export const iNumA = (I, d = iDec(I)) => (siPre(I, '')[0] === '' ? texNum(I, d) : texSci(I, d));

/** Magnitud con prefijo del SI y 3 cifras significativas: 0,001333 A → "1,33 mA", 12000 Ω → "12,0 kΩ".
 *  Con trim = true quita los ceros finales (para valores de componentes: "12 kΩ", "4,5 Ω"). */
export function engText(v, unit, trim = false, sig = 3) {
  const [p, f] = siPre(v, '');
  const x = v / f, a = Math.abs(x);
  const d = a > 0 ? Math.max(0, Math.min(3, sig - 1 - Math.floor(Math.log10(a) + 1e-9))) : 0;
  let t = nf(x, d);
  if (trim && t.includes(',')) t = t.replace(/0+$/, '').replace(/,$/, '');
  return `${t} ${p}${unit}`;
}