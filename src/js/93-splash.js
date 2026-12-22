/* ===================== THE SPLASH (owner's decisions of 17.12.2026 and 22.12.2026) =====================
   Shown at the first start of the day: it is in the markup (src/page.html), before any script; at the next starts of the same day
   a small script in <head> hides it (LS 'splashday'), and the app opens at once — also after a self-update.
   It lies on a French copybook ruling (Seyès), stays 6 seconds from the start of loading and until everything has loaded
   (fonts, icons, the first screen under it), then fades out. A touch skips it at any moment, from the very start.
   A scene is a short solution «как в тетради»: rows one under another, the «=» signs in one column, signs appear
   step by step, arrows are «drawn by hand». The colour tells where a term came from: amber (c1) and blue (c2) —
   the arrow and the terms that came out of it. One of six scenes, at random, but not the last one
   (LS 'splash'); for checks — ?scene=1…6 (shown at any time). Reduced motion — the last frame at once, without animation.
   The automatic checks (tools/check.js, tests/pdf.js) open the app with window.__noSplash: no splash. */
const SPLASH_MS = 6000;
const splashDay = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };   /* the same as in <head> of page.html */
/* the scenes are timed in seconds of a 6-second plan; the real time is fitted to what is left of the 6 seconds after loading (splashRun) */

/* A row — signs separated by spaces; «sign/c1», «sign/c2» — amber, blue.
   x — the unknown (italic); + − = × — operators; ( ) — brackets; ² — a square; √ — a root over the next sign; ● — a ball;
   {a_b|c_d} — a fraction: numerator «a b» over denominator «c d» (signs separated by «_»).
   A point: [row, sign (or [from, to] — the middle of several), side 't' top | 'b' bottom | 'l' left | 'r' right, part of a fraction
   'n0', 'd2' (numerator / denominator, sign number)].
   arrows: [from, to, bend, colour, start (s), duration (s), own: a curve { c1: [dx, dy] from the start, c2: [dx, dy] from the end } and/or { out: time } — the arrow goes out at that time
   (so that two arrows never cross on the screen)]; steps: [row, from sign, to sign (or 'n', 'bar', 'd0:1' — a part of a
   fraction), time (s)]; gaps: space above each row; center: rows centred instead of aligned on «=»; title: when the name appears;
   cross: arrows may cross (only Thalès; tools/check.js checks that nowhere else two arrows on the screen cross or strike a sign). */
