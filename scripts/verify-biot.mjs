// Pruebas exhaustivas del motor de Biot–Savart (tramos rectos, arcos y combinaciones).
// Compara el simulador contra: (1) un integrador independiente por fuerza bruta (Gauss–Legendre compuesto),
// (2) fórmulas cerradas de libro, (3) invariantes físicos, (4) el resultado simbólico exacto mostrado en pantalla.
// Uso:  npm run verify:biot   (tarda ~20 s; termina con código 1 si alguna prueba falla)
import { segField, arcField, totalField, MU0 } from '../src/magnetic-field-sim/physics.js';
import { segExam } from '../src/magnetic-field-sim/segExam.js';
import { S, F } from '../src/magnetic-field-sim/exact.js';
import { BS_PRESETS } from '../src/magnetic-field-sim/presets.js';
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// exactOf vive en un .jsx: se empaqueta con esbuild (ya viene con Vite) para poder importarlo en Node.
const tmp = mkdtempSync(join(tmpdir(), 'verify-biot-'));
await build({
  entryPoints: [fileURLToPath(new URL('../src/magnetic-field-sim/BiotEquations.jsx', import.meta.url))],
  bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', loader: { '.css': 'empty' },
  outfile: join(tmp, 'eq.mjs'), logLevel: 'warning',
});
const { exactOf } = await import(pathToFileURL(join(tmp, 'eq.mjs')).href);

const K0 = 1e-7;
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const U = (a, b) => a + (b - a) * rnd();
const norm = v => Math.hypot(...v);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------- integrador independiente ----------
const GL = (() => { // nodos y pesos de Gauss–Legendre de 8 puntos en [-1, 1]
  const x = [-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498, 0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363];
  const w = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620, 0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];
  return { x, w };
})();
/** ∫ (μ0 I/4π) dl × r / r³ sobre una curva pos(t), t ∈ [0,1], con tangente dpos(t) (= dl/dt). */
function brute(pos, dpos, P, I, len) {
  // distancia mínima de P a la curva (para elegir cuántos subintervalos usar)
  let dmin = Infinity;
  for (let i = 0; i <= 2000; i++) { const q = pos(i / 2000); dmin = Math.min(dmin, norm(sub(P, q))); }
  const n = Math.min(400000, Math.max(400, Math.ceil(60 * len / Math.max(dmin, 1e-9))));
  const B = [0, 0, 0], h = 1 / n;
  for (let k = 0; k < n; k++) {
    for (let g = 0; g < 8; g++) {
      const t = (k + 0.5 + 0.5 * GL.x[g]) * h;
      const r = sub(P, pos(t)), rr = norm(r), c = cross(dpos(t), r), f = K0 * I * GL.w[g] * 0.5 * h / (rr * rr * rr);
      B[0] += c[0] * f; B[1] += c[1] * f; B[2] += c[2] * f;
    }
  }
  return { B, dmin };
}
const bruteSeg = (e, P, I) => {
  const A = [e.ax, e.ay, 0], d = [e.bx - e.ax, e.by - e.ay, 0];
  return brute(t => [A[0] + d[0] * t, A[1] + d[1] * t, 0], () => d, [P.x, P.y, P.z || 0], I, norm(d));
};
const bruteArc = (e, P, I) => {
  const dp = e.p2 - e.p1;
  return brute(t => { const f = e.p1 + dp * t; return [e.cx + e.R * Math.cos(f), e.cy + e.R * Math.sin(f), 0]; },
    t => { const f = e.p1 + dp * t; return [-e.R * Math.sin(f) * dp, e.R * Math.cos(f) * dp, 0]; },
    [P.x, P.y, P.z || 0], I, Math.abs(dp) * e.R);
};
const bruteEl = (e, P, I) => (e.type === 'seg' ? bruteSeg(e, P, I) : bruteArc(e, P, I));

// error relativo respecto de una escala física (evita dividir entre ~0 cuando B se anula)
const relErr = (a, b, scale) => norm(sub(a, b)) / Math.max(norm(b), scale);

