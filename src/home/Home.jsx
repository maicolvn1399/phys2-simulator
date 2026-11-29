import { useEffect, useMemo, useRef, useState } from 'react';
import FieldCanvas from '../ampere-law-sim/components/FieldCanvas.jsx';
import BiotCanvas from '../magnetic-field-sim/BiotCanvas.jsx';
import CircuitCanvas from '../circuit-sim/CircuitCanvas.jsx';
import GaussCanvas from '../gauss-law-sim/GaussCanvas.jsx';
import { G_PRESETS } from '../gauss-law-sim/presets.js';
import InductionCanvas from '../induction-sim/InductionCanvas.jsx';
import { I_PRESETS, fullP } from '../induction-sim/presets.js';
import { model } from '../induction-sim/physics.js';
import { PRESETS, clone } from '../ampere-law-sim/presets.js';
import { BS_PRESETS, withIds } from '../magnetic-field-sim/presets.js';
import { C_PRESETS, withNames } from '../circuit-sim/presets.js';
import { analyze } from '../circuit-sim/model.js';
import { useThemeTokens } from '../shared/useThemeTokens.js';

const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// en pantallas táctiles no hay hover: las vistas previas se animan solas
const noHover = typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches;
const noop = () => {};
const BASE_W = 600, BASE_H = 400;   // tamaño "real" del lienzo; se escala para caber en la tarjeta

/* ---------- vistas previas: los mismos lienzos de cada simulación, con su ejemplo inicial ---------- */
function AmperePreview({ on, tokens }) {
  const p = PRESETS.cuadrado;
  const wires = useMemo(() => clone(p.wires), [p]);
  const probe = useMemo(() => clone(p.probe), [p]);
  return <FieldCanvas view={p.view || 0.2} wires={wires} probe={probe} sel={0} tokens={tokens} snap animate={on}
    layers={{ arrows: true, lines: true, ampere: true, parts: true }}
    onSelect={noop} onWireMove={noop} onWireToggle={noop} onProbeMove={noop} />;
}

function BiotPreview({ on, tokens }) {
  const p = BS_PRESETS.examen;
  const elements = useMemo(() => withIds(p.elements), [p]);
  const aLen = useMemo(() => {
    for (const el of elements) {
      if (el.type === 'arc') return el.R;
      if (el.type === 'seg' && !el.infA && !el.infB) return Math.hypot(el.bx - el.ax, el.by - el.ay);
    }
    return 0.05;
  }, [elements]);
  const sel = elements.length ? elements[Math.min(p.focus || 0, elements.length - 1)].id : null;
  return <BiotCanvas elements={elements} probe={p.probe} I={p.I} sel={sel} tool="pick" snap animate={on}
    view={p.view} tokens={tokens} layers={{ map: true, geo: true, sweep: true }} labelMode="sym" aLen={aLen}
    onSelect={noop} onChange={noop} onCreate={noop} onProbe={noop} onDelete={noop} />;
}

function CircuitPreview({ on, tokens }) {
  const comps = useMemo(() => withNames(C_PRESETS.mixto.comps), []);
  const an = useMemo(() => analyze(comps), [comps]);
  const N = an.req ? an.req.steps.length : 0;
  const [step, setStep] = useState(0);
  // al pasar el mouse: corriente circulando, luego la reducción a R_eq (se contrae) y de vuelta (se expande)
  useEffect(() => {
    if (!on) { setStep(0); return; }
    const seq = [0, 0, ...Array.from({ length: N }, (_, i) => i + 1), N, ...Array.from({ length: N }, (_, i) => N - 1 - i)];
    let i = 0;
    const id = setInterval(() => { i = (i + 1) % seq.length; setStep(seq[i]); }, 1300);
    return () => clearInterval(id);
  }, [on, N]);
  return <CircuitCanvas comps={comps} an={an} tool="pick" sel={null} mode="req" reqStep={step}
    showResults showFlow animate={on} tokens={tokens} onCreate={noop} onSelect={noop} onDelete={noop} />;
}

