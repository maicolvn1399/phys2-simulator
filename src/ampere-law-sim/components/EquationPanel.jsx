import { AnimatePresence, motion } from 'framer-motion';
import Tex from '../../shared/Tex.jsx';
import { texNum, texSci, nf, wlabel, siScale, preTex, iNumA } from '../../shared/format.js';

const fade = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.2 } };
const cls = w => (w.s > 0 ? 'k-out' : 'k-in');
// diferencia de coordenadas en cm: 1 decimal si alcanza (posiciones en pasos de 1 mm), si no 2
const cm = v => texNum(v * 100, Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6 ? 1 : 2);
const tup = (a, b, d = 3) => `(${texNum(a, d)};\\ ${texNum(b, d)})`;
// unidad común para B en las ecuaciones (nT, µT, mT…)
let BS = ['µ', 1e-6, '\\mu '];
const uT = v => texNum(v / BS[1], 2);
const uTex = () => preTex(BS, 'T');

/** Ecuaciones que se recalculan con cada cambio: Ampère para el alambre elegido y la superposición en P. */
export default function EquationPanel({ wires, probe, parts, total, blocked, focus, onFocus }) {
  BS = siScale([total.bx, total.by, ...parts.filter(q => !q.onWire).flatMap(q => [q.bx, q.by, q.mag])]);
  const w = wires[focus], c = parts[focus];
  const n = w ? w.name : '';

  let ampere = null;
  if (w && !c.onWire) {
    ampere = [
      `\\oint \\mathbf{B}\\cdot d\\mathbf{l} = B_{${n}}\\,(2\\pi r_{${n}}) = \\mu_0 I_{${n}} \\;\\Longrightarrow\\; B_{${n}} = \\frac{\\mu_0 I_{${n}}}{2\\pi r_{${n}}}`,
      `r_{${n}} = \\sqrt{(x_P - x_{${n}})^2 + (y_P - y_{${n}})^2} = \\sqrt{(${cm(c.dx)})^2 + (${cm(c.dy)})^2}\\ \\text{cm} = ${texNum(c.r * 100, 2)}\\ \\text{cm}`,
      `B_{${n}} = \\frac{(4\\pi\\times 10^{-7}\\ \\text{T}\\cdot\\text{m/A})(\\htmlClass{${cls(w)}}{${iNumA(w.I)}\\ \\text{A}})}{2\\pi\\,(${texNum(c.r, 4)}\\ \\text{m})} = ${texSci(c.mag)}\\ \\text{T}`,
      `\\hat{\\mathbf{r}}_{${n}} = ${tup(c.ux, c.uy)} \\;\\Longrightarrow\\; \\hat{\\mathbf{B}}_{${n}} = ${w.s > 0 ? '+' : '-'}\\,\\hat{\\mathbf{z}}\\times\\hat{\\mathbf{r}}_{${n}} = ${tup(c.bxh, c.byh)}`,
      `\\mathbf{B}_{${n}} = B_{${n}}\\,\\hat{\\mathbf{B}}_{${n}} = (${uT(c.bx)}\\,\\hat{\\mathbf{i}} + (${uT(c.by)})\\,\\hat{\\mathbf{j}})\\ ${uTex()}`,
    ];
  }

  const valid = parts.filter(p => !p.onWire);
  const termsX = wires.map((wi, i) => (parts[i].onWire ? null : `\\htmlClass{${cls(wi)}}{(${uT(parts[i].bx)})}`)).filter(Boolean);
  const termsY = wires.map((wi, i) => (parts[i].onWire ? null : `\\htmlClass{${cls(wi)}}{(${uT(parts[i].by)})}`)).filter(Boolean);
  const mag = Math.hypot(total.bx, total.by);
  const theta = ((Math.atan2(total.by, total.bx) * 180) / Math.PI + 360) % 360;
  const sumTex = [
    `B_x = \\sum_i B_{x,i} = ${termsX.join(' + ') || '0'} = ${uT(total.bx)}\\ ${uTex()}`,
    `B_y = \\sum_i B_{y,i} = ${termsY.join(' + ') || '0'} = ${uT(total.by)}\\ ${uTex()}`,
    `|\\mathbf{B}| = \\sqrt{B_x^2 + B_y^2} = \\sqrt{(${uT(total.bx)})^2 + (${uT(total.by)})^2} = ${uT(mag)}\\ ${uTex()}`,
    mag > 1e-11 ? `\\theta = \\operatorname{atan2}(B_y,\\, B_x) = ${texNum(theta, 1)}^{\\circ}\\ \\text{desde } +x` : `\\mathbf{B} = 0:\\ \\text{los aportes se cancelan en } P`,
  ];
  const result = `\\mathbf{B}_P = (${texSci(total.bx)}\\,\\hat{\\mathbf{i}} + (${texSci(total.by)})\\,\\hat{\\mathbf{j}})\\ \\text{T}`;

  return (
    <section className="sheet equations" aria-labelledby="eqTitle">
      <div className="sheet-head">
        <h2 id="eqTitle">Cálculo en P</h2>
        <span className="pill">P = ({nf(probe.x * 100, 1)}; {nf(probe.y * 100, 1)}) cm</span>
      </div>

      <div className="eq-step">
        <div className="step-head">
          <span className="step-label">1 · Ley de Ampère para un alambre (círculo de radio r centrado en el alambre)</span>
          <div className="mini-seg" role="group" aria-label="Alambre a desarrollar">
            {wires.map((wi, i) => (
              <button key={wi.name} type="button" aria-pressed={i === focus} onClick={() => onFocus(i)} className={cls(wi)}>{wlabel(wi.name)}</button>
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          {ampere ? (
            <motion.div key={`a-${n}`} {...fade} className="eq-lines">
              {ampere.map((t, i) => <Tex key={i} block tex={t} />)}
            </motion.div>
          ) : (
            <motion.p key="none" {...fade} className="hint">
              {w ? `P está dentro de la zona excluida (r < 2 mm) del alambre ${wlabel(n)}: ahí el modelo de alambre delgado no aplica. Mueve P.` : wires.length ? 'Elige un alambre (botones de arriba) para ver su ley de Ampère paso a paso. El efecto de todos juntos sobre P está en el paso 2.' : 'Agrega un alambre para ver el cálculo.'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="eq-step">
        <span className="step-label">2 · Superposición: se suman las componentes de los {valid.length} aportes</span>
        {blocked
          ? <p className="hint">P está dentro de la zona excluida (r &lt; 2 mm) de un alambre: falta un aporte que el modelo no puede evaluar, así que no se calcula el campo total.</p>
          : <div className="eq-lines">{sumTex.map((t, i) => <Tex key={i} block tex={t} />)}</div>}
      </div>

      <div className="eq-step result">
        <span className="step-label">Resultado</span>
        {blocked ? <p className="hint">B en P no se evalúa: P está dentro de la zona excluida de un alambre.</p> : <Tex block tex={result} />}
      </div>
    </section>
  );
}