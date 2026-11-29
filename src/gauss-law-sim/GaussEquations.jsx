import Tex from '../shared/Tex.jsx';
import { texNum, texSci, nf } from '../shared/format.js';
import { EPS0, K, qEnc, Er, rho, region, alphaOf } from './physics.js';

const EPS_TEX = texSci(EPS0, 2);
// notación científica, salvo entre 1 y 1000, donde se escribe el número tal cual (21,3 en vez de 2,13×10¹)
const sciAll = (v, d) => {   // como texSci, pero sin volver 0 los valores menores que 10⁻¹⁴ (q_enc puede ser ~10⁻¹⁵ C)
  if (v === 0) return '0';
  let e = Math.floor(Math.log10(Math.abs(v))), m = Number((v / 10 ** e).toFixed(d));
  if (Math.abs(m) >= 10) { m /= 10; e += 1; }
  return `${texNum(m, d)}\\times 10^{${e}}`;
};
const sci = (v, d = 2) => { const a = Math.abs(v); return a >= 1 && a < 1000 ? texNum(v, Math.max(0, d - Math.floor(Math.log10(a)))) : sciAll(v, d); };

/** Ecuaciones de la ley de Gauss con los valores actuales: simetría → Gauss → q_enc → E → resultado. */
export default function GaussEquations({ Q, R, r, dist }) {
  const Qc = Q * 1e-9, Rm = R / 100, rm = r / 100;
  const reg = region(r, R);
  const q = qEnc(Qc, Rm, rm, dist), E = Er(Qc, Rm, rm, dist), Phi = q / EPS0;
  const ER = Er(Qc, Rm, Rm, dist);
  const lin = dist === 'linear';
  // q en nC con al menos 3 cifras significativas (con r muy chico q_enc puede ser 0,000002 nC)
  const qv = q * 1e9, qn = texNum(qv, qv === 0 ? 3 : Math.min(9, Math.max(3, 2 - Math.floor(Math.log10(Math.abs(qv))))));
  const ratio = `\\left(\\dfrac{${texNum(r, 1)}\\ \\text{cm}}{${texNum(R, 1)}\\ \\text{cm}}\\right)`;
  const inside = reg === 'in';

  // 3 · carga encerrada
  let qLines;
  if (inside) {
    qLines = dist === 'sine' ? [
      `\\rho(r') = \\dfrac{\\alpha}{r'}\\,\\sin\\!\\left(\\dfrac{\\pi r'}{2R}\\right)`,
      `q_{enc} = \\int_0^r \\rho\\,(4\\pi r'^2)\\,dr' = 4\\pi\\alpha\\int_0^r r'\\sin\\!\\left(\\dfrac{\\pi r'}{2R}\\right)dr'`,
      `\\int x\\sin(ax)\\,dx = \\dfrac{\\sin(ax) - ax\\cos(ax)}{a^2}, \\qquad a = \\dfrac{\\pi}{2R}`,
      `q_{enc} = 4\\pi\\alpha\\left[\\dfrac{\\sin\\!\\left(\\dfrac{\\pi r'}{2R}\\right) - \\dfrac{\\pi r'}{2R}\\cos\\!\\left(\\dfrac{\\pi r'}{2R}\\right)}{\\left(\\dfrac{\\pi}{2R}\\right)^{2}}\\right]_0^{r}`,
      `q_{enc} = \\dfrac{16\\alpha R^2}{\\pi}\\left[\\sin\\!\\left(\\dfrac{\\pi r}{2R}\\right) - \\dfrac{\\pi r}{2R}\\cos\\!\\left(\\dfrac{\\pi r}{2R}\\right)\\right]`,
      `r = R:\\;\\; \\sin\\!\\left(\\tfrac{\\pi}{2}\\right) - \\tfrac{\\pi}{2}\\cos\\!\\left(\\tfrac{\\pi}{2}\\right) = 1 \\;\\Longrightarrow\\; Q = \\dfrac{16\\alpha R^2}{\\pi}`,
      `\\alpha = \\dfrac{\\pi Q}{16R^2} = ${texSci(alphaOf(Qc, Rm))}\\ \\text{C/m}^2`,
      `q_{enc} = Q\\left[\\sin\\!\\left(\\dfrac{\\pi r}{2R}\\right) - \\dfrac{\\pi r}{2R}\\cos\\!\\left(\\dfrac{\\pi r}{2R}\\right)\\right]`,
      `\\dfrac{\\pi r}{2R} = \\dfrac{\\pi\\,(${texNum(r, 1)}\\ \\text{cm})}{2\\,(${texNum(R, 1)}\\ \\text{cm})} = ${texNum((Math.PI * r) / (2 * R), 4)}\\ \\text{rad}`,
      `q_{enc} = (${texNum(Q, 2)}\\ \\text{nC})\\left[\\sin(${texNum((Math.PI * r) / (2 * R), 4)}) - (${texNum((Math.PI * r) / (2 * R), 4)})\\cos(${texNum((Math.PI * r) / (2 * R), 4)})\\right]`,
      `q_{enc} = (${texNum(Q, 2)}\\ \\text{nC})\\,(${texNum(q / Qc, 4)}) = ${qn}\\ \\text{nC}`,
    ] : lin ? [
      `\\rho(r') = \\rho_0\\,\\dfrac{r'}{R}, \\qquad Q = \\int_0^R \\rho_0\\,\\dfrac{r'}{R}\\,(4\\pi r'^2)\\,dr' = \\pi\\rho_0 R^3 \\;\\Longrightarrow\\; \\rho_0 = \\dfrac{Q}{\\pi R^3} = ${texSci(rho(Qc, Rm, Rm, dist))}\\ \\text{C/m}^3`,
      `q_{enc} = \\int_0^r \\rho_0\\,\\dfrac{r'}{R}\\,(4\\pi r'^2)\\,dr' = \\dfrac{\\pi\\rho_0\\, r^4}{R} = Q\\left(\\dfrac{r}{R}\\right)^4`,
      `q_{enc} = (${texNum(Q, 2)}\\ \\text{nC})${ratio}^4 = ${qn}\\ \\text{nC}`,
    ] : [
      `\\rho = \\dfrac{Q}{\\tfrac{4}{3}\\pi R^3} = \\dfrac{3Q}{4\\pi R^3} = ${texSci(rho(Qc, Rm, 0, dist))}\\ \\text{C/m}^3`,
      `q_{enc} = \\rho\\,\\tfrac{4}{3}\\pi r^3 = Q\\left(\\dfrac{r}{R}\\right)^3`,
      `q_{enc} = (${texNum(Q, 2)}\\ \\text{nC})${ratio}^3 = ${qn}\\ \\text{nC}`,
    ];
  } else {
    qLines = [
      `r \\ge R \\;\\Longrightarrow\\; \\text{la superficie gaussiana encierra toda la esfera (y no hay carga fuera de ella)}`,
      `q_{enc} = Q = ${qn}\\ \\text{nC}`,
    ];
  }

  // 4 · campo
  const closed = inside
    ? (dist === 'sine' ? `E_r = \\dfrac{q_{enc}}{4\\pi\\varepsilon_0 r^2} = \\dfrac{4\\alpha R^2}{\\pi^2 \\varepsilon_0}\\,\\dfrac{1}{r^2}\\left[\\sin\\!\\left(\\dfrac{\\pi r}{2R}\\right) - \\dfrac{\\pi r}{2R}\\cos\\!\\left(\\dfrac{\\pi r}{2R}\\right)\\right]` : lin ? `E_r = \\dfrac{q_{enc}}{4\\pi\\varepsilon_0 r^2} = \\dfrac{Q\\,r^2}{4\\pi\\varepsilon_0 R^4} = \\dfrac{kQ\\,r^2}{R^4}` : `E_r = \\dfrac{q_{enc}}{4\\pi\\varepsilon_0 r^2} = \\dfrac{Q\\,r}{4\\pi\\varepsilon_0 R^3} = \\dfrac{kQ\\,r}{R^3}`)
    : `E_r = \\dfrac{q_{enc}}{4\\pi\\varepsilon_0 r^2} = \\dfrac{Q}{4\\pi\\varepsilon_0 r^2} = \\dfrac{kQ}{r^2}`;
  const numeric = `E_r = \\dfrac{${sciAll(q, 3)}\\ \\text{C}}{4\\pi\\,(${EPS_TEX}\\ \\text{C}^2/\\text{N}\\!\\cdot\\!\\text{m}^2)\\,(${texNum(rm, 4)}\\ \\text{m})^2} = ${sci(E)}\\ \\text{N/C}`;

  const dirText = E === 0 ? 'E = 0' : E > 0 ? 'hacia afuera (+r̂)' : 'hacia adentro (−r̂)';

  return (
    <section className="sheet equations" aria-labelledby="gEqTitle">
      <div className="sheet-head">
        <h2 id="gEqTitle">Ley de Gauss paso a paso</h2>
        <span className="pill">r = {nf(r, 1)} cm · {reg === 'in' ? 'dentro (r < R)' : reg === 'out' ? 'fuera (r > R)' : 'sobre la superficie (r = R)'}</span>
      </div>

      <div className="eq-step">
        <span className="step-label">1 · Simetría esférica: se elige una superficie gaussiana esférica de radio r</span>
        <div className="eq-lines">
          <Tex block tex={`\\mathbf{E} = E_r(r)\\,\\hat{\\mathbf{r}}, \\quad d\\mathbf{A} = dA\\,\\hat{\\mathbf{r}} \\;\\Longrightarrow\\; \\mathbf{E}\\cdot d\\mathbf{A} = E_r\\,dA`} />
          <Tex block tex={`\\Phi_E = \\oint \\mathbf{E}\\cdot d\\mathbf{A} = E_r \\oint dA = E_r\\,(4\\pi r^2)`} />
        </div>
        <p className="hint">E_r tiene el mismo valor en todos los puntos de la superficie y es perpendicular a ella, por eso sale de la integral.</p>
      </div>

      <div className="eq-step">
        <span className="step-label">2 · Ley de Gauss</span>
        <Tex block tex={`\\Phi_E = \\dfrac{q_{enc}}{\\varepsilon_0} \\;\\Longrightarrow\\; E_r\\,(4\\pi r^2) = \\dfrac{q_{enc}}{\\varepsilon_0} \\;\\Longrightarrow\\; E_r = \\dfrac{q_{enc}}{4\\pi\\varepsilon_0\\, r^2}`} />
      </div>

      <div className="eq-step">
        <span className="step-label">3 · Carga encerrada q<sub>enc</sub> ({inside ? 'solo la parte de la esfera que cabe dentro de r' : 'toda la carga de la esfera'})</span>
        <div className="eq-lines">{qLines.map((t, i) => <Tex key={i} block tex={t} />)}</div>
      </div>

      <div className="eq-step">
        <span className="step-label">4 · Campo eléctrico a la distancia r</span>
        <div className="eq-lines">
          <Tex block tex={closed} />
          <Tex block tex={numeric} />
        </div>
      </div>

      <div className="eq-step result">
        <span className="step-label">Resultado</span>
        <Tex block tex={`E_r = ${sci(E)}\\ \\text{N/C} \\quad (\\text{${dirText}})`} />
        <Tex block tex={`\\Phi_E = \\dfrac{q_{enc}}{\\varepsilon_0} = ${sci(Phi)}\\ \\text{N}\\!\\cdot\\!\\text{m}^2/\\text{C}`} />
      </div>

      {reg === 'out' && (
        <div className="callout good-callout">
          <b>Fuera de la esfera</b>
          <span>El campo es el de una carga puntual Q en el centro: kQ/r² = ({nf(K / 1e9, 2)}×10⁹)({nf(Q, 2)}×10⁻⁹)/({nf(rm, 4)})² = <b className="num">{nf(K * Qc / (rm * rm), 1)} N/C</b>. Para una distribución con simetría esférica, la forma de la distribución no importa afuera.</span>
        </div>
      )}
      {reg === 'in' && (
        <div className="callout">
          <b>Dentro de la esfera (aislante)</b>
          <span>Como la carga está repartida en todo el volumen, el campo dentro <b>no es cero</b> (en un conductor sí lo sería). Solo cuenta la carga encerrada; la que está a mayor radio no aporta campo neto.</span>
        </div>
      )}
      <div className="check good">
        ✓ En r = R el campo es continuo: E(R) = kQ/R² = {nf(ER, 1)} N/C. La magnitud |E| es máxima en la superficie; no hay carga superficial, por eso no hay salto.
      </div>
    </section>
  );
}