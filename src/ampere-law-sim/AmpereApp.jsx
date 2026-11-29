import { useCallback, useMemo, useReducer, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import FieldCanvas from './components/FieldCanvas.jsx';
import EquationPanel from './components/EquationPanel.jsx';
import VectorSum from './components/VectorSum.jsx';
import CoordInput from './components/CoordInput.jsx';
import { PRESETS, GROUPS, clone } from './presets.js';
import { contrib, fieldAt } from './physics/field.js';
import { useThemeTokens } from '../shared/useThemeTokens.js';
import { nf, vecText, wlabel, bText, iText, siScale } from '../shared/format.js';
import CurrentInput from '../shared/CurrentInput.jsx';
import Tour, { q, qUp, panelTitled } from '../shared/Tour.jsx';

/** Recorrido guiado: qué es cada parte de la página. */
const TOUR = [
  { el: q('.stage-card .stage'), title: 'El plano', text: 'Arrastre los alambres (⊙ sale, ⊗ entra) y el punto P. Toque un alambre para ver su aporte y sus componentes; toque un espacio vacío para volver a ver solo el campo total.' },
  { el: () => document.querySelectorAll('.stage-card .toolbar .layers')[0], title: 'Capas del dibujo', text: 'Muestre u oculte los vectores B, las líneas de campo, el círculo de Ampère del alambre elegido y las componentes x, y de su aporte.' },
  { el: () => document.querySelectorAll('.stage-card .toolbar .layers')[1], title: 'Zoom, ajuste y animación', text: 'Cambie el acercamiento, ajuste las posiciones a la cuadrícula de 0,5 cm y pause o reanude la animación.' },
  { el: qUp('#preset'), title: 'Escenarios', text: 'Cargue configuraciones listas, como dos alambres paralelos, para empezar desde un caso conocido.' },
  { el: panelTitled('Punto P'), title: 'Punto P', text: 'Escriba la posición exacta de P y mire el valor de |B| total ahí.' },
  { el: panelTitled('Alambres'), title: 'Alambres', text: 'Agregue o quite alambres, cambie su corriente (de µA a kA) y su sentido.' },
  { el: q('.results .sheet'), title: 'Ecuaciones', text: 'La ley de Ampère paso a paso para el alambre elegido, con los valores sustituidos.' },
  { el: () => document.querySelector('#sumTitle')?.closest('.sheet') || null, title: 'Suma vectorial en P', text: 'Cómo se suman los aportes de todos los alambres en P, y una tabla con los datos de cada uno.' },
];

const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function fromPreset(key) {
  const p = PRESETS[key];
  return { presetKey: key, dirty: false, wires: clone(p.wires), probe: clone(p.probe), sel: 0, view: p.view || 0.2 };
}

function reducer(s, a) {
  const edit = patch => ({ ...s, ...patch, dirty: true });
  switch (a.type) {
    case 'preset': return fromPreset(a.key);
    case 'select': return { ...s, sel: a.i };
    case 'view': return { ...s, view: a.v };
    case 'setWire': return edit({ wires: s.wires.map((w, i) => (i === a.i ? { ...w, ...a.patch } : w)) });
    case 'toggleWire': return edit({ wires: s.wires.map((w, i) => (i === a.i ? { ...w, s: -w.s } : w)), sel: a.i });
    case 'probe': return edit({ probe: { ...s.probe, ...a.patch } });
    case 'addWire': {
      if (s.wires.length >= 8) return s;
      const used = new Set(s.wires.map(w => w.name));
      const numeric = s.wires.length > 0 && s.wires.every(w => /^\d+$/.test(w.name));
      const name = numeric ? String([1,2,3,4,5,6,7,8,9].find(k => !used.has(String(k)))) : [...'ABCDEFGHIJKL'].find(c => !used.has(c));
      let best = null;
      for (let k = 0; k < 60; k++) {
        const x = Math.round((Math.random() * 2 - 1) * 30) / 200, y = Math.round((Math.random() * 2 - 1) * 30) / 200;
        const d = Math.min(1, Math.hypot(s.probe.x - x, s.probe.y - y), ...s.wires.map(w => Math.hypot(w.x - x, w.y - y)));
        if (!best || d > best.d) best = { x, y, d };
      }
      return edit({ wires: [...s.wires, { x: best.x, y: best.y, I: 4, s: 1, name }], sel: s.wires.length });
    }
    case 'delWire': return edit({ wires: s.wires.filter((_, i) => i !== a.i), sel: s.sel < 0 ? -1 : Math.max(0, Math.min(s.sel, s.wires.length - 2)) });
    default: return s;
  }
}

export default function App() {
  const [st, dispatch] = useReducer(reducer, 'cuadrado', fromPreset);
  const [animate, setAnimate] = useState(!reduceMotion);
  const [snap, setSnap] = useState(true);
  const [layers, setLayers] = useState({ arrows: true, lines: true, ampere: true, parts: true });
  const tokens = useThemeTokens();

  const { wires, probe, sel } = st;
  const parts = useMemo(() => wires.map(w => ({ ...contrib(w, probe.x, probe.y), name: w.name, s: w.s })), [wires, probe]);
  const total = useMemo(() => fieldAt(wires, probe.x, probe.y), [wires, probe]);
  // a menos de 2 mm de un alambre el modelo no aplica: no se muestra un "total" parcial
  const blockedBy = parts.find(p => p.onWire);
  const blocked = !!blockedBy;
  const tb = siScale([total.bx, total.by, ...parts.filter(q => !q.onWire).flatMap(q => [q.bx, q.by, q.mag])]);   // unidad común de la tabla
  const preset = PRESETS[st.presetKey];
  const w = wires[sel];

  // Solo se avisa cuando P cae en la zona excluida de un alambre (ahí no se evalúa el campo).
  const check = blocked ? { kind: 'warn', text: `P está dentro de la zona excluida (r < 2 mm) del alambre ${wlabel(blockedBy.name)}: el campo total no se evalúa ahí.` } : null;

  const onSelect = useCallback(i => dispatch({ type: 'select', i }), []);
  const onWireMove = useCallback((i, x, y) => dispatch({ type: 'setWire', i, patch: { x, y } }), []);
  const onWireToggle = useCallback(i => dispatch({ type: 'toggleWire', i }), []);
  const onProbeMove = useCallback((x, y) => dispatch({ type: 'probe', patch: { x, y } }), []);
  const setLayer = k => e => setLayers(l => ({ ...l, [k]: e.target.checked }));

  return (
    <div className="wrap">
      <header>
        <div className="eyebrow">Física II · Ley de Ampère y superposición</div>
        <h1>Ley de Ampère</h1>
        <p className="lead">Coloca alambres con corriente y un punto P. Cada alambre aporta un campo que se obtiene con la ley de Ampère; en P esos aportes se suman como vectores. Las ecuaciones de abajo cambian con cada movimiento.</p>
        <Tour id="ampere" steps={TOUR} />
      </header>

      <div className="lab">
        <div className="stage-card">
          <div className="toolbar">
            <div className="layers">
              <label><input type="checkbox" id="lyArrows" checked={layers.arrows} onChange={setLayer('arrows')} /> Vectores B</label>
              <label><input type="checkbox" id="lyLines" checked={layers.lines} onChange={setLayer('lines')} /> Líneas de campo</label>
              <label><input type="checkbox" id="lyAmpere" checked={layers.ampere} onChange={setLayer('ampere')} /> Círculo de Ampère</label>
              <label><input type="checkbox" id="lyParts" checked={layers.parts} onChange={setLayer('parts')} /> Componentes x, y</label>
            </div>
            <div className="layers">
              <div className="mini-seg" role="group" aria-label="Zoom">
                {[[0.2, '±20 cm'], [0.1, '±10 cm']].map(([v, t]) => (
                  <button key={v} type="button" aria-pressed={st.view === v} onClick={() => dispatch({ type: 'view', v })}>{t}</button>
                ))}
              </div>
              <label><input type="checkbox" id="snap" checked={snap} onChange={e => setSnap(e.target.checked)} /> Ajustar a 0,5 cm</label>
              <button type="button" className="btn small" aria-pressed={animate} onClick={() => setAnimate(a => !a)}>{animate ? '❚❚ Pausar' : '▶ Animar'}</button>
            </div>
          </div>

          <FieldCanvas view={st.view} wires={wires} probe={probe} sel={sel} tokens={tokens} layers={layers} snap={snap} animate={animate}
            onSelect={onSelect} onWireMove={onWireMove} onWireToggle={onWireToggle} onProbeMove={onProbeMove} />

          <div className="legend">
            <span><span className="sym out">⊙</span> corriente sale (+z)</span>
            <span><span className="sym in">⊗</span> corriente entra (−z)</span>
            <span><i className="key key-field" /> líneas de campo</span>
            <span><i className="key key-loop" /> círculo de Ampère del alambre elegido</span>
            <span><i className="key key-probe" /> B total en P (todos los alambres)</span>
            <span><i className="key key-loop" style={{ background: 'linear-gradient(90deg, var(--out) 50%, var(--in) 50%)' }} /> aporte del alambre elegido y sus componentes</span>
            <span className="muted">Arrastra alambres y P · toca un alambre para ver su aporte · toca un espacio vacío para ver solo el total</span>
          </div>
        </div>

        <aside>
          <div className="panel">
            <label htmlFor="preset"><h3>Escenario</h3></label>
            <select id="preset" value={st.presetKey} onChange={e => dispatch({ type: 'preset', key: e.target.value })}>
              {GROUPS.map(([g, label]) => {
                const items = Object.entries(PRESETS).filter(([, p]) => p.group === g);
                return items.length ? (
                  <optgroup key={g} label={label}>
                    {items.map(([k, p]) => <option key={k} value={k}>{p.name}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
            <p className="hint">{preset.note}{st.dirty ? ' (modificado)' : ''}</p>
            <AnimatePresence mode="wait">
              {check && (
                <motion.div key={check.text} className={`check ${check.kind}`} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  {check.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="panel">
            <h3>Punto P</h3>
            <div className="coords">
              <CoordInput id="px" label="x" value={probe.x} onCommit={x => dispatch({ type: 'probe', patch: { x } })} />
              <CoordInput id="py" label="y" value={probe.y} onCommit={y => dispatch({ type: 'probe', patch: { y } })} />
            </div>
            <div className="row"><span>|B| en P</span><b className="num">{blocked ? '— (no se evalúa)' : bText(Math.hypot(total.bx, total.by))}</b></div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Alambres</h3>
              <button type="button" className="btn small" onClick={() => dispatch({ type: 'addWire' })} disabled={wires.length >= 8}>+ Agregar</button>
            </div>
            <motion.div className="chips" layout>
              <motion.button layout key="__all" type="button" className="chip" aria-pressed={sel < 0}
                onClick={() => dispatch({ type: 'select', i: -1 })} title="Ver solo el campo total en P, sin el aporte de un alambre">
                Solo total
              </motion.button>
              <AnimatePresence initial={false}>
                {wires.map((wi, i) => (
                  <motion.button layout key={wi.name} type="button" className="chip" aria-pressed={i === sel}
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                    onClick={() => dispatch({ type: 'select', i })}>
                    <span className={`sym ${wi.s > 0 ? 'out' : 'in'}`}>{wi.s > 0 ? '⊙' : '⊗'}</span>
                    {wlabel(wi.name)} · {iText(wi.I)}
                  </motion.button>
                ))}
              </AnimatePresence>
            </motion.div>
            <AnimatePresence mode="wait" initial={false}>
              {w && (
                <motion.div key={`ed-${w.name}`} className="editor" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}>
                  <div className="row"><span>Alambre <b>{wlabel(w.name)}</b></span></div>
                  <div className="coords">
                    <CoordInput id={`wx-${w.name}`} label="x" value={w.x} onCommit={x => dispatch({ type: 'setWire', i: sel, patch: { x } })} />
                    <CoordInput id={`wy-${w.name}`} label="y" value={w.y} onCommit={y => dispatch({ type: 'setWire', i: sel, patch: { y } })} />
                  </div>
                  <div className="seg full" role="group" aria-label="Sentido de la corriente">
                    <button type="button" aria-pressed={w.s > 0} onClick={() => dispatch({ type: 'setWire', i: sel, patch: { s: 1 } })}><span className="sym out">⊙</span> Sale</button>
                    <button type="button" aria-pressed={w.s < 0} onClick={() => dispatch({ type: 'setWire', i: sel, patch: { s: -1 } })}><span className="sym in">⊗</span> Entra</button>
                  </div>
                  <div className="row"><span>Corriente</span><output className="num">{iText(w.I, 2)}</output></div>
                  <CurrentInput key={sel} id="cur" value={w.I} onChange={v => dispatch({ type: 'setWire', i: sel, patch: { I: v } })} />
                  <button type="button" className="btn danger" onClick={() => dispatch({ type: 'delWire', i: sel })}>Eliminar alambre</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </aside>
      </div>

      <div className="results">
        <EquationPanel wires={wires} probe={probe} parts={parts} total={total} blocked={blocked} focus={Math.min(sel, wires.length - 1)} onFocus={onSelect} />
        <section className="sheet" aria-labelledby="sumTitle">
          <div className="sheet-head"><h2 id="sumTitle">Suma vectorial en P</h2></div>
          {blocked
            ? <p className="hint">P está dentro de la zona excluida (r &lt; 2 mm) del alambre {wlabel(blockedBy.name)}. Ahí el modelo de alambre delgado no aplica, así que no se suma un campo total. Mueve P.</p>
            : <VectorSum parts={parts} total={total} />}
          <div className="table-wrap">
            <table>
              <thead><tr><th>Alambre</th><th>Posición (cm)</th><th>I</th><th>r (cm)</th><th>|B<sub>i</sub>| ({tb[0]}T)</th><th>B<sub>x</sub> ({tb[0]}T)</th><th>B<sub>y</sub> ({tb[0]}T)</th></tr></thead>
              <tbody>
                {wires.map((wi, i) => {
                  const c = parts[i];
                  return (
                    <tr key={wi.name} className={i === sel ? 'sel' : ''} onClick={() => dispatch({ type: 'select', i })}>
                      <td><span className={`sym ${wi.s > 0 ? 'out' : 'in'}`}>{wi.s > 0 ? '⊙' : '⊗'}</span> {wlabel(wi.name)}</td>
                      <td>({nf(wi.x * 100, 1)}; {nf(wi.y * 100, 1)})</td>
                      <td>{iText(wi.I)}</td>
                      <td>{c.onWire ? '—' : nf(c.r * 100, 2)}</td>
                      <td>{c.onWire ? '—' : nf(c.mag / tb[1])}</td>
                      <td>{c.onWire ? '—' : nf(c.bx / tb[1])}</td>
                      <td>{c.onWire ? '—' : nf(c.by / tb[1])}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot><tr><td>Total en P</td><td /><td /><td />{blocked ? <td colSpan={3}>no se evalúa (zona excluida)</td> : <><td>{nf(Math.hypot(total.bx, total.by) / tb[1])}</td><td>{nf(total.bx / tb[1])}</td><td>{nf(total.by / tb[1])}</td></>}</tr></tfoot>
            </table>
          </div>
          <p className="result-line">{blocked ? 'B en P: no se evalúa (P dentro de la zona excluida de un alambre)' : <>B<sub>P</sub> = {vecText([total.bx, total.by])} T</>}</p>
          <p className="foot">Modelo: alambres rectos e infinitamente largos, paralelos al eje z, en el vacío, con μ₀ = 4π × 10⁻⁷ T·m/A. Para cada alambre, la ley de Ampère sobre un círculo de radio r centrado en él da B = μ₀I ⁄ (2πr), tangente al círculo. En P se suman los aportes de todos los alambres.</p>
        </section>
      </div>
    </div>
  );
}