const report = { sections: [] };
function section(name, fn) {
  const t0 = Date.now(); const r = fn(); r.name = name; r.ms = Date.now() - t0; report.sections.push(r);
  console.log(`${r.pass ? 'OK ' : 'FAIL'} ${name}: ${r.summary}`);
  return r;
}

// ---------- 1. Tramos rectos al azar ----------
section('Tramos rectos al azar vs integración independiente', () => {
  let worst = 0, worstCase = null, n = 0, examWorst = 0;
  for (let i = 0; i < 3000; i++) {
    const e = { type: 'seg', ax: U(-0.3, 0.3), ay: U(-0.3, 0.3), bx: U(-0.3, 0.3), by: U(-0.3, 0.3), infA: false, infB: false };
    if (Math.hypot(e.bx - e.ax, e.by - e.ay) < 0.01) continue;
    const P = { x: U(-0.4, 0.4), y: U(-0.4, 0.4), z: i % 3 === 0 ? U(-0.2, 0.2) : 0 };
    const s = segField(e, P, 1); if (s.singular || s.d < 0.002) continue;
    const b = bruteSeg(e, P, 1).B, scale = K0 / 0.4 * 1e-3;
    const err = relErr(s.B, b, scale); n++;
    if (err > worst) { worst = err; worstCase = { e, P, sim: s.B, brute: b }; }
    // la versión "como en el examen" (la que se ve en las ecuaciones) también debe coincidir
    const X = segExam(e, P, 0.1); examWorst = Math.max(examWorst, relErr(X.Bvec, b, scale));
  }
  return { pass: worst < 1e-6 && examWorst < 1e-6, n, worst, examWorst, worstCase, summary: `${n} casos, error relativo máx ${worst.toExponential(1)} (fórmula) / ${examWorst.toExponential(1)} (forma de examen)` };
});

// ---------- 2. Tramos con P muy cerca del alambre ----------
section('Tramos con P muy cerca (0,1 mm a 5 mm) del alambre o de un extremo', () => {
  let worst = 0, n = 0;
  for (let i = 0; i < 600; i++) {
    const e = { type: 'seg', ax: U(-0.2, 0.2), ay: U(-0.2, 0.2), bx: U(-0.2, 0.2), by: U(-0.2, 0.2) };
    const L = Math.hypot(e.bx - e.ax, e.by - e.ay); if (L < 0.02) continue;
    const t = [U(0.05, 0.95), U(-0.05, 0), U(1, 1.05), 0, 1][i % 5];   // interior, antes de A, después de B, en A, en B
    const off = U(1e-4, 5e-3) * (rnd() < 0.5 ? 1 : -1);
    const nx = -(e.by - e.ay) / L, ny = (e.bx - e.ax) / L;
    const P = { x: e.ax + (e.bx - e.ax) * t + nx * off, y: e.ay + (e.by - e.ay) * t + ny * off, z: 0 };
    const s = segField(e, P, 1); const b = bruteSeg(e, P, 1).B;
    worst = Math.max(worst, relErr(s.B, b, 1e-12)); n++;
  }
  return { pass: worst < 1e-6, n, worst, summary: `${n} casos, error relativo máx ${worst.toExponential(1)}` };
});

