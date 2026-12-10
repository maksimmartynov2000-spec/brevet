/* ===================== PRINT AND PDF: sheets of tasks and, separately, their answers =====================
   A sheet is a list of tasks with their numbers (topic, type, seed), written into the address:
     #/pr/<kind>:<item>;<item>…     item = topicId,type,seed  or  problemId,seed  (seed in base 36)
     kind: f — a sheet (one topic or mixed), a — a Partie 1 set, p — a Partie 2 problem, b — a Brevet blanc
   So the same sheet can be opened again, on another device too, and the answers always match the tasks.
   The tasks are printed in French only, as on the exam; the answers are a second document for the tutor.
   Two ways out: «PDF» makes a real PDF file right here and hands it to the share menu (see «a real PDF file» below);
   «Печать» is the browser's own printing: the print styles hide everything but the chosen document. */
const PR_KIND = { f: 'Entraînement', a: 'Partie 1 — Automatismes', p: 'Partie 2 — Exercice', b: 'Brevet blanc' };
const s36 = n => Math.floor(n).toString(36);
function prSpec(kind, items) { return kind + ':' + items.map(x => (x.pid ? x.pid + ',' + s36(x.seed) : x.tid + ',' + x.vi + ',' + s36(x.seed))).join(';'); }
function prParse(spec) {
  const m = /^([fapb]):(.+)$/.exec(spec || ''); if (!m) return null;
  const items = m[2].split(';').map(x => {
    const a = x.split(',');
    if (a.length === 2 && PB(a[0])) return { pid: a[0], seed: parseInt(a[1], 36) };
    if (a.length === 3 && TP(a[0])) return { tid: a[0], vi: +a[1] || 0, seed: parseInt(a[2], 36) };
    return null;
  }).filter(x => x && isFinite(x.seed));
  return items.length ? { kind: m[1], items } : null;
}
/* a short mark printed on both documents, so that a key is never mixed up with another sheet */
const prMark = spec => ('000' + (fnv32(spec) % 46656).toString(36)).slice(-3).toUpperCase();
/* n tasks of a topic: its types in turn, new numbers each */
const prTopicItems = (t, n) => { const vs = t.paper.length ? t.paper : [0]; return Array.from({ length: n }, (_, i) => ({ tid: t.id, vi: vs[i % vs.length], seed: rnd() })); };   /* only the types «as on the exam» */

