/* PRB Consulting · ajustes para teléfono (todas las páginas).
   1) Sin zoom: ni pellizco ni doble toque (iOS ignora user-scalable=no, por eso va también por JS).
   2) Nada se sale de la pantalla: en pantallas angostas, una tabla que no cabe se muestra como fichas
      (una por fila, cada dato con su título). Si la tabla cabe, se queda como tabla.
   3) Red de seguridad: la página nunca se desplaza de lado. */
(function () {
  'use strict';
  const MOVIL = 1024; /* hasta aquí (teléfono y tablet) las tablas que no caben pasan a fichas */

  /* ---------- 1. Sin zoom ---------- */
  let vp = document.querySelector('meta[name=viewport]');
  if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
  vp.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  const no = (e) => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => document.addEventListener(t, no, { passive: false }));
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  let ultimo = 0;
  document.addEventListener('touchend', (e) => {
    const t = Date.now();
    if (t - ultimo < 300 && !e.target.closest('input,textarea,select,[contenteditable]')) e.preventDefault();
    ultimo = t;
  }, { passive: false });
  document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  /* ---------- estilos ---------- */
  const css = document.createElement('style');
  css.textContent = [
    'html{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}',
    'html,body{max-width:100%;overflow-x:hidden}',
    '@supports(overflow:clip){html,body{overflow-x:clip}}',
    'img,svg,video,canvas,iframe{max-width:100%}',
    '.scroll,.prb-tw{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}',
    'main,.card,.app>*{min-width:0}',
    '@media(max-width:700px){input,select,textarea{font-size:16px!important}}',
    '@media(max-width:' + MOVIL + 'px){',
    ' table.stk,table.stk tbody,table.stk tr,table.stk td{display:block;width:100%}',
    ' table.stk thead{display:none}',
    ' table.stk tr{padding:10px 0;border-bottom:1px solid var(--line,#E4DFD3)}',
    ' table.stk tr:last-child{border-bottom:0}',
    ' table.stk td{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border:0;padding:3px 2px!important;white-space:normal;text-align:right;overflow-wrap:anywhere}',
    ' table.stk td::before{content:attr(data-l);flex:0 0 auto;max-width:48%;text-align:left;color:var(--mut,#6B6553);font-size:13px;font-weight:600}',
    ' table.stk td.stk-t{display:block;text-align:left;font-weight:600;font-size:16px;padding-bottom:5px!important}',
    ' table.stk td.stk-t::before,table.stk td.stk-n::before{display:none}',
    ' table.stk td.stk-n{justify-content:flex-end}',
    ' table.stk td:empty{display:none}',
    ' table.stk tr.tot{background:var(--soft,#F3F0E8);padding:10px 8px;border-radius:8px}',
    ' table.stk tr.tot td{background:none}',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- 2. Tablas que no caben ---------- */
  const angosta = () => window.innerWidth <= MOVIL;

  function etiquetar(t) {
    const hr = t.tHead && t.tHead.rows[t.tHead.rows.length - 1];
    if (!hr) return false;
    const heads = [...hr.cells];
    if (heads.some((c) => c.colSpan > 1)) return false;
    const tit = heads.map((c) => c.textContent.trim());
    [...t.tBodies].forEach((tb) => [...tb.rows].forEach((r) => {
      let i = 0;
      [...r.cells].forEach((c, k) => {
        const l = tit[i] || '';
        c.setAttribute('data-l', l);
        c.classList.toggle('stk-t', k === 0 && c.colSpan === 1);
        c.classList.toggle('stk-n', !l);
        i += c.colSpan || 1;
      });
    }));
    if (t.tFoot) [...t.tFoot.rows].forEach((r) => { r.classList.add('tot'); let i = 0; [...r.cells].forEach((c) => { c.setAttribute('data-l', tit[i] || ''); c.classList.toggle('stk-n', !tit[i]); i += c.colSpan || 1; }); });
    return true;
  }

  function revisar(t) {
    if (t.closest('.no-stk') || t.classList.contains('no-stk')) return;
    const p = t.parentElement; if (!p) return;
    /* fuera del teléfono: solo asegurar que la tabla tenga su contenedor con scroll */
    if (!angosta()) {
      t.classList.remove('stk');
      if (!t.closest('.scroll,.prb-tw') && getComputedStyle(p).overflowX === 'visible') {
        const w = document.createElement('div'); w.className = 'prb-tw'; p.insertBefore(w, t); w.appendChild(t);
      }
      return;
    }
    t.classList.remove('stk');
    const caja = t.closest('.scroll,.prb-tw') ? t.closest('.scroll,.prb-tw') : p;
    const disp = caja.clientWidth;
    if (!t.offsetWidth || !disp) return; /* oculta: se revisa cuando aparezca */
    t.dataset.stkW = window.innerWidth;
    if (t.scrollWidth > disp + 2 && etiquetar(t)) t.classList.add('stk');
  }

  let pend = false;
  function todo(forzar) {
    if (pend) return; pend = true;
    requestAnimationFrame(() => {
      pend = false;
      document.querySelectorAll('table').forEach((t) => {
        if (forzar || t.dataset.stkW != String(window.innerWidth)) revisar(t);
        else if (t.classList.contains('stk') && t.querySelector('tbody td:not([data-l])')) etiquetar(t);
      });
    });
  }
  function arrancar() {
    todo(true);
    new MutationObserver(() => todo(false)).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'class', 'style', 'hidden'] });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => todo(true), 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => todo(true));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