// ---------- 3. Arcos al azar ----------
for (const [label, mk] of [
  ['Arcos con P en el centro (en el plano)', () => ({ x: 0, y: 0, z: 0 })],
  ['Arcos con P sobre el eje (z ≠ 0)', () => ({ x: 0, y: 0, z: U(-0.2, 0.2) })],
  ['Arcos con P fuera del centro, en el plano', () => ({ x: U(-0.3, 0.3), y: U(-0.3, 0.3), z: 0 })],
  ['Arcos con P fuera del centro y fuera del plano', () => ({ x: U(-0.3, 0.3), y: U(-0.3, 0.3), z: U(-0.2, 0.2) })],
]) {
  section(`${label} vs integración independiente`, () => {
    let worst = 0, worstCase = null, n = 0;
    for (let i = 0; i < 1500; i++) {
      const cx = U(-0.1, 0.1), cy = U(-0.1, 0.1), R = U(0.02, 0.2), p1 = U(-2 * Math.PI, 2 * Math.PI), span = U(0.05, 2 * Math.PI) * (rnd() < 0.5 ? 1 : -1);
      const e = { type: 'arc', cx, cy, R, p1, p2: p1 + span };
      const q = mk(); const P = { x: cx + q.x, y: cy + q.y, z: q.z };
      const a = arcField(e, P, 1); if (a.singular) continue;
      const bb = bruteArc(e, P, 1); if (bb.dmin < 0.005) continue;   // la cercanía extrema se prueba aparte
      const err = relErr(a.B, bb.B, K0 / 0.3 * 1e-3); n++;
      if (err > worst) { worst = err; worstCase = { e, P, sim: a.B, brute: bb.B, dmin: bb.dmin }; }
    }
    return { pass: worst < 1e-5, n, worst, worstCase, summary: `${n} casos, error relativo máx ${worst.toExponential(1)}` };
  });
}

// ---------- 4. Arcos con P cerca del alambre (Simpson con N = 600) ----------
section('Arcos con P cerca del alambre (fuera del centro)', () => {
  const rows = [];
  for (const dist of [0.02, 0.01, 0.005, 0.002, 0.001, 0.0002]) {
    let worst = 0;
    for (let i = 0; i < 200; i++) {
      const R = U(0.04, 0.2), p1 = U(0, 2 * Math.PI), span = U(0.5, 2 * Math.PI) * (rnd() < 0.5 ? 1 : -1);
      const e = { type: 'arc', cx: 0, cy: 0, R, p1, p2: p1 + span };
      const f = p1 + span * U(0.1, 0.9), rr = R + (rnd() < 0.5 ? dist : -dist);
      const P = { x: rr * Math.cos(f), y: rr * Math.sin(f), z: 0 };
      const a = arcField(e, P, 1), b = bruteArc(e, P, 1).B;
      worst = Math.max(worst, relErr(a.B, b, 1e-12));
    }
    rows.push({ dist, worst });
  }
  const ok = rows.filter(r => r.dist >= 0.001).every(r => r.worst < 1e-6);
  return { pass: ok, rows, summary: rows.map(r => `${(r.dist * 1000).toFixed(1)} mm → ${r.worst.toExponential(1)}`).join(', ') };
});

// ---------- 5. Combinaciones (circuitos encadenados) ----------
section('Combinaciones de 2 a 6 tramos y arcos encadenados vs integración independiente', () => {
  let worst = 0, n = 0, worstCase = null;
  for (let i = 0; i < 800; i++) {
    const els = []; let x = U(-0.2, 0.2), y = U(-0.2, 0.2);
    const k = 2 + Math.floor(rnd() * 5);
    for (let j = 0; j < k; j++) {
      if (rnd() < 0.5) {
        const nx = U(-0.3, 0.3), ny = U(-0.3, 0.3);
        els.push({ type: 'seg', ax: x, ay: y, bx: nx, by: ny, infA: false, infB: false }); x = nx; y = ny;
      } else {
        const R = U(0.03, 0.15), phi0 = U(0, 2 * Math.PI), span = U(0.3, 1.8 * Math.PI) * (rnd() < 0.5 ? 1 : -1);
        const cx = x - R * Math.cos(phi0), cy = y - R * Math.sin(phi0);
        els.push({ type: 'arc', cx, cy, R, p1: phi0, p2: phi0 + span }); x = cx + R * Math.cos(phi0 + span); y = cy + R * Math.sin(phi0 + span);
      }
    }
    const P = { x: U(-0.3, 0.3), y: U(-0.3, 0.3), z: i % 4 === 0 ? U(-0.1, 0.1) : 0 };
    const sim = totalField(els, P, 1); if (sim.singular) continue;
    let dmin = Infinity; const b = [0, 0, 0];
    for (const e of els) { const r = bruteEl(e, P, 1); dmin = Math.min(dmin, r.dmin); b[0] += r.B[0]; b[1] += r.B[1]; b[2] += r.B[2]; }
    if (dmin < 0.005) continue;
    const err = relErr(sim.B, b, K0 / 0.3 * 1e-3); n++;
    if (err > worst) { worst = err; worstCase = { els, P, sim: sim.B, brute: b }; }
  }
  return { pass: worst < 1e-5, n, worst, summary: `${n} circuitos, error relativo máx ${worst.toExponential(1)}` };
});

