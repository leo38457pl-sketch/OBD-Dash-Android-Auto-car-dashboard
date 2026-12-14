/* Przeciaganie kafelkow palcem (HTML drag&drop nie dziala na ekranie dotykowym):
 * chwyc uchwyt, przesun na inny kafelek, pusc = zamiana miejsc. Samo stukniecie uchwytu = tryb "stuknij cel". */
function installTouchDrag() {
  if (window.__tdrag) return; window.__tdrag = true;
  let src = null, x0 = 0, y0 = 0, moved = false, tile = null, over = null;
  const dropTarget = (x, y) => { let el = document.elementFromPoint(x, y); while (el && !(el.__h && el.__h.drop)) el = el.parentElement; return el; };
  document.addEventListener('touchstart', e => {
    const h = e.target.closest && e.target.closest('[draggable="true"]'); if (!h || !h.__h || !h.__h.dragstart) return;
    src = h; tile = h.parentElement; while (tile && !(tile.__h && tile.__h.drop)) tile = tile.parentElement;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; moved = false;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!src) return;
    const t = e.touches[0];
    if (!moved && Math.hypot(t.clientX - x0, t.clientY - y0) < 12) return;
    moved = true; e.preventDefault();
    if (tile) { tile.style.opacity = '0.55'; tile.style.transform = `translate(${t.clientX - x0}px, ${t.clientY - y0}px)`; tile.style.zIndex = '50'; tile.style.pointerEvents = 'none'; }
    const d = dropTarget(t.clientX, t.clientY);
    if (over && over !== d) over.style.outline = '';
    over = d && d !== tile ? d : null; if (over) over.style.outline = '3px dashed currentColor';
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!src) return;
    const s = src, tl = tile; src = null;
    if (over) over.style.outline = '';
    if (tl) { tl.style.opacity = ''; tl.style.transform = ''; tl.style.zIndex = ''; tl.style.pointerEvents = ''; }
    if (!moved) return;
    e.preventDefault();
    const t = e.changedTouches[0], d = dropTarget(t.clientX, t.clientY); over = null;
    if (d && d !== tl) { s.__h.dragstart({ dataTransfer: null }); d.__h.drop({ preventDefault() {} }); }
  }, { passive: false });
}
/* przewijanie z Android Auto (pokretlo / przesuniecie palcem po ekranie radia) */
window.aaScroll = function (x, y, dx, dy) {
  let el = document.elementFromPoint(x, y);
  while (el && el !== document.body) { const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) break; el = el.parentElement; }
  (el && el !== document.body ? el : document.scrollingElement).scrollBy(dx, dy);
};
