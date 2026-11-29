import { useMemo, useReducer, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import CircuitCanvas from './CircuitCanvas.jsx';
import { uName } from './names.js';
import CircuitEquations from './CircuitEquations.jsx';
import NumField from '../shared/NumField.jsx';
import { C_PRESETS, C_GROUPS, withNames, renameAll, newCid } from './presets.js';
import { analyze } from './model.js';
import { useThemeTokens } from '../shared/useThemeTokens.js';
import { nf, engText } from '../shared/format.js';
import Tour, { q, qUp, panelTitled } from '../shared/Tour.jsx';

/** Recorrido guiado: qué es cada parte de la página. */
const TOUR = [
  { el: q('.palette'), title: 'Herramientas', text: 'Dibuje cables, resistencias y fuentes ε arrastrando entre puntos de la cuadrícula. Con Seleccionar elige un elemento; con Eliminar lo borra.' },
  { el: q('.draw-area .stage'), title: 'El circuito', text: 'Al seleccionar una resistencia o una fuente, su corriente, voltaje y potencia aparecen en la esquina superior izquierda.' },
  { el: q('.stage-card .toolbar .seg'), title: 'Qué mostrar', text: 'Resistencia equivalente: el circuito se reduce paso a paso en serie y paralelo. Kirchhoff: se dibujan las corrientes de malla o de rama.' },
  { el: q('.stage-card .toolbar .layers'), title: 'Flujo de corriente', text: 'Muestre el movimiento de las cargas por el circuito y pause o reanude la animación.' },
  { el: qUp('#cPreset'), title: 'Circuitos de ejemplo', text: 'Casos básicos, ejercicios del curso y circuitos de exámenes anteriores, agrupados.' },
  { el: panelTitled('Elemento seleccionado'), title: 'Elemento seleccionado', text: 'Aquí cambia el valor de la resistencia o la fuente elegida, o invierte la fuente.' },
  { el: panelTitled('Resumen'), title: 'Resumen', text: 'Los resultados principales del circuito completo.' },
  { el: q('.sheet.equations'), title: 'Solución', text: 'La reducción a R_eq paso a paso (◀ ▶), las leyes de Kirchhoff por mallas o por ramas y la tabla de corrientes, voltajes y potencias.' },
];

const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
const TOOLS = [
  ['pick', 'Seleccionar', <path key="p" {...S} d="M6 4l12 7-5.5 1.5L10 18z" />, 'Toca un elemento para ver y cambiar su valor.'],
  ['erase', 'Eliminar', <path key="e" {...S} d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />, 'Toca un elemento para borrarlo.'],
  ['W', 'Cable', <path key="w" {...S} d="M3 12h18" />, 'Presiona en un punto de la cuadrícula y arrastra hasta otro punto: horizontal, vertical o inclinado.'],
  ['R', 'Resistencia', <path key="r" {...S} d="M2 12h4l2-4 3 8 3-8 3 8 2-4h3" />, 'Arrastra entre dos puntos: la resistencia queda en el centro del tramo (10 Ω; cámbiala al seleccionarla).'],
  ['E', 'Fuente ε', <g key="b"><path {...S} d="M2 12h8M14 12h8" /><path {...S} d="M10 6v12" /><path {...S} strokeWidth="3" d="M14 9v6" /></g>, 'Arrastra del terminal − al +: el + queda donde sueltas. Puede haber varias fuentes (ε₁, ε₂…).'],
];

function fromPreset(key) {
  const p = C_PRESETS[key];
  return { presetKey: key, comps: withNames(p.comps), sel: null, tool: p.comps.length ? 'pick' : 'W', dirty: false };
}
function reducer(s, a) {
  const edit = patch => ({ ...s, ...patch, dirty: true });
  switch (a.type) {
    case 'preset': return fromPreset(a.key);
    case 'tool': return { ...s, tool: a.tool };
    case 'select': return { ...s, sel: a.id };
    case 'create': {
      const c = { ...a.c, id: newCid(), value: a.c.type === 'R' ? 10 : a.c.type === 'E' ? 12 : 0, name: a.c.type === 'E' ? 'ε' : '' };
      const comps = renameAll([...s.comps, c]);
      return edit({ comps, sel: c.type === 'W' ? s.sel : c.id });
    }
    case 'change': return edit({ comps: s.comps.map(c => (c.id === a.id ? { ...c, ...a.patch } : c)) });
    case 'flip': return edit({ comps: s.comps.map(c => (c.id === a.id ? { ...c, a: c.b, b: c.a } : c)) });
    case 'delete': return edit({ comps: renameAll(s.comps.filter(c => c.id !== a.id)), sel: s.sel === a.id ? null : s.sel });
    case 'clear': return edit({ comps: [], sel: null, tool: 'W' });
    default: return s;
  }
}

export default function CircuitApp() {
  const [st, dispatch] = useReducer(reducer, 'mixto', fromPreset);
  const [mode, setMode] = useState('req');
  const [kMethod, setKMethod] = useState('mesh');
  const [reqStep, setReqStep] = useState(0);
  const [showFlow, setShowFlow] = useState(true);
  const [animate, setAnimate] = useState(!reduceMotion);
  const tokens = useThemeTokens();
  const an = useMemo(() => analyze(st.comps), [st.comps]);
  useEffect(() => { setReqStep(0); }, [st.comps]);
  const preset = C_PRESETS[st.presetKey];
  const selC = st.comps.find(c => c.id === st.sel);
  const tool = TOOLS.find(t => t[0] === st.tool);
  const canvasMode = mode === 'req' ? 'req' : kMethod;
  // durante la reducción a R_eq el dibujo es solo de lectura: las resistencias ya combinadas no existen en ese paso,
  // así que no se pueden seleccionar, borrar ni dibujar encima (para editar se vuelve al paso 0)
  const locked = mode === 'req' && reqStep > 0;
  useEffect(() => { if (locked) dispatch({ type: 'select', id: null }); }, [locked]);

  return (
    <div className="wrap">
      <header>
        <div className="eyebrow">Física II · Circuitos de corriente directa</div>
        <h1>Resistencia equivalente y leyes de Kirchhoff</h1>
        <p className="lead">Dibuja el circuito con cables, resistencias y fuentes ε. Con una sola fuente, mira cómo se reduce a la resistencia equivalente que ve la fuente, y resuélvelo con las leyes de Kirchhoff (por mallas o por ramas), con las ecuaciones paso a paso.</p>
        <Tour id="circuitos" steps={TOUR} />
      </header>

      <div className="lab">
        <div className="stage-card">
          <div className="toolbar">
            <div className="seg" role="group" aria-label="Qué mostrar en el dibujo">
              <button type="button" aria-pressed={mode === 'req'} onClick={() => setMode('req')}>Resistencia equivalente</button>
              <button type="button" aria-pressed={mode === 'k'} onClick={() => setMode('k')}>Kirchhoff ({kMethod === 'mesh' ? 'mallas' : 'ramas'})</button>
            </div>
            <div className="layers">
              <label><input type="checkbox" checked={showFlow} onChange={e => setShowFlow(e.target.checked)} /> Flujo de corriente</label>
              <button type="button" className="btn small" onClick={() => setAnimate(a => !a)}>{animate ? '❚❚ Pausar' : '▶ Animar'}</button>
            </div>
          </div>
          <div className="draw-area">
            <div className="palette" role="toolbar" aria-label="Herramientas">
              <div className="pal-group">
                <span className="pal-title">Circuito</span>
                {TOOLS.map(([k, name, icon, help]) => (
                  <button key={k} type="button" className="pal-btn" aria-pressed={st.tool === k} title={help}
                    disabled={locked} onClick={() => dispatch({ type: 'tool', tool: k })}>
                    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{icon}</svg>
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            </div>
            <CircuitCanvas comps={st.comps} an={an} tool={st.tool} sel={st.sel} mode={canvasMode} reqStep={reqStep} locked={locked}
              showFlow={showFlow} animate={animate} tokens={tokens}
              onCreate={c => dispatch({ type: 'create', c })} onSelect={id => dispatch({ type: 'select', id })} onDelete={id => dispatch({ type: 'delete', id })} />
          </div>
          <div className="legend tool-hint-bar">
            {locked
              ? <span className="tool-hint"><b>Reducción en curso (paso {reqStep}):</b> el dibujo no se puede editar. Vuelve al paso 0 con ◀ para seleccionar, borrar o dibujar.</span>
              : <span className="tool-hint"><b>{tool[1]}:</b> {tool[3]}</span>}
          </div>
        </div>

        <aside>
          <div className="panel">
            <label htmlFor="cPreset"><h3>Circuito</h3></label>
            <select id="cPreset" value={st.presetKey} onChange={e => dispatch({ type: 'preset', key: e.target.value })}>
              {C_GROUPS.map(([g, label]) => {
                const items = Object.entries(C_PRESETS).filter(([, p]) => p.group === g);
                return items.length ? (
                  <optgroup key={g} label={label}>
                    {items.map(([k, p]) => <option key={k} value={k}>{p.name}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
            <p className="hint">{preset.note}{st.dirty ? ' (modificado)' : ''}</p>
            <button type="button" className="btn small" disabled={locked} onClick={() => dispatch({ type: 'clear' })}>Borrar todo</button>
          </div>

          <div className="panel">
            <h3>Elemento seleccionado</h3>
            <AnimatePresence mode="wait" initial={false}>
              {selC && selC.type !== 'W' ? (
                <motion.div key={selC.id} className="editor" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <div className="row"><span>{selC.type === 'R' ? `Resistencia ${uName(selC.name)}` : `Fuente ${uName(selC.name)}`}</span></div>
                  <div className="coords">
                    <NumField id={`cv${selC.id}`} label={uName(selC.name) || (selC.type === 'R' ? 'R' : 'ε')} unit={selC.type === 'R' ? 'Ω' : 'V'} value={selC.value} min={selC.type === 'R' ? 0.1 : 0.1} max={1000000} d={2}
                      onCommit={v => dispatch({ type: 'change', id: selC.id, patch: { value: v } })} />
                  </div>
                  <div className="btn-row">
                    {selC.type === 'E' && <button type="button" className="btn" onClick={() => dispatch({ type: 'flip', id: selC.id })}>⇄ Invertir polaridad</button>}
                    <button type="button" className="btn danger" onClick={() => dispatch({ type: 'delete', id: selC.id })}>Eliminar</button>
                  </div>
                </motion.div>
              ) : <motion.p key="none" className="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Usa “Seleccionar” y toca una resistencia o la fuente: sus datos (I, V y P) aparecen en la esquina del dibujo y aquí puedes cambiar su valor.</motion.p>}
            </AnimatePresence>
          </div>

          <div className="panel">
            <h3>Resumen</h3>
            {an.ok ? <>
              {an.source ? <>
                <div className="row"><span>R<sub>eq</sub> vista por ε</span><b className="num">{engText(an.source.value / an.Itotal, 'Ω')}</b></div>
                <div className="row"><span>Corriente de la fuente</span><b className="num">{engText(an.Itotal, 'A')}</b></div>
                <div className="row"><span>Potencia entregada</span><b className="num">{engText(an.source.value * an.Itotal, 'W')}</b></div>
              </> : an.sources.map(e => (
                <div className="row" key={e.id}><span>Corriente por {uName(e.name)}</span><b className="num">{engText(e.I, 'A')}</b></div>
              ))}
              <div className="row"><span>Mallas · ramas</span><b className="num">{an.meshes.length} · {an.branch.branches.length}</b></div>
              {!an.req.ok && !an.req.multi && <p className="hint">No se reduce solo con serie/paralelo: R_eq sale de ε/I con Kirchhoff.</p>}
            </> : an.msgs.map((m, i) => <p key={i} className="hint">{m}</p>)}
          </div>
        </aside>
      </div>

      <div className="results stack">
        <CircuitEquations an={an} kMethod={kMethod} setKMethod={m => { setKMethod(m); setMode('k'); }} reqStep={reqStep} setReqStep={v => { setReqStep(v); setMode('req'); }} />
      </div>
    </div>
  );
}