// ---------- 6. Fórmulas de libro ----------
section('Fórmulas cerradas de libro', () => {
  const I = 2, rows = [];
  const add = (name, sim, exact) => rows.push({ name, sim, exact, err: Math.abs(sim - exact) / Math.abs(exact) });
  const segs = pts => pts.slice(1).map((q, k) => ({ type: 'seg', ax: pts[k][0], ay: pts[k][1], bx: q[0], by: q[1], infA: false, infB: false }));
  const O = { x: 0, y: 0, z: 0 };
  { const L = 0.2, d = 0.05; add('Tramo finito, P en la mediatriz: μ0IL/(2πd√(L²+4d²))', segField({ ax: -L / 2, ay: 0, bx: L / 2, by: 0 }, { x: 0, y: d, z: 0 }, I).B[2], MU0 * I * L / (2 * Math.PI * d * Math.sqrt(L * L + 4 * d * d))); }
  { const L = 0.2, d = 0.05; add('Tramo finito, P frente a un extremo: μ0I L/(4πd√(L²+d²))', segField({ ax: 0, ay: 0, bx: L, by: 0 }, { x: 0, y: d, z: 0 }, I).B[2], MU0 * I * L / (4 * Math.PI * d * Math.sqrt(L * L + d * d))); }
  { const d = 0.01; add('Tramo muy largo (L = 2000 d) ≈ alambre infinito μ0I/(2πd)', segField({ ax: -10, ay: 0, bx: 10, by: 0 }, { x: 0, y: d, z: 0 }, I).B[2], MU0 * I / (2 * Math.PI * d)); }
  { const L = 0.1; add('Espira cuadrada, centro: 2√2 μ0I/(πL)', totalField(segs([[-L / 2, -L / 2], [L / 2, -L / 2], [L / 2, L / 2], [-L / 2, L / 2], [-L / 2, -L / 2]]), O, I).B[2], 2 * Math.SQRT2 * MU0 * I / (Math.PI * L)); }
  { const a = 0.12, b = 0.05; add('Espira rectangular a×b, centro: 2μ0I√(a²+b²)/(πab)', totalField(segs([[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2], [-a / 2, -b / 2]]), O, I).B[2], 2 * MU0 * I * Math.hypot(a, b) / (Math.PI * a * b)); }
  { const L = 0.1, h = L * Math.sqrt(3) / 2; add('Triángulo equilátero, centro: 9μ0I/(2πL)', totalField(segs([[-L / 2, -h / 3], [L / 2, -h / 3], [0, 2 * h / 3], [-L / 2, -h / 3]]), O, I).B[2], 9 * MU0 * I / (2 * Math.PI * L)); }
  for (const N of [6, 12, 60]) { const R = 0.08, pts = Array.from({ length: N + 1 }, (_, k) => [R * Math.cos(2 * Math.PI * k / N), R * Math.sin(2 * Math.PI * k / N)]); add(`Polígono regular de ${N} lados (inscrito en R): μ0IN·tan(π/N)/(2πR)`, totalField(segs(pts), O, I).B[2], MU0 * I * N * Math.tan(Math.PI / N) / (2 * Math.PI * R)); }
  { const L = 0.1, z = 0.07; add('Espira cuadrada, P sobre su eje: μ0IL²/(2π(z²+L²/4)√(z²+L²/2))', totalField(segs([[-L / 2, -L / 2], [L / 2, -L / 2], [L / 2, L / 2], [-L / 2, L / 2], [-L / 2, -L / 2]]), { x: 0, y: 0, z }, I).B[2], MU0 * I * L * L / (2 * Math.PI * (z * z + L * L / 4) * Math.sqrt(z * z + L * L / 2))); }
  { const R = 0.05; add('Espira circular, centro: μ0I/(2R)', arcField({ cx: 0, cy: 0, R, p1: 0, p2: 2 * Math.PI }, O, I).B[2], MU0 * I / (2 * R)); }
  { const R = 0.05, z = 0.04; add('Espira circular, sobre el eje: μ0IR²/(2(R²+z²)^{3/2})', arcField({ cx: 0, cy: 0, R, p1: 0, p2: 2 * Math.PI }, { x: 0, y: 0, z }, I).B[2], MU0 * I * R * R / (2 * (R * R + z * z) ** 1.5)); }
  for (const deg of [30, 90, 180, 270]) { const R = 0.06, th = deg * Math.PI / 180; add(`Arco de ${deg}°, centro: μ0Iθ/(4πR)`, arcField({ cx: 0, cy: 0, R, p1: 0.3, p2: 0.3 + th }, O, I).B[2], MU0 * I * th / (4 * Math.PI * R)); }
  // espira circular con P fuera del centro: solución exacta con integrales elípticas K(k), E(k)
  const KE = k2 => { let a = 1, b = Math.sqrt(1 - k2), sum = k2 / 2, p = 0.5; for (let i = 0; i < 30; i++) { const an = (a + b) / 2, bn = Math.sqrt(a * b), c = (a - b) / 2; p *= 2; sum += p * c * c; a = an; b = bn; } const K = Math.PI / (2 * a); return { K, E: K * (1 - sum) }; };
  for (const [rho, z] of [[0.02, 0], [0.04, 0], [0.08, 0], [0.12, 0], [0.03, 0.02], [0.07, -0.03]]) {
    const R = 0.05, q = (R + rho) ** 2 + z * z, k2 = 4 * R * rho / q, { K, E } = KE(k2);
    const Bz = MU0 * I / (2 * Math.PI * Math.sqrt(q)) * (K + (R * R - rho * rho - z * z) / ((R - rho) ** 2 + z * z) * E);
    add(`Espira circular, P fuera del centro (ρ = ${rho * 100} cm, z = ${z * 100} cm): fórmula con integrales elípticas`, arcField({ cx: 0, cy: 0, R, p1: 0, p2: 2 * Math.PI }, { x: rho, y: 0, z }, I).B[2], Bz);
  }
  const worst = Math.max(...rows.map(r => r.err));
  return { pass: worst < 1e-6, rows, worst, summary: `${rows.length} fórmulas, error relativo máx ${worst.toExponential(1)}` };
});

