/* ===================== THE DRAFT SHEET: a ruled French copybook page to write on =====================
   On tablets and computers a task has a sheet beside it (style.css: from 1100 px — on the right, on a tablet held upright — under
   the statement). One writes with a finger, Apple Pencil or the mouse. The strokes live only while the task is on screen:
   the next task has a clean sheet, nothing is kept in the progress. */
let DRAFT = null;            /* { el, cv, x, lines: [[x, y, x, y…]], cur, ro } */
let PENCIL = false;          /* a pencil has been used: fingers and the palm on the screen do not draw any more */
const draftHtml = () => '<section class="draft" id="draft" aria-label="Черновик"><canvas aria-hidden="true"></canvas><span class="drname">Черновик</span>' +
  '<div class="drtools"><button type="button" class="btn small" data-dr="undo" disabled>Отменить</button><button type="button" class="btn small" data-dr="clear" disabled>Стереть</button></div></section>';
function draftMount(el) {
  if (DRAFT) { DRAFT.ro && DRAFT.ro.disconnect(); DRAFT = null; }
  if (!el) return;
  const cv = $('canvas', el), D = DRAFT = { el, cv, x: cv.getContext('2d'), lines: [], cur: null, id: null, ro: null };
  const pt = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
  const end = e => { if (D.id !== e.pointerId) return; D.id = null; D.cur = null; draftDraw(); };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') PENCIL = true;
    if (D.id != null || (PENCIL && e.pointerType === 'touch') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    D.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* the pointer is already gone */ }
    D.lines.push(D.cur = pt(e)); draftDraw();
  });
  cv.addEventListener('pointermove', e => {
    if (D.id !== e.pointerId || !D.cur) return;
    const es = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (es.length ? es : [e]).forEach(q => D.cur.push(...pt(q)));
    draftDraw();
  });
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  /* no magnifying glass, no zoom by a double tap on iPad; the mouse does not take the cursor out of the answer field */
  ['touchstart', 'mousedown'].forEach(n => cv.addEventListener(n, e => e.preventDefault(), { passive: false }));
  $('[data-dr=undo]', el).onclick = () => { D.lines.pop(); draftDraw(); };
  $('[data-dr=clear]', el).onclick = () => { D.lines = []; draftDraw(); };
  if (window.ResizeObserver) { D.ro = new ResizeObserver(draftDraw); D.ro.observe(el); }
  draftDraw();
}
let draftQ = 0;
function draftDraw() { if (!draftQ) draftQ = requestAnimationFrame(() => { draftQ = 0; draftPaint(); }); }
function draftPaint() {
  const D = DRAFT; if (!D || !D.el.isConnected) return;
  const w = D.el.clientWidth, h = D.el.clientHeight, k = Math.min(3, window.devicePixelRatio || 1); if (!w || !h) return;
  if (D.cv.width !== Math.round(w * k) || D.cv.height !== Math.round(h * k)) { D.cv.width = Math.round(w * k); D.cv.height = Math.round(h * k); }
  const x = D.x; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
  x.strokeStyle = x.fillStyle = getComputedStyle(D.cv).color; x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round';
  D.lines.forEach(l => {
    x.beginPath();
    if (l.length < 4) { x.arc(l[0], l[1], 1.6, 0, 7); x.fill(); return; }
    x.moveTo(l[0], l[1]);
    for (let i = 2; i < l.length - 2; i += 2) x.quadraticCurveTo(l[i], l[i + 1], (l[i] + l[i + 2]) / 2, (l[i + 1] + l[i + 3]) / 2);
    x.lineTo(l[l.length - 2], l[l.length - 1]); x.stroke();
  });
  const none = !D.lines.length; $$('[data-dr]', D.el).forEach(b => { b.disabled = none; });
}