const SCENES = [
  { name: 'pythagore', // BC² = AB² + AC² = 3² + 4² = 25, BC = √25 = 5
    rows: ['BC ² = AB ² + AC ²', '= 3/c1 ²/c1 + 4/c2 ²/c2', '= 25', 'BC = √ 25 = 5'],
    gaps: [0, 50, 26, 30],
    arrows: [[[0, [3, 4], 'b'], [1, [1, 2], 't'], 20, 'c1', 0.9, 0.8], [[0, [6, 7], 'b'], [1, [4, 5], 't'], 20, 'c2', 2.0, 0.8]],
    steps: [[0, 0, 7, 0], [1, 0, 0, 0.5], [1, 1, 2, 1.7], [1, 3, 5, 2.8], [2, 0, 1, 3.3], [3, 0, 3, 3.9], [3, 4, 5, 4.3]], title: 4.9 },
  { name: 'thales', // AM/AB = AN/AC; 2/6 = 3/AC; produit en croix: AC = 6 × 3 / 2 = 9; «AC =» and the bar first, the amber cross gives the numerator, the blue one the denominator
    rows: ['{AM|AB} = {AN|AC}', '{2/c2|6/c1} = {3/c1|AC/c2}', 'AC = {6/c1_×/c1_3/c1|2/c2}', 'AC = 9'],
    gaps: [0, 30, 34, 30],
    arrows: [[[1, 0, 'r', 'd0'], [1, 2, 'l', 'n0'], 0, 'c1', 1.5, 0.8, { c1: [64, 10], c2: [-6, 40] }],   /* under the «=», up on its right: */
      [[1, 0, 'r', 'n0'], [1, 2, 'l', 'd0'], 0, 'c2', 2.6, 0.8, { c1: [64, -10], c2: [-6, -40] }]],  /* a line across «=» would read «≠» */
    cross: true,   /* the only scene where two arrows cross: the cross IS the «produit en croix» (owner, 17.12.2026) */
    steps: [[0, 0, 2, 0], [1, 0, 0, 0.5], [1, 1, 2, 0.8], [2, 0, 1, 1.2], [2, 2, 'bar', 1.2], [2, 2, 'n', 2.3], [2, 2, 'd0', 3.4], [3, 0, 2, 4.1]], title: 4.9 },
  { name: 'pourcentages', // −25 %: 80 × (1 − 25/100) = 80 × (1 − 0,25) = 80 × 0,75 = 60
    rows: ['80 × ( 1 − {25|100} )', '= 80 × ( 1 − 0,25/c1 )', '= 80 × 0,75/c2', '= 60'],
    gaps: [0, 44, 46, 26],
    arrows: [[[0, 5, 'b'], [1, 6, 't'], 18, 'c1', 1.0, 0.9], [[1, [3, 7], 'b'], [2, 3, 't'], 22, 'c2', 2.5, 0.9]],
    steps: [[0, 0, 6, 0], [1, 0, 5, 0.5], [1, 7, 7, 0.5], [1, 6, 6, 1.9], [2, 0, 2, 2.2], [2, 3, 3, 3.4], [3, 0, 1, 4.0]], title: 4.9 },
  { name: 'developper', // (x + 3)(2x − 1) = 2x² − x + 6x − 3 = 2x² + 5x − 3
    rows: ['( x + 3 ) ( 2 x − 1 )', '= 2/c1 x/c1 ²/c1 −/c1 x/c1 + 6/c2 x/c2 −/c2 3/c2', '= 2 x ² + 5 x − 3'],
    gaps: [0, 50, 28],
    arrows: [[[0, 1, 't'], [0, [6, 7], 't'], 40, 'c1', 0.6, 0.7], [[0, 1, 't'], [0, [8, 9], 't'], 64, 'c1', 1.5, 0.7],
      [[0, 3, 'b'], [0, [6, 7], 'b'], 16, 'c2', 2.4, 0.7], [[0, 3, 'b'], [0, [8, 9], 'b'], 38, 'c2', 3.3, 0.7]],
    steps: [[0, 0, 10, 0], [1, 0, 3, 1.3], [1, 4, 5, 2.2], [1, 6, 8, 3.1], [1, 9, 10, 4.0], [2, 0, 8, 4.5]], title: 5.1 },
  { name: 'equation', // 5x − 3 = 2x + 9; 5x − 2x = 9 + 3; 3x = 12; x = 12/3 = 4
    rows: ['5 x − 3 = 2 x + 9', '5 x −/c1 2/c1 x/c1 = 9 +/c2 3/c2', '3 x = 12', 'x = {12|3} = 4'],
    gaps: [0, 56, 26, 28],
    /* the two arrows would cross (−2x goes to the left, +3 to the right): the amber one goes out before the blue one (owner, 17.12.2026) */
    arrows: [[[0, [5, 6], 'b'], [1, [3, 4], 't'], 22, 'c1', 0.9, 0.8, { out: 2.0 }], [[0, 3, 'b'], [1, 8, 't'], 22, 'c2', 2.4, 0.8]],
    steps: [[0, 0, 8, 0], [1, 0, 1, 0.5], [1, 2, 4, 1.7], [1, 5, 6, 1.9], [1, 7, 8, 3.2], [2, 0, 3, 3.6], [3, 0, 2, 4.0], [3, 3, 4, 4.4]], title: 4.9 },
  { name: 'probabilites', // 3 yellow balls and 5 blue ones: P(J) = 3/(3 + 5) = 3/8
    rows: ['●/c1 ●/c1 ●/c1 ●/c2 ●/c2 ●/c2 ●/c2 ●/c2', 'P ( J ) = {3/c1|3/c1_+_5/c2}', '= {3|8}'],
    gaps: [0, 60, 30], center: [0],
    arrows: [[[0, [0, 2], 'b'], [1, 5, 't', 'n0'], 30, 'c1', 1.3, 1.0], [[0, [6, 7], 'b'], [1, 5, 'r', 'd2'], 0, 'c2', 2.7, 1.0, { c1: [34, 70], c2: [46, 0] }]],
    steps: [[0, 0, 2, 0], [0, 3, 7, 0.3], [1, 0, 4, 0.7], [1, 5, 'bar', 1.0], [1, 5, 'n', 2.3], [1, 5, 'd0:1', 2.3], [1, 5, 'd2', 3.7], [2, 0, 1, 4.2]], title: 4.9 }
];