// ---------- 7. Invariantes físicos ----------
section('Invariantes: invertir corriente, rotar, trasladar, escalar, partir tramos', () => {
  const checks = { inversion: 0, rotacion: 0, traslacion: 0, escala: 0, particion: 0, espejo: 0 }; let n = 0;
  const rot = (x, y, c, s) => [c * x - s * y, s * x + c * y];
  for (let i = 0; i < 500; i++) {
    const els = [
      { type: 'seg', ax: U(-0.2, 0.2), ay: U(-0.2, 0.2), bx: U(-0.2, 0.2), by: U(-0.2, 0.2), infA: false, infB: false },
      { type: 'arc', cx: U(-0.1, 0.1), cy: U(-0.1, 0.1), R: U(0.03, 0.15), p1: U(0, 6), p2: 0 },
    ]; els[1].p2 = els[1].p1 + U(-5, 5);
    const P = { x: U(-0.3, 0.3), y: U(-0.3, 0.3), z: i % 2 ? U(-0.1, 0.1) : 0 };
    const B = totalField(els, P, 1); if (B.singular || els.some(e => bruteEl(e, P, 1).dmin < 0.005)) continue; n++;
    const sc = norm(B.B) + 1e-15, cmp = (k, v) => { checks[k] = Math.max(checks[k], norm(sub(v, B.B)) / sc); };
    // invertir la corriente en todos los tramos → −B
    const rev = [{ ...els[0], ax: els[0].bx, ay: els[0].by, bx: els[0].ax, by: els[0].ay }, { ...els[1], p1: els[1].p2, p2: els[1].p1 }];
    cmp('inversion', totalField(rev, P, 1).B.map(v => -v));
    // rotar todo un ángulo α alrededor de z → B rota igual
    const al = U(0, 6), c = Math.cos(al), s = Math.sin(al);
    const [ax, ay] = rot(els[0].ax, els[0].ay, c, s), [bx, by] = rot(els[0].bx, els[0].by, c, s), [cx, cy] = rot(els[1].cx, els[1].cy, c, s), [px, py] = rot(P.x, P.y, c, s);
    const Br = totalField([{ ...els[0], ax, ay, bx, by }, { ...els[1], cx, cy, p1: els[1].p1 + al, p2: els[1].p2 + al }], { x: px, y: py, z: P.z }, 1).B;
    const [bxr, byr] = rot(Br[0], Br[1], c, -s); cmp('rotacion', [bxr, byr, Br[2]]);
    // trasladar todo
    const tx = U(-1, 1), ty = U(-1, 1);
    cmp('traslacion', totalField([{ ...els[0], ax: els[0].ax + tx, ay: els[0].ay + ty, bx: els[0].bx + tx, by: els[0].by + ty }, { ...els[1], cx: els[1].cx + tx, cy: els[1].cy + ty }], { x: P.x + tx, y: P.y + ty, z: P.z }, 1).B);
    // escalar todas las longitudes por λ → B/λ
    const lam = U(0.2, 5);
    cmp('escala', totalField([{ ...els[0], ax: els[0].ax * lam, ay: els[0].ay * lam, bx: els[0].bx * lam, by: els[0].by * lam }, { ...els[1], cx: els[1].cx * lam, cy: els[1].cy * lam, R: els[1].R * lam }], { x: P.x * lam, y: P.y * lam, z: P.z * lam }, 1).B.map(v => v * lam));
    // partir el tramo y el arco en dos piezas → misma suma
    const t = U(0.1, 0.9), mx = els[0].ax + (els[0].bx - els[0].ax) * t, my = els[0].ay + (els[0].by - els[0].ay) * t, pm = els[1].p1 + (els[1].p2 - els[1].p1) * t;
    cmp('particion', totalField([{ ...els[0], bx: mx, by: my }, { ...els[0], ax: mx, ay: my }, { ...els[1], p2: pm }, { ...els[1], p1: pm }], P, 1).B);
    // espejo respecto del eje x (y → −y): Bx → −Bx, By → By, Bz → −Bz
    const Bm = totalField([{ ...els[0], ay: -els[0].ay, by: -els[0].by }, { ...els[1], cy: -els[1].cy, p1: -els[1].p1, p2: -els[1].p2 }], { x: P.x, y: -P.y, z: P.z }, 1).B;
    cmp('espejo', [-Bm[0], Bm[1], -Bm[2]]);
  }
  const worst = Math.max(...Object.values(checks));
  return { pass: worst < 1e-6, n, checks, summary: `${n} configuraciones; ` + Object.entries(checks).map(([k, v]) => `${k} ${v.toExponential(1)}`).join(', ') };
});