/* ---------- what goes on paper ---------- */
const frOnly = o => (o == null ? '' : typeof o === 'object' ? rt(frTypo(o.fr)) : rt(o));
const ruOnly = o => (o == null ? '' : typeof o === 'object' ? rt(o.ru) : '');
const prBlank = (h, lined) => '<div class="blank' + (lined ? ' lined' : '') + '" style="height:' + h + 'mm"></div>';
/* the place for the answer: boxes to tick, steps to number, or a line with the unit */
function prAnswer(spec, room) {
  if (spec.k === 'multi') return spec.parts.map(p => '<div class="prpart">' + (p.lab ? '<span class="prlab">' + frOnly(p.lab) + '</span>' : '') + prAnswer(p.spec, 0) + '</div>').join('') + (room ? prBlank(room) : '');
  if (spec.k === 'mcq') return '<div class="propts">' + spec.opts.map((o, k) => '<div class="propt"><span class="box"></span><b>' + 'ABCDEFGH'[k] + '.</b> <span>' + frOnly(o) + '</span></div>').join('') + '</div>';
  if (spec.k === 'scratch' && spec.mode === 'fill') {           /* «compléter le script»: the script with its blanks ①②, a line or the choices for each */
    const lab = scrBlankLab(spec.prog), bl = scrBlanks(spec.prog), bb = bl.filter(b => b.t === 'b');
    /* the same blocks to choose from for several blanks (as in the exam: «ce sont les instructions A, B et C»): shown once, a line for each blank */
    const one = bb.length > 1 && bb.every(b => JSON.stringify(b.opts) === JSON.stringify(bb[0].opts));
    const opt = (o, k, box) => '<div class="propt">' + (box ? '<span class="box"></span>' : '') + '<b>' + 'ABCD'[k] + '.</b> ' + scrBlockSvg([o]) + '</div>';
    return '<div class="figw">' + scrFig(spec.prog, { blankLab: lab, num: spec.num }) + '</div>' + (one ? '<div class="propts blk">' + bb[0].opts.map((o, k) => opt(o, k, false)).join('') + '</div>' : '') +
      bl.map(b => b.t === 'b' && !one
        ? '<div class="prpart"><span class="prlab">' + lab(b) + '</span><div class="propts blk">' + b.opts.map((o, k) => opt(o, k, true)).join('') + '</div></div>'
        : '<div class="prline"><span>' + lab(b) + '</span><i></i></div>').join('');
  }
  if (spec.k === 'formula') return (room ? prBlank(Math.min(room, 12)) : '') + '<div class="prline"><span>Formule :</span><i></i></div>';
  if (spec.k === 'order') return '<p class="prnote">Numéroter les étapes dans l’ordre.</p><div class="propts">' + spec.perm.map(k => '<div class="propt"><span class="box num"></span><span>' + frOnly(spec.items[k]) + '</span></div>').join('') + '</div>';
  return (room ? prBlank(room) : '') + '<div class="prline"><span>Réponse :</span>' + (spec.pre ? '<span>' + esc(spec.pre) + '</span>' : '') + '<i></i>' + (spec.unit ? '<span>' + esc(spec.unit) + '</span>' : '') + '</div>';
}
function prStatement(it, num) {
  let h = '<div class="prq"><span class="prnum">' + num + '</span><div class="prtx">' + frOnly(it.q) + '</div></div>';
  if (it.m) h += '<div class="prompt">' + K(mi(it.m), true) + '</div>'; else if (it.tex) h += '<div class="prompt">' + K(it.tex, true) + '</div>';
  if (it.fig) h += '<div class="figw">' + it.fig + '</div>';
  return h;
}
/* everything a sheet holds, generated from the numbers */
function prBuild(sp) {
  return sp.items.map(x => {
    try {
      if (x.pid) { const pb = PB(x.pid); return { pb, p: pb.gen(mkRng(x.seed)) }; }
      const t = TP(x.tid); return { t, it: t.gen(mkRng(x.seed), x.vi % t.variants) };
    } catch (e) { console.error(e); return null; }
  }).filter(Boolean);
}
function prTitle(sp, list) {
  if (sp.kind === 'f') { const ts = [...new Set(list.filter(x => x.t).map(x => x.t.fr))]; return ts.length === 1 ? ts[0] : 'Entraînement — ' + ts.length + ' thèmes'; }
  if (sp.kind === 'p') return list[0] && list[0].pb ? list[0].pb.fr : PR_KIND.p;
  return PR_KIND[sp.kind];
}
function prTasksHtml(sp, list, mark) {
  const shorts = list.filter(x => x.t), probs = list.filter(x => x.pb), blanc = sp.kind === 'b', p1 = sp.kind === 'a' || blanc;
  let h = '<div class="prhead"><div><b>' + (blanc ? 'Diplôme national du brevet — Mathématiques' : 'Brevet · Mathématiques') + '</b><span>' + esc(blanc ? 'Sujet d’entraînement' : prTitle(sp, list)) + '</span></div><div class="prname"><span>Nom : <i></i></span><span>Date : <i></i></span></div></div>';
  if (shorts.length) {
    if (p1) h += '<div class="prpart-t"><b>Partie 1 — Automatismes</b><span>6 points · 20 minutes · sans calculatrice</span></div>';
    else if (shorts.some(x => x.it.calc)) h += '<p class="prnote">La calculatrice est autorisée pour les questions marquées ' + ico('calc') + '.</p>';
    h += shorts.map((x, i) => '<div class="pritem">' + prStatement(x.it, (i + 1) + '.' + (!p1 && x.it.calc ? ' ' + ico('calc') : '')) + prAnswer(x.it.ans, p1 ? 14 : 20) + '</div>').join('');
  }
  if (probs.length) {
    if (blanc) h += '<div class="prbreak"></div><div class="prpart-t"><b>Partie 2 — Raisonnement et résolution de problèmes</b><span>14 points, dont 2 pour la rédaction · 1 h 40 · calculatrice autorisée</span></div>';
    h += probs.map((x, k) => '<div class="prex"><div class="prex-t"><b>Exercice ' + (probs.length > 1 ? k + 1 : '') + '</b><span>' + x.pb.pts + ' points</span></div>' + (x.p.ctx ? '<div class="prctx">' + frOnly(x.p.ctx) + '</div>' : '') + (x.p.fig ? '<div class="figw">' + x.p.fig + '</div>' : '') +
      x.p.qs.map((q, qi) => '<div class="pritem">' + prStatement(q, (qi + 1) + '.') + prAnswer(q.ans, q.red ? 44 : 30) + '</div>').join('') + '</div>').join('');
  }
  return h + '<div class="prfoot"><span>Brevet · entraînement</span><span>feuille ' + mark + '</span></div>';
}
/* the key: answers, or answers with the solutions; the Russian translation of the statements on request */
function prKeyHtml(sp, list, mark, o) {
  const one = (it, num) => '<div class="pritem key"><div class="prq"><span class="prnum">' + num + '</span><div class="prtx">' + (o.ru && ruOnly(it.q) ? '<div class="prru">' + ruOnly(it.q) + '</div>' : '') + '<div class="prans"><b>Ответ:</b> ' + answerHtml(it.ans) + '</div></div></div>' + (o.sol ? '<div class="prsol">' + solHtml(it) + '</div>' : '') + '</div>';
  const shorts = list.filter(x => x.t), probs = list.filter(x => x.pb);
  let h = '<div class="prhead"><div><b>Ответы' + (o.sol ? ' и решения' : '') + '</b><span>' + esc(prTitle(sp, list)) + '</span></div><div class="prname"><span>лист ' + mark + '</span></div></div>';
  if (shorts.length) h += (probs.length ? '<div class="prpart-t"><b>Partie 1</b></div>' : '') + shorts.map((x, i) => one(x.it, (i + 1) + '.')).join('');
  if (probs.length) h += (shorts.length ? '<div class="prpart-t"><b>Partie 2</b></div>' : '') + probs.map((x, k) => '<div class="prex"><div class="prex-t"><b>Exercice ' + (probs.length > 1 ? k + 1 : '') + ' · ' + esc(x.pb.ru) + '</b><span>по мотивам: ' + esc(x.pb.src) + '</span></div>' + (o.ru && x.p.ctx && ruOnly(x.p.ctx) ? '<div class="prru">' + ruOnly(x.p.ctx) + '</div>' : '') + x.p.qs.map((q, qi) => one(q, (qi + 1) + '.')).join('') + '</div>').join('');
  return h + '<div class="prfoot"><span>Brevet · ключ для преподавателя</span><span>лист ' + mark + '</span></div>';
}