function GaussPreview({ on, tokens }) {
  const p = G_PRESETS.dentro;
  const [r, setR] = useState(p.r);
  // al pasar el mouse: la superficie gaussiana crece de adentro hacia afuera de la esfera y vuelve,
  // así se ve cómo cambian la carga encerrada y el campo E con r
  useEffect(() => {
    if (!on) { setR(p.r); return undefined; }
    const lo = 0.15 * p.R, hi = 1.85 * p.R, period = 7;   // s por ida y vuelta
    let raf, t0 = 0;
    // arranca desde el radio actual (fase en la que r = p.r)
    const ph0 = Math.acos(1 - 2 * (p.r - lo) / (hi - lo));
    const frame = ts => {
      if (!t0) t0 = ts;
      const ph = ph0 + 2 * Math.PI * ((ts - t0) / 1000) / period;
      setR(lo + (hi - lo) * (1 - Math.cos(ph)) / 2);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on, p]);
  return <GaussCanvas Q={p.Q} R={p.R} r={r} dist={p.dist} tokens={tokens} animate={on}
    layers={{ vec: true, enc: true, dots: true }} onRadius={noop} />;
}

function InductionPreview({ on, tokens }) {
  const p = useMemo(() => fullP('generador'), []);
  const T = useMemo(() => model(I_PRESETS.generador.mode, p).T, [p]);
  const [t, setT] = useState(0.3);
  // al pasar el mouse: la espira gira y la corriente inducida circula
  useEffect(() => {
    if (!on) { setT(0.3); return undefined; }
    let raf, last = 0;
    const frame = ts => { const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; setT(v => (v + dt * 0.6) % T); raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on, T]);
  return <InductionCanvas mode={I_PRESETS.generador.mode} p={p} t={t} tokens={tokens} animate={on} />;
}

const CARDS = [
  ['ampere', 'Ley de Ampère', 'Permite colocar alambres con corriente y un punto P, cada alambre aporta su campo por la ley de Ampère y en P se suman como vectores, se incluye un paso a paso.', AmperePreview],
  ['biot-savart', 'Biot–Savart', 'Permite simular y dibujar alambres rectos, inclinados y arcos, se permite colocar un P y obtener Campo Magnetico calculado en el punto P, se incluye un con un paso a paso, con respuestas simbólicas y numéricas.', BiotPreview],
  ['circuitos', 'Circuitos', 'Circuitos electricos con resistencias y una fuente ε, permite ver su reducción a R_eq y soluciones con leyes de Kirchhoff por mallas o por nodos.', CircuitPreview],
  ['gauss', 'Ley de Gauss', 'Esfera aislante con carga en todo su volumen: se elige el radio de la superficie gaussiana y se ve la carga encerrada, el flujo y el campo E dentro y fuera, con el paso a paso y gráficas de E(r) y q_enc(r).', GaussPreview],
  ['induccion', 'Inducción electromagnética', 'Ley de Faraday y ley de Lenz: espira en un campo B(t), barra deslizante sobre rieles y espira giratoria (generador). Se ve la fem y la corriente inducidas, su sentido y las gráficas de Φ(t) y ε(t) con el paso a paso.', InductionPreview],
];

function Scaled({ children }) {
  const ref = useRef(null);
  const [k, setK] = useState(0.5);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / BASE_W));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="home-preview" ref={ref} aria-hidden="true">
      <div className="home-preview-in" style={{ width: BASE_W, height: BASE_H, transform: `scale(${k})` }}>{children}</div>
    </div>
  );
}

function Card({ id, name, desc, Preview, onGo, tokens, n }) {
  const [hover, setHover] = useState(false);
  const on = (hover || noHover) && !reduceMotion;
  return (
    <a className="home-card" href={`#${id}`} onClick={e => { e.preventDefault(); onGo(id); }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <Scaled><Preview on={on} tokens={tokens} /></Scaled>
      <div className="home-card-body">
        <span className="home-num">#{String(n).padStart(2, '0')}</span>
        <h2>{name}</h2>
        <p>{desc}</p>
        <span className="home-go">abrir →</span>
      </div>
    </a>
  );
}

/** Página principal: tarjetas de las simulaciones; al pasar el mouse se anima su lienzo real. */
export default function Home({ onGo }) {
  const tokens = useThemeTokens();
  return (
    <div className="wrap">
      <header>
        <div className="eyebrow">Simulaciones</div>
        <h1>Física II, <em>simulaciones con paso a paso</em></h1>
        <p className="lead">Herramientas interactivas para resolver ejercicios: se dibuja el problema y se ven las ecuaciones paso a paso. Pasa el mouse por una tarjeta para ver un preview de cada simulación.</p>
      </header>
      <div className="home-grid">
        {CARDS.map(([id, name, desc, Preview], i) => <Card key={id} n={i + 1} id={id} name={name} desc={desc} Preview={Preview} onGo={onGo} tokens={tokens} />)}
      </div>
    </div>
  );
}