// ---------- 8. Dirección (regla de la mano derecha) ----------
section('Dirección por la regla de la mano derecha', () => {
  const rows = [];
  const dir = B => (B[2] > 0 ? '+k (sale)' : B[2] < 0 ? '−k (entra)' : '0');
  const t = (name, B, want) => rows.push({ name, got: dir(B), want, ok: dir(B) === want });
  t('Corriente hacia +x, P arriba', segField({ ax: -1, ay: 0, bx: 1, by: 0 }, { x: 0, y: 0.1, z: 0 }, 1).B, '+k (sale)');
  t('Corriente hacia +x, P abajo', segField({ ax: -1, ay: 0, bx: 1, by: 0 }, { x: 0, y: -0.1, z: 0 }, 1).B, '−k (entra)');
  t('Corriente hacia +y, P a la derecha', segField({ ax: 0, ay: -1, bx: 0, by: 1 }, { x: 0.1, y: 0, z: 0 }, 1).B, '−k (entra)');
  t('Corriente hacia +y, P a la izquierda', segField({ ax: 0, ay: -1, bx: 0, by: 1 }, { x: -0.1, y: 0, z: 0 }, 1).B, '+k (sale)');
  t('Espira antihoraria, centro', arcField({ cx: 0, cy: 0, R: 0.05, p1: 0, p2: 2 * Math.PI }, { x: 0, y: 0, z: 0 }, 1).B, '+k (sale)');
  t('Espira horaria, centro', arcField({ cx: 0, cy: 0, R: 0.05, p1: 0, p2: -2 * Math.PI }, { x: 0, y: 0, z: 0 }, 1).B, '−k (entra)');
  t('Espira antihoraria, P afuera en el plano', arcField({ cx: 0, cy: 0, R: 0.05, p1: 0, p2: 2 * Math.PI }, { x: 0.12, y: 0, z: 0 }, 1).B, '−k (entra)');
  return { pass: rows.every(r => r.ok), rows, summary: `${rows.filter(r => r.ok).length}/${rows.length} correctos` };
});