/* ---------- a real PDF file, made on the device ----------
   No browser saves a page as a PDF file by itself, so: the document is laid out on A4 pages off screen (always light),
   html2canvas (MIT; html2canvas.js next to index.html, loaded on the first tap only, kept by sw.js for working offline)
   draws each page into a picture, and the small writer below puts the pictures, one per page, into a PDF 1.4 file.
   The text in the file is a picture: it cannot be selected or searched. */
/* a page (.pdfpg) is A4: 794 × 1123 CSS px = 210 × 297 mm; the text gets its height less the margins of the print styles (14 mm top, 15 mm bottom) */
const PDF_AVAIL = 1123 - 29 * 96 / 25.4;
const PDF_SCALE = 2;                                               /* pictures of 1588 × 2246 px (≈190 dpi): 3.6 Mpx, far below the 16 Mpx a canvas may have on iOS */
const PDF_Q = 0.88;                                                /* JPEG quality */
const PDF = { busy: false, last: null, lib: null };
{ const was = window.appBusy; window.appBusy = () => PDF.busy || !!(was && was()); }   /* no self-update in the middle of a PDF */
IC.print = '<path d="M7 8.5v-5h10v5M7 17H5.5a2 2 0 0 1-2-2v-4.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H17"/><path d="M7 13.5h10v7H7z"/>';

function pdfLib() {
  if (window.html2canvas) return Promise.resolve(window.html2canvas);
  return PDF.lib || (PDF.lib = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'html2canvas.js';
    s.onload = () => (window.html2canvas ? ok(window.html2canvas) : no(new Error('html2canvas.js')));
    s.onerror = () => { s.remove(); no(new Error('html2canvas.js')); };
    document.head.appendChild(s);
  }).catch(e => { PDF.lib = null; e.code = 'lib'; throw e; }));
}
/* The document on A4 pages, in the host off screen; returns the page elements.
   A task (.pritem) is never cut; titles, the context and the figure of an exercise stay with what follows them,
   the foot stays with the last block; Partie 2 of a Brevet blanc starts a new page (.prbreak).
   A single block taller than a page (rare) is made smaller to fit. */
