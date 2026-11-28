import { useEffect, useState } from 'react';
import NumField from './NumField.jsx';
import { PREFIXES, siPre, nf } from './format.js';

// Unidades de corriente más usadas: µA, mA, A, kA. El valor se guarda siempre en amperes.
const UNITS = PREFIXES.filter(p => ['µ', 'm', '', 'k'].includes(p[0]));

/** Control de corriente con unidad seleccionable: campo numérico + unidad + deslizador (0,5–20 en esa unidad). */
export default function CurrentInput({ id, value, onChange, label = 'I' }) {
  const [unit, setUnit] = useState(() => siPre(value, '')[0]);
  const f = (UNITS.find(u => u[0] === unit) || UNITS[2])[1];
  // si el valor cambia desde afuera (por ejemplo, otro ejercicio), elegir la unidad que le corresponde
  useEffect(() => { const v = value / f; if (v < 0.05 || v >= 1000) setUnit(siPre(value, '')[0]); }, [value]);   // eslint-disable-line react-hooks/exhaustive-deps
  const v = value / f;
  return (
    <div className="current-input">
      <div className="current-row">
        <NumField id={id} label={label} unit="" value={v} min={0.001} max={999} d={v < 10 ? 2 : 1} onCommit={x => onChange(x * f)} />
        <select aria-label="Unidad de corriente" value={unit} onChange={e => {
          const nu = e.target.value, nf2 = UNITS.find(u => u[0] === nu)[1];
          setUnit(nu); onChange(Math.min(999, Math.max(0.001, v)) * nf2);   // conserva el número y cambia la unidad
        }}>
          {UNITS.map(u => <option key={u[0]} value={u[0]}>{u[0]}A</option>)}
        </select>
      </div>
      <input type="range" min="0.5" max="20" step="0.5" value={Math.min(20, Math.max(0.5, v))} aria-label={`Corriente en ${unit}A`}
        onChange={e => onChange(Number(e.target.value) * f)} />
      <span className="hint">= {nf(value, value < 0.01 ? 6 : value < 1 ? 4 : 2)} A</span>
    </div>
  );
}