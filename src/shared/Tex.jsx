import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

// Solo se confía en \htmlClass (colorea términos con los tokens del tema); \href, \url, \htmlData, etc. quedan bloqueados.
const TRUST = ctx => ctx.command === '\\htmlClass';

/** Ecuación con KaTeX. */
export default function Tex({ tex, block = false, className = '' }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: block, throwOnError: false, trust: TRUST, strict: false }),
    [tex, block],
  );
  return <span className={`${block ? 'tex-block' : 'tex'} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}