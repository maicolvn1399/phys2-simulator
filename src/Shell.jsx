import { useEffect, useState } from 'react';
import AmpereApp from './ampere-law-sim/AmpereApp.jsx';
import BiotApp from './magnetic-field-sim/BiotApp.jsx';
import CircuitApp from './circuit-sim/CircuitApp.jsx';
import GaussApp from './gauss-law-sim/GaussApp.jsx';
import InductionApp from './induction-sim/InductionApp.jsx';
import Home from './home/Home.jsx';

const SIMS = [
  ['ampere', 'Ley de Ampère', AmpereApp],
  ['biot-savart', 'Biot–Savart', BiotApp],
  ['circuitos', 'Circuitos', CircuitApp],
  ['gauss', 'Ley de Gauss', GaussApp],
  ['induccion', 'Inducción', InductionApp],
];
/** Tema actual: el guardado por el usuario o, si no hay, el del sistema. */
const currentTheme = () => {
  const a = document.documentElement.getAttribute('data-theme');
  if (a) return a;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};
const fromHash = () => {
  const h = (typeof location !== 'undefined' ? location.hash : '').replace('#', '');
  return SIMS.some(s => s[0] === h) ? h : 'inicio';
};

/** Navegación entre simulaciones (por #hash, para que funcione como un solo archivo o en un sitio). */
export default function Shell() {
  const [cur, setCur] = useState(fromHash);
  useEffect(() => {
    const on = () => setCur(fromHash());
    addEventListener('hashchange', on);
    addEventListener('popstate', on);   // botón "atrás" del navegador
    return () => { removeEventListener('hashchange', on); removeEventListener('popstate', on); };
  }, []);
  const go = k => {
    setCur(k);
    // pushState: así el botón "atrás" del navegador también vuelve a la página anterior
    try { history.pushState(null, '', k === 'inicio' ? location.pathname + location.search : `#${k}`); } catch { /* vista previa sin historial */ }
    scrollTo({ top: 0 });
  };
  const found = SIMS.find(s => s[0] === cur);
  const [theme, setTheme] = useState(currentTheme);
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch { /* sin almacenamiento */ }
    setTheme(next);
  };
  return (
    <>
      <nav className="sim-nav" aria-label="Simulaciones">
        <div className="sim-nav-in">
          <div className="nav-left">
          {found && (
            <button type="button" className="back-btn" onClick={() => go('inicio')} title="Volver a la página principal con las 5 simulaciones">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
              Volver
            </button>
          )}
          <button type="button" className="brand brand-btn" onClick={() => go('inicio')} aria-current={cur === 'inicio' ? 'page' : undefined}>physics2 <b>simulator</b></button>
          {found && <span className="crumb">/ {found[1]}</span>}
          </div>
          <div className="nav-right">
            <a className="theme-btn gh-btn" href="https://github.com/maicolvn1399/phys2-simulator" target="_blank" rel="noopener noreferrer"
              aria-label="Código fuente en GitHub" title="Código fuente">
              <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
            </a>
            <button type="button" className="theme-btn" onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>
              {theme === 'dark'
                ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></svg>
                : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>}
            </button>
          </div>
        </div>
      </nav>
      {found ? (() => { const Sim = found[2]; return <Sim key={cur} />; })() : <Home onGo={go} />}
    </>
  );
}