let splashGone = false, splashScene = '', splashFit = () => {};
const splashWaiters = [];
const afterSplash = fn => { if (splashGone) fn(); else splashWaiters.push(fn); };
const splashReduce = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

function splashPick() {
  const forced = +(new URLSearchParams(location.search).get('scene') || 0);
  if (forced >= 1 && forced <= SCENES.length) return forced - 1;
  const last = LS.get('splash', -1);
  let i = Math.floor(Math.random() * (SCENES.length - 1));
  if (last >= 0 && i >= last) i++;
  LS.set('splash', i);
  return i;
}

/* layout by the real widths of the signs, then the animation (Web Animations) */
function splashRun() {
  const svg = document.getElementById('spEx');
  if (!svg || svg.childNodes.length) return;
  const sc = SCENES[splashPick()];
  svg.dataset.scene = splashScene = sc.name;
  const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g');
  svg.appendChild(g);
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); g.appendChild(e); return e; };
  const kind = t => (t === 'x' ? 'v' : /^[+−=]$/.test(t) ? 'op' : t === '×' ? 'op mul' : /^[()]$/.test(t) ? 'par' : t === '²' ? 'sq' : t === '√' ? 'rad' : t === '●' ? 'ball' : t[0] === '{' ? 'frac' : 'n');
  const gap = (a, b) => {
    if (a.k === 'ball' && b.k === 'ball') return 12;
    if ((/op/.test(a.k) && !/mul/.test(a.k)) || (/op/.test(b.k) && !/mul/.test(b.k))) return a.k === 'frac' || b.k === 'frac' ? 24 : 12;
    if (/mul/.test(a.k) || /mul/.test(b.k)) return 6;
    if (b.k === 'sq') return 1;
    if (a.k === 'rad') return 1;
    if ((a.k === 'par' && b.k === 'v') || (a.k === 'v' && b.k === 'par')) return 4;
    if (a.k === 'frac' || b.k === 'frac') return 6;
    return 2;
  };
  /* a sign: its elements, width, and its box relative to the baseline (top < 0) */
  const sign = (src, small) => {
    const [t, c] = src[0] === '{' ? [src, ''] : src.split('/'), o = { t, k: kind(t), c: c || '', els: [] };
    if (o.k === 'ball') { o.w = 26; o.top = -29; o.bot = -3; o.els.push(mk('circle', { r: 13, class: 'ball ' + o.c })); return o; }
    if (o.k === 'rad') { o.w = 28; o.top = -48; o.bot = 6; o.els.push(mk('path', { class: 'ink' })); return o; }
    if (o.k === 'frac') {
      const [n, d] = t.slice(1, -1).split('|').map(s => s.split('_').map(x => sign(x, true)));
      const row = a => { let w = 0; a.forEach((q, i) => { w += (i ? gap(a[i - 1], q) : 0) + q.w; }); return w; };
      Object.assign(o, { n, d, nw: row(n), dw: row(d), bar: mk('path', { class: 'ink' }) });
      o.w = Math.max(o.nw, o.dw) + 10; o.top = -60; o.bot = 34;
      o.els = [o.bar].concat(...n.map(q => q.els), ...d.map(q => q.els));
      return o;
    }
    const el = mk('text', { class: (o.k + ' ' + o.c + (small ? ' sm' : '')).trim() });
    el.textContent = o.k === 'sq' ? '2' : t;
    o.els.push(el); o.w = el.getComputedTextLength();
    o.top = o.k === 'sq' ? -52 : small ? -31 : -40; o.bot = small ? 5 : 8;
    return o;
  };
  const rows = sc.rows.map(src => {
    const toks = src.split(' ').map(s => sign(s));
    const eq = toks.findIndex(o => o.t === '=');
    let w = 0; const xs = toks.map((o, i) => { w += i ? gap(toks[i - 1], o) : 0; const x = w; w += o.w; return x; });
    return { toks, eq, xs, w, top: Math.min(...toks.map(o => o.top)), bot: Math.max(...toks.map(o => o.bot)) };
  });
  /* the «=» column: what is left of the first «=» ends at the column; a row without «=» starts right of it (as in a notebook) */
  const eqW = 30;
  const L = Math.max(0, ...rows.map(r => (r.eq > 0 ? r.xs[r.eq] - 12 : 0)));
  const Rt = Math.max(...rows.map((r, ri) => ((sc.center || []).includes(ri) ? 0 : r.eq >= 0 ? r.w - r.xs[r.eq] : eqW + 12 + r.w)));
  const total = L + 12 + Rt, cx0 = -total / 2;
  let y = 0;
  rows.forEach((r, ri) => {
    y += ri ? rows[ri - 1].bot + (sc.gaps[ri] || 28) - r.top : 0;
    r.y = y;
    const x0 = (sc.center || []).includes(ri) ? -r.w / 2 : r.eq >= 0 ? cx0 + L + 12 - r.xs[r.eq] : cx0 + L + 12 + eqW + 12;
    r.toks.forEach((o, i) => place(o, x0 + r.xs[i], y));
  });
  function place(o, x, yb) {
    o.x = x; o.y = yb;
    if (o.k === 'ball') { o.els[0].setAttribute('cx', (x + 13).toFixed(1)); o.els[0].setAttribute('cy', (yb - 16).toFixed(1)); return; }
    if (o.k === 'rad') return;
    if (o.k === 'frac') {
      const ax = yb - 15;
      o.bar.setAttribute('d', `M${(x + 1).toFixed(1)} ${ax} H${(x + o.w - 1).toFixed(1)}`);
      let nx = x + (o.w - o.nw) / 2; o.n.forEach((q, i) => { if (i) nx += gap(o.n[i - 1], q); place(q, nx, ax - 12); nx += q.w; });
      let dx = x + (o.w - o.dw) / 2; o.d.forEach((q, i) => { if (i) dx += gap(o.d[i - 1], q); place(q, dx, ax + 12 + 31); dx += q.w; });
      return;
    }
    const el = o.els[0];
    el.setAttribute('x', x.toFixed(1));
    el.setAttribute('y', (yb - (o.k.startsWith('op') ? (el.classList.contains('sm') ? 2 : 3) : o.k === 'sq' ? 24 : 0)).toFixed(1));
  }
  /* roots: a tick and a bar over the next sign */
  rows.forEach(r => r.toks.forEach((o, i) => {
    if (o.k !== 'rad') return;
    const nx = r.toks[i + 1], top = r.y - 46, x = o.x;
    o.els[0].setAttribute('d', `M${x + 2} ${r.y - 18} L${x + 8} ${r.y - 22} L${x + 16} ${r.y + 4} L${x + 26} ${top} H${(nx.x + nx.w + 3).toFixed(1)}`);
  }));
  /* the box of a sign or of a part of a fraction */
  const box = (o) => ({ x1: o.x, x2: o.x + o.w, top: o.y + o.top, bot: o.y + o.bot, v: o.k === 'v' });
  const pt = ([ri, ti, side, part]) => {
    const r = rows[ri];
    let bs;
    if (part) { const f = r.toks[ti], q = f[part[0]][+part.slice(1)]; bs = [box(q)]; } else bs = (Array.isArray(ti) ? r.toks.slice(ti[0], ti[1] + 1) : [r.toks[ti]]).map(box);
    const b = { x1: Math.min(...bs.map(q => q.x1)), x2: Math.max(...bs.map(q => q.x2)), top: Math.min(...bs.map(q => q.top)), bot: Math.max(...bs.map(q => q.bot)) };
    const cx = (b.x1 + b.x2) / 2 + (bs.length === 1 && bs[0].v ? 2 : 0), cy = (b.top + b.bot) / 2;
    return { x: side === 'l' ? b.x1 - 7 : side === 'r' ? b.x2 + 7 : cx, y: side === 't' ? b.top - 6 : side === 'b' ? b.bot + 7 : cy, side };
  };
  const f1 = v => v.toFixed(1);
  const arrows = sc.arrows.map(([a, b, h, cls, at, dur, own]) => {
    const p = pt(a), q = pt(b);
    let c1, c2;
    if (own && own.c1) { c1 = { x: p.x + own.c1[0], y: p.y + own.c1[1] }; c2 = { x: q.x + own.c2[0], y: q.y + own.c2[1] }; }   /* a curve of its own: control points from both ends */
    else if (/[tb]/.test(p.side) && /[tb]/.test(q.side)) {
      const dy1 = p.side === 't' ? -h : h, dy2 = q.side === 't' ? -h : h;
      c1 = { x: p.x + (q.x - p.x) * 0.12, y: p.y + dy1 }; c2 = { x: q.x - (q.x - p.x) * 0.12, y: q.y + dy2 };
    } else {
      /* a gentle bow, across the line from p to q */
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len * h, ny = dx / len * h;
      c1 = { x: p.x + dx * 0.3 + nx, y: p.y + dy * 0.3 + ny }; c2 = { x: p.x + dx * 0.7 + nx, y: p.y + dy * 0.7 + ny };
      if (/[tb]/.test(p.side)) c1 = { x: p.x, y: p.y + (p.side === 't' ? -h : h) * 1.5 };
    }
    const line = mk('path', { class: 'arr ' + cls, d: `M${f1(p.x)} ${f1(p.y)} C${f1(c1.x)} ${f1(c1.y)} ${f1(c2.x)} ${f1(c2.y)} ${f1(q.x)} ${f1(q.y)}` });
    const ang = Math.atan2(q.y - c2.y, q.x - c2.x), Lh = 11, sp = 0.5;
    const e = k => `${f1(q.x - Lh * Math.cos(ang + k))} ${f1(q.y - Lh * Math.sin(ang + k))}`;
    const head = mk('path', { class: 'arr ' + cls, d: `M${e(-sp)} L${f1(q.x)} ${f1(q.y)} L${e(sp)}` });
    return { line, head, at, dur, out: own && own.out };
  });
  /* the frame: what was drawn, with a margin; the unit is the same in every scene (340 units = the width of the splash) */
  const bb = g.getBBox(), pad = 10;
  const vb = [bb.x - pad, bb.y - pad, bb.width + 2 * pad, bb.height + 2 * pad];
  svg.setAttribute('viewBox', vb.map(f1).join(' '));
  splashFit = () => {
    /* as large as the screen allows: the width of the screen, the height without the title, the bar and the hint;
       a sign of 50 units — not larger than ~52 px on a phone and ~80 px on a tablet */
    const sp = document.getElementById('splash'), cs = getComputedStyle(sp);
    const W = sp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = sp.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const k = Math.max(0.25, Math.min(W * 0.92 / vb[2], (H - (H < 500 ? 200 : 230)) / vb[3], Math.max(1, Math.min(1.6, W / 380))));
    svg.style.width = (vb[2] * k).toFixed(0) + 'px'; svg.style.height = (vb[3] * k).toFixed(0) + 'px'; svg.style.maxHeight = 'none';
  };
  splashFit(); addEventListener('resize', splashFit);
  const title = document.getElementById('spTitle'), sub = document.getElementById('spSub');
  if (splashReduce() || typeof svg.animate !== 'function') {
    /* the last frame: an arrow that goes out is not there */
    for (const a of arrows) if (a.out) a.line.style.opacity = a.head.style.opacity = '0';
    return;
  }
  /* the plan is 6 seconds long; the scripts take a moment to load, so it goes a little faster */
  const TS = Math.max(.7, Math.min(1, (SPLASH_MS - performance.now() - 250) / 6000));
  const T = s => s * TS * 1000;
  const fade = (els, at, dy) => els.forEach((el, k) => el.animate([{ opacity: 0, transform: `translateY(${dy === undefined ? 8 : dy}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 600, delay: T(at + k * 0.06), easing: 'ease-out', fill: 'both' }));
  for (const a of arrows) {
    const Ll = a.line.getTotalLength(), H = a.head.getTotalLength();
    /* the gap is longer than the line: otherwise the next dash of zero length with a round cap shows as a dot (Safari) */
    a.line.style.strokeDasharray = Ll + ' ' + (Ll + 20); a.head.style.strokeDasharray = H + ' ' + (H + 20);
    /* and before its start the arrow is hidden completely */
    a.line.style.opacity = a.head.style.opacity = '0';
    a.line.animate([{ strokeDashoffset: Ll, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: T(a.dur), delay: T(a.at), easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    a.head.animate([{ strokeDashoffset: H, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 300, delay: T(a.at + a.dur), easing: 'ease-out', fill: 'forwards' });
    if (a.out) for (const el of [a.line, a.head]) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: T(a.out), easing: 'ease-in', fill: 'forwards' });
  }
  for (const [ri, i, j, at] of sc.steps) {
    const r = rows[ri];
    let els;
    if (typeof j === 'string') {
      const f = r.toks[i];
      if (j === 'bar') els = [f.bar];
      else if (j === 'n') els = [].concat(...f.n.map(q => q.els));
      else { const [a, b] = j.slice(1).split(':').map(Number); els = [].concat(...f.d.slice(a, (b === undefined ? a : b) + 1).map(q => q.els)); }
    } else els = [].concat(...r.toks.slice(i, j + 1).map(o => o.els));
    fade(els, at, ri ? 8 : 6);
  }
  fade([title], sc.title || 4.9); fade([sub], (sc.title || 4.9) + 0.3);
}
function splashStart() {
  const go = () => { try { splashRun(); } catch (e) { /* without the scene the splash still works */ } };
  /* the widths of the signs are measured once the font is there (it is built in — a fraction of a second); not longer than 800 ms */
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('600 50px "Lora B"'), new Promise(r => setTimeout(r, 800))]).then(go, go);
  else go();
}
function splashHide() {
  const el = document.getElementById('splash');
  const finish = (now) => {
    if (splashGone) return;
    splashGone = true;
    removeEventListener('resize', splashFit);
    if (el) {
      const reduce = splashReduce();
      el.classList.add('loaded');
      setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), reduce ? 0 : 500); }, reduce || now === true ? 0 : 200);
    }
    splashWaiters.splice(0).forEach(fn => { try { fn(); } catch (e) { /* not important */ } });
  };
  if (window.__noSplash || document.documentElement.classList.contains('nosplash')) { if (el) el.remove(); splashGone = true; splashWaiters.splice(0).forEach(fn => fn()); return; }
  LS.set('splashday', splashDay());
  splashStart();
  const loaded = new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const icon = new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = 'icon-192-v2.png'; });   /* the icon — into the browser's cache */
  const after = ms => new Promise(r => setTimeout(r, Math.max(0, ms - performance.now())));
  const ready = Promise.all([loaded, fonts, icon]);
  ready.then(() => after(SPLASH_MS)).then(finish, finish);
  setTimeout(finish, 15000);   /* whatever happens, the splash does not stay for ever */
  /* a touch at any moment opens the app at once (also a touch made while the page was still loading: __spTap, page.html).
     «click», not «pointerup»: the click of this very touch lands on the splash, not on a button of the app under it */
  if (!el) return;
  if (window.__spTap) return void finish(true);
  const go = e => { if (e.type === 'keydown' && !/^(Enter| |Escape)$/.test(e.key)) return; e.preventDefault(); finish(true); };
  el.addEventListener('click', go); addEventListener('keydown', go);
  afterSplash(() => removeEventListener('keydown', go));
}