function pdfLayout(host, html, key) {
  const src = document.createElement('div'); src.innerHTML = html;
  src.querySelectorAll('.katex-mathml').forEach(e => e.remove());  /* the copy of the formulas for screen readers: not drawn, only slows down */
  const us = [];
  [...src.children].forEach(el => { if (el.classList.contains('prex')) [...el.children].forEach(c => us.push({ el: c, box: el })); else us.push({ el, box: null }); });
  us.forEach((u, i) => {
    const n = us[i + 1]; u.brk = u.el.classList.contains('prbreak');
    u.keep = !!n && !u.brk && !n.el.classList.contains('prbreak') && (u.el.matches('.prhead,.prpart-t,.prnote,.prex-t,.prctx,.prru,.figw') || n.el.matches('.prfoot'));
  });
  const pages = []; let pg = null;
  const newPage = () => {
    const el = document.createElement('div'); el.className = 'pdfpg';
    el.innerHTML = '<div class="paper ' + (key ? 'pdf-k" lang="ru"' : 'pdf-t" lang="fr"') + '></div><div class="pdfno"></div>';
    host.appendChild(el); pg = { el, body: el.firstChild, n: 0 }; pages.push(pg);
  };
  const used = () => { const l = pg.body.lastElementChild; return l ? l.getBoundingClientRect().bottom - pg.body.getBoundingClientRect().top : 0; };
  /* a block of an exercise goes into this page's copy of the exercise box */
  const put = u => {
    let to = pg.body;
    if (u.box) { const l = to.lastElementChild; if (l && l.pdfBox === u.box) to = l; else { const b = u.box.cloneNode(false); b.pdfBox = u.box; to.appendChild(b); to = b; } }
    to.appendChild(u.el);
  };
  const back = u => { const p = u.el.parentNode; u.el.remove(); if (p !== pg.body && !p.children.length) p.remove(); };
  const fits = g => { g.forEach(put); if (used() <= PDF_AVAIL + 0.5) { pg.n += g.length; return true; } g.slice().reverse().forEach(back); return false; };
  const shrink = u => {   /* taller than the room left on the page: laid out wider, then scaled down to the width of the page */
    put(u);
    const fit = document.createElement('div'), inner = document.createElement('div');
    fit.className = 'pdffit'; u.el.replaceWith(fit); inner.appendChild(u.el); fit.appendChild(inner);
    const w = fit.clientWidth, room = PDF_AVAIL - (fit.getBoundingClientRect().top - pg.body.getBoundingClientRect().top);
    const tall = k => { inner.style.width = w / k + 'px'; return inner.getBoundingClientRect().height * k; };   /* grows with k */
    let lo = room / inner.getBoundingClientRect().height, hi = 1;   /* lo fits: wider is never taller */
    for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (tall(m) <= room) lo = m; else hi = m; }
    for (let i = 0; i < 12 && tall(lo) > room; i++) lo *= 0.96;      /* a picture that grows with the width (wider is taller after all): a bit smaller still */
    fit.style.height = tall(lo) + 'px'; inner.style.transform = 'scale(' + lo + ')';
    pg.n++;
  };
  let g = [];
  const flush = () => {
    const grp = g; g = [];
    if (!grp.length || fits(grp)) return;
    if (pg.n) { newPage(); if (fits(grp)) return; }
    grp.forEach(u => {   /* the group is taller than a page: block by block */
      if (fits([u])) return;
      if (pg.n) {        /* the next page — unless the block is taller than a page anyway and this one is still half empty */
        put(u); const h = u.el.getBoundingClientRect().height; back(u);
        if (h <= PDF_AVAIL || used() > PDF_AVAIL / 2) { newPage(); if (fits([u])) return; }
      }
      shrink(u);
    });
  };
  newPage();
  us.forEach(u => { if (u.brk) { flush(); if (pg.n) newPage(); return; } g.push(u); if (!u.keep) flush(); });
  flush();
  pages.forEach((p, i) => { p.el.lastChild.textContent = (i + 1) + '/' + pages.length; });
  return pages.map(p => p.el);
}
/* one page → a canvas; only this page goes into the copy of the document that html2canvas makes (the rest of the app is skipped) */
function pdfShot(h2c, host, page) {
  return h2c(page, {
    scale: PDF_SCALE, backgroundColor: '#ffffff', logging: false, scrollX: 0, scrollY: 0,
    ignoreElements: el => (el.parentNode === document.body && el !== host) || (el.parentNode === host && el !== page),
    onclone: (doc, el) => {
      /* html2canvas draws an svg as a picture of it, with the computed styles inlined. KaTeX places some svgs (the hat of
         \widehat…) with position:absolute and a top: inside such a picture the drawing then moves out of sight.
         So a box takes the svg's place, and the svg inside it is plain. */
      el.querySelectorAll('svg').forEach(s => {
        if (s.ownerSVGElement || !s.style.position || s.style.position === 'static') return;
        const box = doc.createElement('span'); box.style.cssText = s.style.cssText;
        s.replaceWith(box); box.appendChild(s);
        s.style.position = 'static'; ['top', 'right', 'bottom', 'left'].forEach(k => { s.style[k] = 'auto'; }); s.style.margin = '0';
      });
      if (doc.fonts && doc.fonts.ready) { doc.body.getBoundingClientRect(); return doc.fonts.ready; }
    }
  });
}
function pdfJpeg(cv) {
  return new Promise((ok, no) => {
    const check = b => (b[0] === 0xFF && b[1] === 0xD8 ? ok(b) : no(new Error('the browser made no JPEG')));
    const viaUrl = () => { try { const s = atob(cv.toDataURL('image/jpeg', PDF_Q).split(',')[1]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); check(b); } catch (e) { no(e); } };
    try {
      if (!cv.toBlob) return viaUrl();
      cv.toBlob(b => { if (!b) return viaUrl(); (b.arrayBuffer ? b.arrayBuffer() : new Response(b).arrayBuffer()).then(x => check(new Uint8Array(x)), no); }, 'image/jpeg', PDF_Q);
    } catch (e) { no(e); }
  });
}
/* PDF 1.4: page i is A4 (595.28 × 841.89 pt) filled with picture i (JPEG as it is: /DCTDecode); the title goes into /Info */
function pdfMake(pics, title) {
  const enc = new TextEncoder(), parts = [], at = [];
  let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, dict, data) => { at[n] = len; put(n + ' 0 obj\n' + dict); if (data) { put('\nstream\n'); put(data); put('\nendstream'); } put('\nendobj\n'); };
  const u16 = s => '<FEFF' + Array.from({ length: s.length }, (_, i) => ('000' + s.charCodeAt(i).toString(16)).slice(-4)).join('').toUpperCase() + '>';
  const W = '595.28', H = '841.89', n = pics.length, cnt = 4 + 3 * n;
  put(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10]));   /* %PDF-1.4, then a comment of bytes above 127: the file is binary */
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + pics.map((_, i) => (4 + 3 * i) + ' 0 R').join(' ') + '] >>');
  obj(3, '<< /Title ' + u16(title) + ' /Producer (Brevet) /CreationDate (D:' + new Date().toISOString().replace(/\D/g, '').slice(0, 14) + 'Z) >>');
  pics.forEach((p, i) => {
    const o = 4 + 3 * i, draw = enc.encode('q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q');
    obj(o, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (o + 2) + ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + (o + 1) + ' 0 R >>');
    obj(o + 1, '<< /Length ' + draw.length + ' >>', draw);
    obj(o + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.data.length + ' >>', p.data);
  });
  const xref = len;
  put('xref\n0 ' + cnt + '\n0000000000 65535 f \n' + at.slice(1).map(x => ('000000000' + x).slice(-10) + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + cnt + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
/* the whole way: html of a document → pages → pictures → PDF. step(i, n) — page i of n is being drawn; alive() — false once the screen is left */
async function pdfFile(html, key, title, step, alive) {
  const h2c = await pdfLib();
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const host = document.createElement('div'); host.className = 'pdfhost'; host.setAttribute('aria-hidden', 'true');
  document.body.appendChild(host);
  try {
    let pages = pdfLayout(host, html, key);
    if (document.fonts && document.fonts.status === 'loading') { await document.fonts.ready; host.textContent = ''; pages = pdfLayout(host, html, key); }  /* a font came late: lay out again */
    const pics = [];
    for (let i = 0; i < pages.length; i++) {
      step(i, pages.length);
      await new Promise(r => setTimeout(r, 20));                    /* let the screen show the progress */
      if (alive && !alive()) throw Object.assign(new Error('gone'), { code: 'gone' });
      let cv = null;
      try { cv = await pdfShot(h2c, host, pages[i]); pics.push({ w: cv.width, h: cv.height, data: await pdfJpeg(cv) }); }
      catch (e) { const er = e instanceof Error ? e : new Error(String(e)); er.page = i + 1; throw er; }
      finally { if (cv) { cv.width = 0; cv.height = 0; } }          /* iOS keeps the memory of a canvas until it is emptied */
    }
    return { blob: pdfMake(pics, title), pages: pics.length };
  } finally { host.remove(); }
}
/* «Brevet 62X — Fractions - addition — задания»: also the title inside the file */
const pdfName = (mark, title, key) => 'Brevet ' + mark + ' — ' + String(title).replace(/\s*:\s*/g, ' - ').replace(/[\\/*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) + ' — ' + (key ? 'ответы' : 'задания');
const pdfSize = b => (b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' КБ' : (b / 1048576).toFixed(1).replace('.', ',') + ' МБ');
function pdfCanShare(f) { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } }
function pdfSave(f) {
  const u = URL.createObjectURL(f), a = document.createElement('a');
  a.href = u; a.download = f.name; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
/* the share menu where there is one (Telegram, WhatsApp, mail, «Files»), a download elsewhere.
   fresh — called right from a tap; otherwise the tap may have been seconds ago and the browser may refuse the menu */
async function pdfSend(r, fresh) {
  if (!pdfCanShare(r.file)) { pdfSave(r.file); return 'saved'; }
  try { await navigator.share({ files: [r.file], title: r.title }); return 'sent'; }
  catch (e) { return e && e.name === 'AbortError' ? 'closed' : fresh ? 'fail' : 'later'; }
}
/* a file made before, straight from a tap; one menu at a time */
function pdfShare(r) {
  if (PDF.busy) return;
  PDF.busy = true;
  pdfSend(r, true).then(k => pdfState(k, r)).finally(() => { PDF.busy = false; });
}
/* the line under the buttons: progress, the file ready (send again, download), or what went wrong */
function pdfState(kind, a, f) {
  const e = $('#pdfSt'); if (!e) return;
  e.hidden = false;
  if (kind === 'prog') {
    if (!e.classList.contains('prog')) { e.className = 'pdfst prog'; e.innerHTML = '<span></span><span class="bar"><i></i></span>'; }
    e.firstChild.textContent = a; e.querySelector('.bar>i').style.width = Math.round(f * 100) + '%';
    return;
  }
  if (kind === 'err') {
    const why = a && a.code === 'lib'
      ? 'PDF не получился: не загрузилась часть приложения, которая рисует страницы. Подключитесь к интернету и нажмите ещё раз — дальше PDF будет делаться и без сети.'
      : 'PDF не получился' + (a && a.page ? ' на странице ' + a.page : '') + '. Попробуйте ещё раз или распечатайте лист кнопкой «Печать».';
    const tech = a && a.code !== 'lib' ? String((a.name && a.name !== 'Error' ? a.name + ': ' : '') + (a.message || a)).slice(0, 160) : '';
    e.className = 'pdfst bad'; e.innerHTML = '<span>' + esc(why) + '</span>' + (tech ? '<span class="meta">Причина: ' + esc(tech) + '</span>' : '');
    return;
  }
  const r = a, can = pdfCanShare(r.file);
  const head = { sent: 'Готово: PDF отправлен.', saved: 'Готово: PDF скачан.', closed: 'PDF готов — его можно отправить.', later: 'PDF готов — нажмите «Отправить».', fail: 'PDF готов, но меню «Поделиться» не открылось — скачайте файл.' }[kind];
  e.className = 'pdfst ok';
  e.innerHTML = '<b>' + esc(head) + '</b><span class="meta">' + esc(r.file.name) + ' · ' + r.pages + ' ' + plural(r.pages, 'страница', 'страницы', 'страниц') + ' · ' + pdfSize(r.file.size) + '</span>' +
    '<div class="row">' + (can ? '<button type="button" class="btn small' + (kind === 'later' ? ' primary' : '') + '" data-pdf="send">' + ico('share') + 'Отправить</button>' : '') + '<button type="button" class="btn small' + (kind === 'fail' ? ' primary' : '') + '" data-pdf="save">' + ico('save') + 'Скачать</button></div>';
  const s = $('[data-pdf="send"]', e);
  if (s) s.onclick = () => pdfShare(r);
  $('[data-pdf="save"]', e).onclick = () => pdfSave(r.file);
}
/* «Задания: PDF» / «Ответы: PDF». The same file asked for again goes to the share menu at once (still within the tap). */
async function pdfRun(key, c) {
  const o = { sol: PRO.sol, ru: PRO.ru }, id = (key ? 'k' + +o.sol + +o.ru : 't') + ':' + c.norm;
  if (PDF.busy) return;
  if (PDF.last && PDF.last.id === id) return pdfShare(PDF.last);
  const tool = $('.prtool'), alive = () => document.body.contains(tool), btns = $$('button', tool), name = pdfName(c.mark, c.title, key);
  PDF.busy = true; btns.forEach(b => { b.disabled = true; }); tool.setAttribute('aria-busy', 'true');
  pdfState('prog', 'Готовлю PDF…', 0.03);
  try {
    const html = key ? prKeyHtml(c.sp, c.list, c.mark, o) : prTasksHtml(c.sp, c.list, c.mark);
    const res = await pdfFile(html, key, name, (i, n) => pdfState('prog', 'Готовлю PDF… страница ' + (i + 1) + ' из ' + n, (i + 0.6) / (n + 0.6)), alive);
    if (!alive()) return;
    const r = PDF.last = { id, file: new File([res.blob], name + '.pdf', { type: 'application/pdf' }), title: name, pages: res.pages };
    pdfState('prog', pdfCanShare(r.file) ? 'Файл готов — открываю меню «Поделиться»…' : 'Файл готов — скачиваю…', 1);
    const k = await pdfSend(r, false);
    if (alive()) pdfState(k, r);
  } catch (e) {
    if (e && e.code === 'gone') return;
    console.error(e);
    if (alive()) pdfState('err', e);
  } finally {
    PDF.busy = false;
    if (alive()) { btns.forEach(b => { b.disabled = false; }); tool.removeAttribute('aria-busy'); }
  }
}

/* ---------- the sheet on screen, with the PDF and print buttons ---------- */
let PRO = { sol: false, ru: false };
function viewSheet(spec) {
  const sp = prParse(decodeURIComponent(spec)); if (!sp) { toast('Этот лист не открывается: ссылка неполная'); return go('#/pr'); }
  chrome({ title: 'Лист для печати', back: '#/pr', tab: 3 });
  const list = prBuild(sp), norm = prSpec(sp.kind, sp.items), mark = prMark(norm), title = prTitle(sp, list);
  const tool = '<section class="card prtool"><b>' + esc(title) + '</b><span class="muted">лист ' + mark + ' · ' + list.length + ' ' + (sp.kind === 'p' ? 'задача' : plural(list.length, 'пункт', 'пункта', 'пунктов')) + '. Задания и ответы — отдельные файлы: задания для ученика, ответы для вас.</span>' +
    '<div class="row"><button class="btn primary" id="pdfT">' + ico('share') + 'Задания: PDF</button><button class="btn" id="prT" aria-label="Печать заданий">' + ico('print') + 'Печать</button></div>' +
    '<div class="row"><button class="btn primary" id="pdfK">' + ico('share') + 'Ответы: PDF</button><button class="btn" id="prK" aria-label="Печать ответов">' + ico('print') + 'Печать</button></div>' +
    '<div class="row"><button class="btn small' + (PRO.sol ? '' : ' primary') + '" data-o="sol:0">Только ответы</button><button class="btn small' + (PRO.sol ? ' primary' : '') + '" data-o="sol:1">Ответы с решениями</button><button class="btn small' + (PRO.ru ? ' primary' : '') + '" data-o="ru">Перевод условий в ответах</button></div>' +
    '<div class="pdfst" id="pdfSt" role="status" aria-live="polite" hidden></div>' +
    '<div class="row"><button class="btn small" id="prNew">' + ico('redo') + 'Другие числа</button><button class="btn small" id="prLink">' + ico('link') + 'Ссылка на этот лист</button></div>' +
    '<p class="meta">«PDF» сразу делает файл A4. На iPhone и iPad откроется меню «Поделиться»: Telegram, WhatsApp, почта, «Сохранить в Файлы»; на компьютере файл скачается или откроется то же меню. «Печать» — обычная печать браузера; если с экрана «Домой» она не открывается, откройте ссылку на лист в Safari.</p></section>';
  shell(tool + '<div class="paper tasks" lang="fr">' + prTasksHtml(sp, list, mark) + '</div><div class="paper key">' + prKeyHtml(sp, list, mark, PRO) + '</div>', 'prview');
  const print = which => {
    const cls = which === 'k' ? 'pr-key' : 'pr-tasks', old = document.title;
    document.body.classList.remove('pr-key', 'pr-tasks'); document.body.classList.add(cls);
    document.title = 'Brevet ' + mark + ' — ' + title + (which === 'k' ? ' — ответы' : ' — задания');
    const done = () => { document.title = old; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    try { window.print(); } catch (e) { toast('Печать недоступна в этом окне — скопируйте ссылку и откройте в браузере', 4000); done(); }
  };
  $('#prT').onclick = () => print('t'); $('#prK').onclick = () => print('k');
  const pc = { sp, list, mark, title, norm };
  $('#pdfT').onclick = () => pdfRun(false, pc); $('#pdfK').onclick = () => pdfRun(true, pc);
  $$('[data-o]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.o.split(':'); if (k === 'ru') PRO.ru = !PRO.ru; else PRO.sol = v === '1'; const y = window.scrollY; viewSheet(spec); window.scrollTo(0, y); });
  $('#prNew').onclick = () => go('#/pr/' + prSpec(sp.kind, sp.items.map(x => Object.assign({}, x, { seed: rnd() }))));
  $('#prLink').onclick = () => copyText(location.origin + location.pathname + '#/pr/' + norm);
}

/* ---------- choosing what to print ---------- */
let PRB = { tab: 'f', topic: '', n: 8, mix: {}, per: 3, pb: '' };
function viewPrint() {
  chrome({ title: 'Печать и PDF', back: DB ? '#/me' : '#/login', tab: 3 });
  const B = PRB, tabs = [['f', 'Тема'], ['m', 'Смешанный'], ['a', 'Partie 1'], ['p', 'Задача'], ['b', 'Brevet blanc']];
  const chOpts = fn => CHAPTERS.map(c => { const xs = fn(c); return xs.length ? '<optgroup label="' + esc(c.ru) + '">' + xs.join('') + '</optgroup>' : ''; }).join('');
  let h = '<section class="card"><p class="muted" style="margin:0">Лист для ученика — только по-французски, как на экзамене, с местом для решения. Ответы — отдельным документом, для вас. Каждый лист можно открыть снова по ссылке: числа в нём останутся те же.</p><div class="segs" role="tablist">' + tabs.map(([k, t]) => '<button type="button" role="tab" class="seg' + (B.tab === k ? ' on' : '') + '" data-tab="' + k + '">' + t + '</button>').join('') + '</div></section>';
  if (B.tab === 'f') {
    h += '<section class="card"><b>Лист по одной теме</b><select class="inp plain" id="prTopic" aria-label="тема"><option value="">Выберите тему…</option>' + chOpts(c => TOPICS.filter(t => t.ch === c.id && t.ch !== 'lg').map(t => '<option value="' + t.id + '"' + (B.topic === t.id ? ' selected' : '') + '>' + esc(t.ru) + '</option>')) + '</select>' +
      '<div class="row" style="margin-top:10px"><span class="meta">Заданий:</span>' + [6, 8, 10, 12].map(n => '<button class="btn small' + (B.n === n ? ' primary' : '') + '" data-n="' + n + '">' + n + '</button>').join('') + '</div><div class="row" style="margin-top:12px"><button class="btn primary" id="prGo"' + (B.topic ? '' : ' disabled') + '>Составить лист</button></div></section>';
  } else if (B.tab === 'm') {
    const cnt = Object.keys(B.mix).length;
    h += '<section class="card"><b>Смешанный лист</b><p class="muted">Отметьте темы — из каждой возьмётся по несколько заданий, вперемешку.</p><div class="row"><span class="meta">Из каждой темы:</span>' + [2, 3, 4].map(n => '<button class="btn small' + (B.per === n ? ' primary' : '') + '" data-per="' + n + '">' + n + '</button>').join('') + '<button class="btn small ghost" id="prWeak">Отметить темы с ошибками</button></div></section>';
    h += '<section class="card theory hwb">' + CHAPTERS.map(c => { const ts = TOPICS.filter(t => t.ch === c.id && t.ch !== 'lg'); if (!ts.length) return ''; const k = ts.filter(t => B.mix[t.id]).length; return '<details' + (B.open === c.id ? ' open' : '') + ' data-ch="' + c.id + '"><summary>' + esc(c.ru) + (k ? ' <span class="pill b">' + k + '</span>' : '') + '</summary>' + ts.map(t => '<button type="button" class="hbrow pb' + (B.mix[t.id] ? ' on' : '') + '" data-mix="' + t.id + '"><span class="nm"><b>' + esc(t.ru) + '</b><span class="muted" lang="fr">' + esc(t.fr) + '</span></span><span class="chk">' + ico('check') + '</span></button>').join('') + '</details>'; }).join('') + '</section>';
    h += '<div class="sticky exfoot"><span class="meta">' + (cnt ? cnt + ' ' + plural(cnt, 'тема', 'темы', 'тем') + ' · ' + cnt * B.per + ' ' + plural(cnt * B.per, 'задание', 'задания', 'заданий') : 'темы не выбраны') + '</span><button class="btn primary" id="prGo"' + (cnt ? '' : ' disabled') + '>Составить лист</button></div>';
  } else if (B.tab === 'a') {
    h += '<section class="card"><b>Вариант Partie 1 — автоматизмы</b><p class="muted">9 коротких вопросов без калькулятора по разным главам, как на экзамене: 20 минут, 6 баллов.' + (DB ? ' Темы, которые ученик ещё не освоил, берутся в первую очередь.' : '') + '</p><div class="row"><button class="btn primary" id="prGo">Составить вариант</button></div></section>';
  } else if (B.tab === 'p') {
    h += '<section class="card"><b>Задача Partie 2</b><select class="inp plain" id="prPb" aria-label="задача"><option value="">Выберите задачу…</option>' + chOpts(c => PROBLEMS.filter(p => p.ch === c.id).map(p => '<option value="' + p.id + '"' + (B.pb === p.id ? ' selected' : '') + '>' + esc(p.ru) + ' · ' + p.pts + ' б.</option>')) + '</select><div class="row" style="margin-top:12px"><button class="btn primary" id="prGo"' + (B.pb ? '' : ' disabled') + '>Составить лист</button></div></section>';
  } else {
    h += '<section class="card"><b>Brevet blanc целиком</b><p class="muted">Partie 1 (9 вопросов, 20 минут, без калькулятора) и Partie 2 (4 задачи, 1 ч 40). На бумаге — как настоящий вариант; 2 балла за оформление ставите вы.</p><div class="row"><button class="btn primary" id="prGo">Составить вариант</button></div></section>';
  }
  const y = window.scrollY; shell(h); if (B.keepY) window.scrollTo(0, y); B.keepY = false;
  const again = () => { B.keepY = true; viewPrint(); };
  $$('[data-tab]').forEach(b => b.onclick = () => { B.tab = b.dataset.tab; viewPrint(); });
  $$('[data-n]').forEach(b => b.onclick = () => { B.n = +b.dataset.n; again(); });
  $$('[data-per]').forEach(b => b.onclick = () => { B.per = +b.dataset.per; again(); });
  $$('[data-mix]').forEach(b => b.onclick = () => { const id = b.dataset.mix; if (B.mix[id]) delete B.mix[id]; else B.mix[id] = 1; again(); });
  $$('details[data-ch]').forEach(d => d.addEventListener('toggle', () => { if (d.open) B.open = d.dataset.ch; else if (B.open === d.dataset.ch) B.open = null; }));
  if ($('#prTopic')) $('#prTopic').onchange = e => { B.topic = e.target.value; again(); };
  if ($('#prPb')) $('#prPb').onchange = e => { B.pb = e.target.value; again(); };
  if ($('#prWeak')) $('#prWeak').onclick = () => { const ws = DB ? TOPICS.filter(t => isWeak(t.id) || (DB.sk[t.id] && DB.sk[t.id].a && !DB.sk[t.id].m)) : []; if (!ws.length) return toast('Тем с ошибками сейчас нет'); B.mix = {}; ws.slice(0, 8).forEach(t => { B.mix[t.id] = 1; }); again(); };
  $('#prGo').onclick = () => {
    let kind = B.tab === 'm' ? 'f' : B.tab, items = [];
    if (B.tab === 'f') { const t = TP(B.topic); if (!t) return; items = prTopicItems(t, B.n); }
    else if (B.tab === 'm') { items = shuffle(Object.keys(B.mix).map(TP).filter(Boolean).flatMap(t => prTopicItems(t, B.per))); }
    else if (B.tab === 'a') items = pickShort(9, P1_PLAN, isShort);
    else if (B.tab === 'p') { if (!PB(B.pb)) return; items = [{ pid: B.pb, seed: rnd() }]; }
    else items = pickShort(9, P1_PLAN, isShort).concat(pickProblems(4));
    if (!items.length) return toast('Не из чего составить лист');
    go('#/pr/' + prSpec(kind, items));
  };
}
ROUTES.push([/^#\/pr$/, () => viewPrint()], [/^#\/pr\/(.+)$/, m => viewSheet(m[1])]);