// ---------- 9. Casos especiales ----------
section('Casos especiales: P sobre el alambre, en un extremo, alineado', () => {
  const rows = [], e = { ax: 0, ay: 0, bx: 0.1, by: 0 };
  const t = (name, got, want) => rows.push({ name, got: String(got), want: String(want), ok: got === want });
  t('P en medio del tramo → singular', segField(e, { x: 0.05, y: 0, z: 0 }, 1).singular, true);
  t('P en el extremo inicial → singular', segField(e, { x: 0, y: 0, z: 0 }, 1).singular, true);
  t('P en el extremo final → singular', segField(e, { x: 0.1, y: 0, z: 0 }, 1).singular, true);
  t('P alineado, fuera del tramo → B = 0', norm(segField(e, { x: 0.3, y: 0, z: 0 }, 1).B) === 0, true);
  t('P alineado detrás del tramo → B = 0', norm(segField(e, { x: -0.2, y: 0, z: 0 }, 1).B) === 0, true);
  t('P sobre el arco → singular', arcField({ cx: 0, cy: 0, R: 0.05, p1: 0, p2: Math.PI }, { x: 0, y: 0.05, z: 0 }, 1).singular, true);
  t('P sobre la circunferencia pero fuera del arco → no singular', arcField({ cx: 0, cy: 0, R: 0.05, p1: 0, p2: Math.PI }, { x: 0, y: -0.05, z: 0 }, 1).singular, false);
  t('P en un vértice compartido por dos tramos → singular', totalField([{ type: 'seg', ax: 0, ay: 0, bx: 0.1, by: 0 }, { type: 'seg', ax: 0.1, ay: 0, bx: 0.1, by: 0.1 }], { x: 0.1, y: 0, z: 0 }, 1).singular, true);
  return { pass: rows.every(r => r.ok), rows, summary: `${rows.filter(r => r.ok).length}/${rows.length} correctos` };
});

