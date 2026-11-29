import Tex from '../shared/Tex.jsx';
import { texNum, texSci, nf } from '../shared/format.js';
import { eng } from '../shared/units.js';
import { lenz, BAR_X0, wireSym } from './physics.js';

const U = { Wb: '\\text{Wb}', V: '\\text{V}' };

/** Ley de Faraday paso a paso con los valores del instante t; Lenz decide el sentido de la corriente. */
export default function InductionEquations({ m, p, t }) {
  // en los cruces por cero el redondeo deja restos como 10⁻²³: se escriben como 0
  const zero = (v, ref) => (Math.abs(v) < 1e-9 * (ref || 1) ? 0 : v);
  const mode = m.mode, emf = zero(m.emf(t), m.stats.emfAbs), phi = zero(m.phi(t), m.stats.phiAbs), I = emf / p.Rc, ln = lenz(m, t);
  const dPhi = -emf;                                    // dΦ/dt
  // texSci escribe 0 por debajo de 1e-14; aquí hay valores reales más pequeños (p. ej. P ≈ 10⁻¹⁵ W en el caso del cable)
  // y con exponente 0 se escribe el número sin «× 10⁰»
  const sci = v => (v === 0 ? '0'
    : Math.abs(v) >= 1e-14 ? texSci(v, 2).replace(/\\times 10\^\{0\}$/, '')
    : texSci(v * 1e20, 2).replace(/10\^\{(-?\d+)\}/, (_, e) => `10^{${Number(e) - 20}}`));
  const N = m.N;
  let s1, s2, check = null, note1 = null;

  if (mode === 'field') {
    const A = m.A(), B = m.B(t);
    const Atex = `A = \\pi r^2 = \\pi\\,(${texNum(p.r / 100, 3)}\\ \\text{m})^2 = ${sci(A)}\\ \\text{m}^2`;
    if (p.shape === 'seno') {
      const w = 2 * Math.PI * p.f;
      s1 = [
        `\\Phi_B = N\\,B_z\\,A\\,\\cos 0^\\circ = N\\,A\\,B_m \\sin(2\\pi f t)`,
        Atex,
        `B_z(t) = B_m\\sin(2\\pi f t) = ${texNum(p.Bm, 2)}\\,\\sin(2\\pi\\cdot ${texNum(p.f, 2)}\\cdot ${texNum(t, 2)}) = ${texNum(B, 3)}\\ \\text{T}`,
        `\\Phi_B = (${N})(${sci(A)})(${texNum(B, 3)}) = ${sci(phi)}\\ ${U.Wb}`,
      ];
      s2 = [
        `\\varepsilon = -\\dfrac{d\\Phi_B}{dt} = -N\\,A\\,B_m\\,(2\\pi f)\\cos(2\\pi f t)`,
        `\\varepsilon = -(${N})(${sci(A)})(${texNum(p.Bm, 2)})(${texNum(w, 3)}\\ \\text{s}^{-1})\\cos(${texNum(w * t, 3)}) = ${sci(emf)}\\ ${U.V}`,
      ];
    } else {
      s1 = [
        `\\Phi_B = N\\,B_z\\,A\\,\\cos 0^\\circ = N\\,A\\,(B_0 + \\beta t)`,
        Atex,
        `B_z(t) = B_0 + \\beta t = ${texNum(p.B0, 2)} + (${texNum(p.beta, 2)})(${texNum(t, 2)}) = ${texNum(B, 3)}\\ \\text{T}`,
        `\\Phi_B = (${N})(${sci(A)})(${texNum(B, 3)}) = ${sci(phi)}\\ ${U.Wb}`,
      ];
      s2 = [
        `\\varepsilon = -\\dfrac{d\\Phi_B}{dt} = -N\\,A\\,\\dfrac{dB_z}{dt} = -N\\,A\\,\\beta`,
        `\\varepsilon = -(${N})(${sci(A)})(${texNum(p.beta, 2)}\\ \\text{T/s}) = ${sci(emf)}\\ ${U.V}`,
      ];
    }
  } else if (mode === 'bar' && m.lin) {
    const x = m.x(t), C = m.C, Bb = m.Bat(x);
    s1 = [
      `B_z(x) = C\\,x, \\qquad x(t) = v\\,t, \\qquad d\\Phi_B = B_z\\,dA = C\\,x'\\,L\\,dx'`,
      `\\Phi_B = \\int_0^{x} C\\,x'\\,L\\,dx' = \\dfrac{C\\,L\\,x^2}{2} = \\dfrac{C\\,L\\,v^2\\,t^2}{2}`,
      `x = (${texNum(m.v, 3)}\\ \\text{m/s})(${texNum(t, 2)}\\ \\text{s}) = ${texNum(x, 3)}\\ \\text{m}`,
      `\\Phi_B = \\dfrac{(${texNum(C, 2)}\\ \\text{T/m})(${texNum(m.L, 2)}\\ \\text{m})(${texNum(x, 3)}\\ \\text{m})^2}{2} = ${sci(phi)}\\ ${U.Wb}`,
    ];
    s2 = [
      `\\varepsilon = -\\dfrac{d\\Phi_B}{dt} = -C\\,L\\,v^2\\,t \\qquad (= -B_z(x)\\,L\\,v\\text{, con } B_z \\text{ en la barra})`,
      `\\varepsilon = -(${texNum(C, 2)})(${texNum(m.L, 2)})(${texNum(m.v, 3)})^2(${texNum(t, 2)}) = ${sci(emf)}\\ ${U.V}`,
    ];
    if (m.v > 0 && x > 0) {
      const F = Math.abs(I) * m.L * Math.abs(Bb), Pj = emf * emf / p.Rc, Pm = F * m.v;
      check = (
        <div className="check good">
          ✓ Energía: con B = {eng(Math.abs(Bb), 'T')} en la barra, la fuerza externa que mantiene v constante es F = I L B = {eng(F, 'N')}; la potencia mecánica F·v = {eng(Pm, 'W')} es igual a la que se disipa en R, ε²/R = {eng(Pj, 'W')}.
        </div>
      );
    }
  } else if (mode === 'bar') {
    const Bz = m.B(t), x = m.x(t), A = m.A(t);
    s1 = [
      `\\Phi_B = B_z\\,A = B_z\\,L\\,x(t), \\qquad x(t) = x_0 + v\\,t`,
      `x = ${texNum(BAR_X0, 2)} + (${texNum(m.v, 3)}\\ \\text{m/s})(${texNum(t, 2)}\\ \\text{s}) = ${texNum(x, 3)}\\ \\text{m}, \\qquad A = L\\,x = (${texNum(m.L, 2)})(${texNum(x, 3)}) = ${sci(A)}\\ \\text{m}^2`,
      `\\Phi_B = (${texNum(Bz, 2)}\\ \\text{T})(${sci(A)}\\ \\text{m}^2) = ${sci(phi)}\\ ${U.Wb}`,
    ];
    s2 = [
      `\\varepsilon = -\\dfrac{d\\Phi_B}{dt} = -B_z\\,L\\,\\dfrac{dx}{dt} = -B_z\\,L\\,v`,
      `\\varepsilon = -(${texNum(Bz, 2)}\\ \\text{T})(${texNum(m.L, 2)}\\ \\text{m})(${texNum(m.v, 3)}\\ \\text{m/s}) = ${sci(emf)}\\ ${U.V}`,
    ];
    if (m.v > 0) {
      const F = Math.abs(I) * m.L * p.Bu, Pj = emf * emf / p.Rc, Pm = F * m.v;
      check = (
        <div className="check good">
          ✓ Energía: la fuerza externa que mantiene v constante es F = I L B = {eng(F, 'N')}; la potencia mecánica F·v = {eng(Pm, 'W')} es igual a la que se disipa en R, ε²/R = {eng(Pj, 'W')}.
        </div>
      );
    }
  } else if (mode === 'wire') {
    const i = m.i(t), wt = m.w * t, L = Math.log((m.l + m.H) / m.l), S = wireSym(p);
    const Is = S.I, len = S.len, wd = S.w, d = S.d, neg = m.sg < 0 ? '-' : '';
    const lnS = `\\ln\\!\\left(\\dfrac{${d}+${wd}}{${d}}\\right)`;
    s1 = [
      `B(r) = \\dfrac{\\mu_0\\, ${Is}(t)}{2\\pi r}, \\qquad d\\Phi_B = B_z\\,dA = ${m.sg < 0 ? '-B' : 'B'}\\,${len}\\,dr`,
      `\\Phi_B = ${neg}\\int_{${d}}^{${d}+${wd}} \\dfrac{\\mu_0\\, ${Is}(t)}{2\\pi r}\\,${len}\\,dr = ${neg}\\dfrac{\\mu_0\\, ${len}\\, ${Is}(t)}{2\\pi}\\,${lnS}`,
      `\\Phi_B(t) = ${neg}\\dfrac{\\mu_0\\, ${len}\\, ${Is}_0}{2\\pi}\\,${lnS}\\sin(\\omega t)`,
      `${lnS} = \\ln\\!\\left(\\dfrac{${texNum(m.l + m.H, 4)}\\ \\text{m}}{${texNum(m.l, 4)}\\ \\text{m}}\\right) = ${texNum(L, 4)}`,
      `${Is}(t) = ${Is}_0\\sin(\\omega t) = (${texNum(m.i0, 2)})\\sin\\big((${texNum(m.w, 3)})(${texNum(t, 2)})\\big) = ${texNum(i, 3)}\\ \\text{A}`,
      `\\Phi_B = ${neg}\\dfrac{(4\\pi\\times 10^{-7})(${texNum(m.a, 3)})(${texNum(i, 3)})}{2\\pi}\\,(${texNum(L, 4)}) = ${sci(phi)}\\ ${U.Wb}`,
    ];
    const eSign = m.sg < 0 ? '' : '-';
    s2 = [
      `\\varepsilon = -\\dfrac{d\\Phi_B}{dt} = ${eSign}\\dfrac{\\mu_0\\, ${len}\\, ${Is}_0\\, \\omega}{2\\pi}\\,${lnS}\\cos(\\omega t)`,
      `\\varepsilon = ${eSign}\\dfrac{(4\\pi\\times 10^{-7})(${texNum(m.a, 3)})(${texNum(m.i0, 2)})(${texNum(m.w, 3)})}{2\\pi}\\,(${texNum(L, 4)})\\cos(${texNum(wt, 3)})`,
      `\\varepsilon = ${sci(emf)}\\ ${U.V}`,
    ];
    if (m.sg < 0) note1 = 'A la derecha de un cable con corriente hacia arriba, B entra en la página (⊗); con n̂ = +z eso da el signo menos de Φ.';
  } else {
    const th = m.theta(t);
    s1 = [
      `\\Phi_B = N\\,B\\,A\\cos\\theta, \\qquad \\theta = \\omega t, \\quad A = a\\,b = ${sci(m.A())}\\ \\text{m}^2`,
      `\\theta = (${texNum(p.w, 2)}\\ \\text{rad/s})(${texNum(t, 2)}\\ \\text{s}) = ${texNum(th, 3)}\\ \\text{rad} = ${texNum((th * 180) / Math.PI, 1)}^\\circ`,
      `\\Phi_B = (${N})(${texNum(p.Bu, 2)}\\ \\text{T})(${sci(m.A())})\\cos(${texNum(th, 3)}) = ${sci(phi)}\\ ${U.Wb}`,
    ];
    s2 = [
      `\\varepsilon = -\\dfrac{d\\Phi_B}{dt} = N\\,B\\,A\\,\\omega\\,\\sin\\omega t, \\qquad \\varepsilon_{m\\acute{a}x} = N\\,B\\,A\\,\\omega = ${sci(m.stats.emfAbs)}\\ ${U.V}`,
      `\\varepsilon = (${N})(${texNum(p.Bu, 2)})(${sci(m.A())})(${texNum(p.w, 2)})\\sin(${texNum(th, 3)}) = ${sci(emf)}\\ ${U.V}`,
    ];
  }

  // 3 · Lenz
  const rel = mode === 'rot' ? ' (respecto de n̂, regla de la mano derecha)' : '';
  const trendTxt = ln.trend === 'up' ? 'Φ está aumentando (dΦ/dt > 0)' : ln.trend === 'down' ? 'Φ está disminuyendo (dΦ/dt < 0)' : 'Φ no cambia en este instante (dΦ/dt = 0)';
  let lenzTxt;
  if (ln.dir === 'none') lenzTxt = 'No hay fem ni corriente inducida.';
  else if (mode === 'rot') lenzTxt = `La corriente inducida se opone al cambio: circula en sentido ${ln.dir === 'ccw' ? 'positivo (antihorario visto desde la punta de n̂)' : 'negativo (horario visto desde la punta de n̂)'}.`;
  else lenzTxt = `El campo inducido se opone al cambio de Φ: apunta ${ln.dir === 'ccw' ? 'hacia afuera (⊙)' : 'hacia adentro (⊗)'}, así que la corriente es ${ln.dir === 'ccw' ? 'antihoraria' : 'horaria'}.`;

  return (
    <section className="sheet equations" aria-labelledby="iEqTitle">
      <div className="sheet-head">
        <h2 id="iEqTitle">Ley de Faraday paso a paso</h2>
        <span className="pill">t = {nf(t, 2)} s</span>
      </div>

      <div className="eq-step">
        <span className="step-label">1 · Flujo magnético a través de la espira{mode === 'bar' ? ' (el circuito formado por los rieles y la barra)' : ''}</span>
        <div className="eq-lines">{s1.map((x, i) => <Tex key={i} block tex={x} />)}</div>
        <p className="hint">Se toma n̂ = +z (hacia afuera de la página): Φ y ε son positivos o negativos respecto de ese sentido.{note1 ? ` ${note1}` : ''}</p>
      </div>

      <div className="eq-step">
        <span className="step-label">2 · Ley de Faraday: ε = −dΦ/dt</span>
        <div className="eq-lines">{s2.map((x, i) => <Tex key={i} block tex={x} />)}</div>
      </div>

      <div className="eq-step">
        <span className="step-label">3 · Ley de Lenz: sentido de la corriente inducida{rel}</span>
        <p>{trendTxt}.</p>
        <p>{lenzTxt}</p>
        <p className="hint">Con esta convención ε &gt; 0 es antihoraria y ε &lt; 0 es horaria: el signo menos de Faraday ya contiene a Lenz.</p>
      </div>

      <div className="eq-step">
        <span className="step-label">4 · Corriente y potencia en el circuito (resistencia R = {nf(p.Rc, 1)} Ω)</span>
        <div className="eq-lines">
          <Tex block tex={`I = \\dfrac{\\varepsilon}{R} = \\dfrac{${sci(emf)}\\ ${U.V}}{${texNum(p.Rc, 1)}\\ \\Omega} = ${sci(I)}\\ \\text{A}`} />
          <Tex block tex={`P = \\dfrac{\\varepsilon^2}{R} = I^2 R = ${sci(emf * emf / p.Rc)}\\ \\text{W}`} />
        </div>
      </div>

      <div className="eq-step result">
        <span className="step-label">Resultado en t = {nf(t, 2)} s</span>
        <Tex block tex={`\\varepsilon = ${sci(emf)}\\ ${U.V} \\quad (\\text{${ln.dir === 'none' ? 'sin corriente' : ln.dir === 'ccw' ? 'antihoraria' : 'horaria'}${mode === 'rot' && ln.dir !== 'none' ? ' respecto de } \\hat{n}\\text{' : ''}})`} />
      </div>
      {check}
    </section>
  );
}