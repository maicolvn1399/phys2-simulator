import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Recorrido guiado de una simulación: resalta una parte de la página y explica para qué sirve.
 * - Se abre solo la primera vez (queda recordado en el navegador) y se puede repetir con el botón "Guía".
 * - Cada paso tiene "Saltar recorrido", "Anterior" y "Siguiente"; Esc lo cierra y las flechas avanzan o retroceden.
 * - Solo en pantallas de escritorio (en móvil no aparece ni el botón).
 *
 * steps: [{ el: () => Element | null, title, text }]. Si un paso no encuentra su elemento, se salta.
 */
const MIN_WIDTH = 900;
const seenKey = id => `tour-visto:${id}`;
const wasSeen = id => { try { return localStorage.getItem(seenKey(id)) === '1'; } catch { return false; } };
const markSeen = id => { try { localStorage.setItem(seenKey(id), '1'); } catch { /* sin almacenamiento: no pasa nada */ } };

/** Ayudantes para ubicar elementos en los pasos. */
export const q = sel => () => document.querySelector(sel);
/** El panel (o la tarjeta) que contiene a `sel`. */
export const qUp = (sel, up = '.panel') => () => document.querySelector(sel)?.closest(up) || null;
/** El panel lateral cuyo título (h3) contiene `text`. */
export const panelTitled = text => () => [...document.querySelectorAll('aside .panel')].find(p => p.querySelector('h3')?.textContent.includes(text)) || null;

export default function Tour({ id, steps }) {
  const [desktop, setDesktop] = useState(() => typeof window === 'undefined' || window.innerWidth >= MIN_WIDTH);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const cardRef = useRef(null);
  const [card, setCard] = useState({ w: 360, h: 180 });

  useEffect(() => {
    const onResize = () => setDesktop(window.innerWidth >= MIN_WIDTH);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  // primera visita: se abre solo, después de que la página termine de acomodarse
  useEffect(() => {
    if (!desktop || wasSeen(id)) return undefined;
    const t = setTimeout(() => { setI(0); setOpen(true); }, 700);
    return () => clearTimeout(t);
  }, [id, desktop]);

  const close = useCallback(() => { setOpen(false); markSeen(id); }, [id]);
  // pasos cuyo elemento existe ahora mismo
  const live = open ? steps.filter(s => s.el()) : [];
  const step = live[Math.min(i, live.length - 1)];
  const last = i >= live.length - 1;
  const next = useCallback(() => (last ? close() : setI(k => k + 1)), [last, close]);
  const prev = useCallback(() => setI(k => Math.max(0, k - 1)), []);

  // llevar el elemento a la vista y seguir su posición (scroll, cambios de tamaño, animaciones)
  useEffect(() => {
    if (!open || !step) return undefined;
    const el = step.el();
    if (!el) return undefined;
    // secciones más altas que la pantalla (las ecuaciones): se lleva su inicio arriba y se resalta solo
    // la parte de arriba, para que la tarjeta quepa debajo
    const tall = () => el.getBoundingClientRect().height > window.innerHeight * 0.75;
    if (tall()) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
    else el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    let raf = 0;
    const track = () => {
      const b = el.getBoundingClientRect();
      const r = tall() ? { top: b.top, left: b.left, width: b.width, height: Math.min(b.height, window.innerHeight * 0.45) } : b;
      setRect(old => (old && Math.abs(old.top - r.top) < 0.5 && Math.abs(old.left - r.left) < 0.5 && Math.abs(old.width - r.width) < 0.5 && Math.abs(old.height - r.height) < 0.5 ? old : { top: r.top, left: r.left, width: r.width, height: r.height }));
      raf = requestAnimationFrame(track);
    };
    track();
    return () => cancelAnimationFrame(raf);
  }, [open, step]);

  useLayoutEffect(() => {
    if (cardRef.current) { const r = cardRef.current.getBoundingClientRect(); if (Math.abs(r.width - card.w) > 1 || Math.abs(r.height - card.h) > 1) setCard({ w: r.width, h: r.height }); }
  });

  useEffect(() => {
    if (!open) return undefined;
    const onKey = e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, next, prev]);

  if (!desktop) return null;
  const button = (
    <button type="button" className="btn small tour-launch" onClick={() => { setI(0); setOpen(true); }} title="Ver de nuevo el recorrido por esta simulación">
      ? Guía
    </button>
  );
  if (!open || !step) return button;

  // posición de la tarjeta: debajo del elemento si cabe; si no, arriba; si no, a un lado
  const pad = 8, gap = 14, vw = window.innerWidth, vh = window.innerHeight;
  const r = rect || { top: vh / 2, left: vw / 2, width: 0, height: 0 };
  const box = { top: r.top - pad, left: r.left - pad, width: r.width + 2 * pad, height: r.height + 2 * pad };
  let top, left;
  if (box.top + box.height + gap + card.h <= vh - 8) { top = box.top + box.height + gap; left = box.left; }
  else if (box.top - gap - card.h >= 8) { top = box.top - gap - card.h; left = box.left; }
  else if (box.left + box.width + gap + card.w <= vw - 8) { top = box.top + 12; left = box.left + box.width + gap; }
  else { top = box.top + 12; left = box.left - gap - card.w; }
  left = Math.max(8, Math.min(vw - card.w - 8, left));
  top = Math.max(8, Math.min(vh - card.h - 8, top));

  return (
    <>
      {button}
      {createPortal(
        <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tourTitle">
          <div className="tour-block" onClick={close} />
          <div className="tour-spot" style={box} />
          <div className="tour-card" ref={cardRef} style={{ top, left }}>
            <div className="tour-count">{i + 1} / {live.length}</div>
            <h3 id="tourTitle" className="tour-title">{step.title}</h3>
            <p className="tour-text">{step.text}</p>
            <div className="tour-actions">
              <button type="button" className="tour-skip" onClick={close}>Saltar recorrido</button>
              <span className="tour-nav">
                <button type="button" className="btn small" onClick={prev} disabled={i === 0}>Anterior</button>
                <button type="button" className="btn small tour-next" onClick={next} autoFocus>{last ? 'Terminar' : 'Siguiente'}</button>
              </span>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}