// ---------- 10. Resultado simbólico (en función de a) vs numérico ----------
section('Resultado simbólico en función de a vs resultado numérico', () => {
  const MU = MU0;
  let n = 0, withSym = 0, worst = 0, worstCase = null, elemN = 0, elemSym = 0;
  const grid = () => Math.round(U(-12, 12)) * 0.025;   // múltiplos de 2,5 cm (cuadrícula del dibujo)
  for (let i = 0; i < 4000; i++) {
    const els = []; const k = 1 + Math.floor(rnd() * 4);
    const P = { x: grid(), y: grid(), z: 0 };
    for (let j = 0; j < k; j++) {
      const kind = rnd();
      if (kind < 0.35) { const x0 = grid(), y1 = grid(), y2 = grid(); if (y1 === y2) continue; els.push({ type: 'seg', ax: x0, ay: y1, bx: x0, by: y2, infA: false, infB: false }); }
      else if (kind < 0.7) { const y0 = grid(), x1 = grid(), x2 = grid(); if (x1 === x2) continue; els.push({ type: 'seg', ax: x1, ay: y0, bx: x2, by: y0, infA: false, infB: false }); }
      else if (kind < 0.85) { const x1 = grid(), y1 = grid(), x2 = grid(), y2 = grid(); if (x1 === x2 || y1 === y2) continue; els.push({ type: 'seg', ax: x1, ay: y1, bx: x2, by: y2, infA: false, infB: false }); }
      else { const R = Math.round(U(1, 8)) * 0.025, p1 = Math.round(U(-12, 12)) * Math.PI / 12, span = Math.round(U(-24, 24)) * Math.PI / 12; if (!span) continue; els.push({ type: 'arc', cx: P.x, cy: P.y, R, p1, p2: p1 + span }); }
    }
    if (!els.length) continue;
    const tf = totalField(els, P, 1); if (tf.singular) continue;
    let aLen = 0.05; for (const el of els) { if (el.type === 'arc') { aLen = el.R; break; } if (el.type === 'seg') { aLen = Math.hypot(el.bx - el.ax, el.by - el.ay); break; } }
    const ex = els.map((el, q) => exactOf(el, tf.parts[q], P, aLen));
    n++; elemN += els.length; elemSym += ex.filter(Boolean).length;
    // cada tramo con forma simbólica debe dar su valor numérico
    ex.forEach((x, q) => { if (!x) return; const v = MU / (Math.PI * aLen) * S.val(x.T) + MU / aLen * F.val(x.U); const err = Math.abs(v - tf.parts[q].B[2]) / Math.max(Math.abs(tf.parts[q].B[2]), 1e-12); if (err > worst) { worst = err; worstCase = { el: els[q], P, aLen, sym: v, num: tf.parts[q].B[2] }; } });
    if (ex.every(Boolean)) withSym++;
  }
  return { pass: worst < 1e-9, n, withSym, elemN, elemSym, worst, worstCase, summary: `${n} dibujos en cuadrícula; ${elemSym}/${elemN} tramos con forma simbólica (${(100 * elemSym / elemN).toFixed(1)} %); error relativo máx ${worst.toExponential(1)}` };
});

// ---------- 11. Presets ----------
section('Presets: resultado del simulador vs respuesta esperada', () => {
  const rows = [];
  for (const [k, p] of Object.entries(BS_PRESETS)) {
    if (!p.elements?.length || !p.expected) continue;
    const B = totalField(p.elements, p.probe, p.I).B, err = norm(sub(B, p.expected.B)) / norm(p.expected.B);
    rows.push({ key: k, name: p.name, err });
  }
  const worst = Math.max(...rows.map(r => r.err));
  return { pass: worst < 1e-6, rows, worst, summary: `${rows.length} presets con respuesta, error relativo máx ${worst.toExponential(1)}` };
});

const ok = report.sections.every(s => s.pass);
console.log('\nTotal:', ok ? 'TODO OK' : 'HAY FALLOS');
if (process.argv.includes('--json')) writeFileSync('verify-biot-report.json', JSON.stringify(report, null, 1));
process.exit(ok ? 0 : 1);