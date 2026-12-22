/* ===================== MARKS AND ARROWS OF A SOLUTION =====================
   While a solution is read step by step, the figure of the statement lights up the parts the step speaks about, their names
   in the text and in the formulas take the same colour, and arrows «drawn by hand» show where a term comes from.
   All of it is an addition: a step still has its text and its formula (m / tex) — the printed answers and the review of a
   mock exam use only them. Fields of a step (in the array form [text, formula, unit, { … }] they go into the last object):
     hl:    'BC:1 AM:2w AMN:0 ^BAC:3'  — parts of the figure: a segment, w — thick (a part lying on a longer segment of the
            same colour), a triangle (tinted), an angle ^BAC with its vertex in the middle. Colours: 1 amber, 2 blue, 3 green, 0 neutral.
            Written for the whole question (it.hl) it is on from the first step.
            Works for figures of geoScene: they remember where their named points are (S.pn).
     bal:   ['2x+5=13', '2x=8', '-5']  — the same operation on both sides of an equation (replaces the formula)
     dd:    { pre: 'A=', a: ['2x', '+3'], b: ['x', '-5'], out: ['2x*x', …] }  — «each by each»: arrows from the terms of a to the
            terms of b; out — the products in that order, each in the colour of its arrow; end — what follows them (replaces the formula)
     row:   ['A=', ['2x^2', 1], ['-10x', 2]]  — a formula with coloured terms (replaces the formula)
     cross: ['12', '18', '10', 'OS']  — a/b = c/d with the two diagonals (TeX; shown above the formula)
     same:  ['12', '25', '48', '100', '× 4']  — a/b = c/d where both parts are multiplied (or divided) by the same number: an arrow over and one under (replaces the formula)
     fork:  ['(x-3)(x+5)=0', 'x-3=0', 'x+5=0']  — two cases (replaces the formula)
     jump:  [['80 €', 'было'], '× 1,15', ['92 €', 'стало'], …]  — values and arrows between them (plain text; shown above the formula) */
const MARK_KEYS = ['hl', 'bal', 'dd', 'row', 'cross', 'same', 'fork', 'jump'];
const hlParse = s => String(s || '').split(/\s+/).filter(Boolean).map(t => {
  const m = /^(\^?)([A-Z]{2,3}):([0-3])(w?)$/.exec(t); if (!m) throw new Error('hl «' + t + '»');
  return { ang: !!m[1], n: m[2], c: +m[3], w: !!m[4] };
});
/* names of segments → colour, from all the steps of the solution: a side has one colour from the first step to the last */
function hlNames(it) {
  const o = {};
  [it.hl].concat((it.sol || []).map(s => s.hl)).forEach(h => hlParse(h).forEach(p => { if (!p.ang && p.n.length === 2 && p.c) { o[p.n] = p.c; o[p.n[1] + p.n[0]] = p.c; } }));
  return o;
}
/* the marks of the figure while k steps are open */
function hlAt(it, k) { let h = it.hl || ''; (it.sol || []).slice(0, k).forEach(s => { if (s.hl) h = s.hl; }); return h; }
const hc = (c, x) => (c ? '\\htmlClass{hc' + c + '}{' + x + '}' : x);
/* the names of coloured segments in TeX and in a text */
const hcTex = (tx, nm) => (nm ? tx.replace(/(^|[^A-Za-z\\])([A-Z])(?:\{([A-Z])\}|([A-Z]))(?![A-Za-z])/g, (m, p, a, b, c) => {
  const n = a + (b || c); return nm[n] ? p + hc(nm[n], n) : m;
}) : tx);
const hcMark = (s, nm) => s.replace(/(^|[^A-Za-zА-Яа-яЁё$\\])([A-Z]{2})(?![A-Za-zА-Яа-яЁё])/g, (m, p, n) => (nm[n] ? p + String.fromCharCode(0xE100 + nm[n]) + n + '\uE10F' : m));
/* a text of a step: the names outside the formulas are marked before rt(), inside — as TeX */
function hcText(s, nm) {
  if (!nm || !Object.keys(nm).length) return rt(s);
  const t = String(s).split(/(`[^`\n]*`|\$\$[^$]+\$\$|\$[^$]+\$)/).map((x, i) => {
    if (!(i % 2)) return hcMark(x, nm);
    if (x[0] === '`') return x;
    const y = x.startsWith('$$') ? hcTex(x.slice(2, -2), nm) : hcTex(mi(x.slice(1, -1)).replace(/\\dfrac/g, '\\frac'), nm);
    return '$$' + y + '$$';
  }).join('');
  return rt(t).replace(/([\uE101-\uE103])([A-Z]{2})\uE10F/g, (m, c, n) => '<b class="hc' + (c.charCodeAt(0) - 0xE100) + '">' + n + '</b>');
}
/* one term of a coloured formula: its sign belongs to it */
function termTex(x, first) {
  const m = /^([+-])(.*)$/.exec(x.trim()), t = mi(m ? m[2] : x.trim());
  return !m || (first && m[1] === '+') ? t : first ? '-' + t : '{}' + m[1] + t;
}
const rowTex = r => { let first = true; return r.map(p => {
  if (typeof p === 'string') { first = /[=(]\s*$/.test(p); return mi(p); }
  const s = hc(p[1], (p[2] ? '\\htmlClass{' + p[2] + '}{' : '') + termTex(p[0], first) + (p[2] ? '}' : '')); first = false; return s;
}).join(''); };
/* arrows: { f, t — classes of the two ends; fs, ts — sides (t top, b bottom, l left, r right); h — how far the curve goes out;
   c — colour; d — its turn (each next arrow starts when the one before has come); lab — a label } */
const arBox = (cls, html, ar, pad) => '<div class="arb ' + cls + '"' + (pad ? ' style="--pad:' + Math.round(pad) + 'px"' : '') + ' data-ar="' + esc(JSON.stringify(ar)) + '"><div class="arin">' + html + '</div></div>';
function marksHtml(s) {
  if (s.bal) {
    const [a, b, op] = s.bal, [l1, r1] = a.split('='), [l2, r2] = b.split('='), q = (n, x) => '\\htmlClass{q' + n + '}{' + mi(x) + '}';
    const lab = op.replace(/^-/, '− ').replace(/^([+÷])/, '$1 ').replace(/\./g, ',').replace(/-/g, '−');
    return arBox('bal', K('\\begin{aligned}' + q(0, l1) + '&=' + q(1, r1) + '\\\\[20px]' + q(2, l2) + '&=' + q(3, r2) + '\\end{aligned}'),
      [{ f: 'q0', fs: 'l', t: 'q2', ts: 'l', h: 26, c: 1, d: 0, lab }, { f: 'q1', fs: 'r', t: 'q3', ts: 'r', h: 26, c: 1, d: 0, lab }], 36 + lab.length * 9.5);
  }
  if (s.dd) {
    const { pre, a, b, out, end } = s.dd, ar = [], sum = pre && !/=$/.test(pre);
    const br = (t, k) => (t.length > 1 ? '(' : '') + t.map((x, i) => '\\htmlClass{' + k + i + '}{' + hc(k === 'u' ? i + 1 : 0, termTex(x, !i && !(sum && k === 'u'))) + '}').join('') + (t.length > 1 ? ')' : '');
    a.forEach((x, i) => b.forEach((y, j) => ar.push({ f: 'u' + i, fs: i ? 'b' : 't', t: 'v' + j, ts: i ? 'b' : 't', h: 0, c: i + 1, d: ar.length })));
    return arBox('dd' + (a.length > 1 ? ' two' : ''), K((pre ? mi(pre) : '') + br(a, 'u') + br(b, 'v')), ar) +
      (out ? '<div class="trs"><span>' + K('=') + '</span>' + out.map((x, i) => '<span class="hc' + (Math.floor(i / b.length) + 1) + '">' + K(termTex(x, !i)) + '</span>').join('') + (end ? '<span>' + K(mi(end)) + '</span>' : '') + '</div>' : '');
  }
  if (s.row) return '<div class="mth">' + K(rowTex(s.row)) + '</div>';
  if (s.cross) {
    const [a, b, c, d] = s.cross, q = (n, x) => '\\htmlClass{q' + n + '}{' + x + '}', kn = !/[A-Z]/.test(b + c);   /* the diagonal where both lengths are known goes first */
    const A = { f: 'q1', t: 'q2', c: 1, d: kn ? 0 : 1 }, B = { f: 'q0', t: 'q3', c: 1, d: kn ? 1 : 0 };
    (kn ? B : A).c = 2;
    return arBox('crs', K('\\dfrac{' + q(0, a) + '}{' + q(1, b) + '}\\qquad\\htmlClass{eqh}{=}\\qquad\\dfrac{' + q(2, c) + '}{' + q(3, d) + '}'), [A, B].map(x => Object.assign(x, { fs: 'r', ts: 'l', h: 0 })));
  }
  if (s.same) {
    const [a, b, c, d, op] = s.same, q = (n, x) => '\\htmlClass{q' + n + '}{' + mi(x) + '}';
    return arBox('sam', K('\\dfrac{' + q(0, a) + '}{' + q(1, b) + '}\\qquad=\\qquad\\dfrac{' + q(2, c) + '}{' + q(3, d) + '}'),
      [{ f: 'q0', fs: 't', t: 'q2', ts: 't', h: 24, c: 1, d: 0, lab: op }, { f: 'q1', fs: 'b', t: 'q3', ts: 'b', h: 24, c: 1, d: 0, lab: op }]);
  }
  if (s.fork) return arBox('frk', '<div class="q0">' + K(mi(s.fork[0])) + '</div><div class="frr"><div class="q1">' + K(mi(s.fork[1])) + '</div><span>или</span><div class="q2">' + K(mi(s.fork[2])) + '</div></div>',
    [{ f: 'q0', fs: 'b', t: 'q1', ts: 't', h: 14, c: 1, d: 0 }, { f: 'q0', fs: 'b', t: 'q2', ts: 't', h: 14, c: 2, d: 1 }]);
  if (s.jump) return arBox('jmp', s.jump.map((x, i) => (i % 2 ? '' : '<div class="jv"><b class="j' + i + '">' + esc(x[0]) + '</b><span>' + esc(x[1] || '') + '</span></div>')).join(''),
    s.jump.map((x, i) => (i % 2 ? { f: 'j' + (i - 1), fs: 't', t: 'j' + (i + 1), ts: 't', h: 26, c: 1, d: (i - 1) / 2, lab: x } : null)).filter(Boolean));
  return '';
}
/* the formula of a step on screen: with arrows and colours where the step has them */
function stepRich(s, nm) {
  const mk = marksHtml(s), over = s.bal || (s.dd && s.dd.out) || s.row || s.same || s.fork;
  return (s.ru ? '<div>' + hcText(s.ru, nm) + '</div>' : '') + mk +
    (over ? '' : (s.m ? '<div class="mth">' + K(hcTex(mi(s.m), nm) + unitTex(s.u)) + '</div>' : '') + (s.tex ? '<div class="mth">' + K(hcTex(s.tex, nm)) + '</div>' : '')) +
    (s.svg ? '<div class="figw">' + s.svg + '</div>' : '');
}

/* ---------- drawing ---------- */
const NSV = 'http://www.w3.org/2000/svg';
const svgEl = (tag, at) => { const e = document.createElementNS(NSV, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
let AR_RO = null;
/* one box: the ends are measured, the curves go over the formula; move — the arrows are drawn one after another */
function arDraw(box, move) {
  const inn = box.firstElementChild;
  /* «both sides»: no room for the two labels beside the arcs (a small phone) — they go inside, between the two lines */
  box.classList.remove('nar'); if (box.scrollWidth > box.clientWidth + 1) box.classList.add('nar');
  const nar = box.classList.contains('nar') && box.classList.contains('bal'), R = inn.getBoundingClientRect(); if (!R.width) return;
  const old = $('svg.arrows', inn); if (old) old.remove();
  const sv = svgEl('svg', { class: 'arrows' + (move ? ' move' : ''), width: R.width, height: R.height, viewBox: '0 0 ' + R.width + ' ' + R.height, 'aria-hidden': 'true' });
  const n1 = v => v.toFixed(1);
  JSON.parse(box.dataset.ar).forEach(a => {
    const end = (cls, s) => { const b = $('.' + cls, inn).getBoundingClientRect(), g = 5, cx = (b.left + b.right) / 2 - R.left, cy = (b.top + b.bottom) / 2 - R.top, k = box.classList.contains('jmp') ? 0 : Math.min(6, b.height * .16);
      return s === 't' ? { x: cx, y: b.top - R.top + k - 3 } : s === 'b' ? { x: cx, y: b.bottom - R.top - k + 3 } : s === 'l' ? { x: b.left - R.left - g, y: cy } : { x: b.right - R.left + g, y: cy }; };
    const p = end(a.f, a.fs), q = end(a.t, a.ts), dx = q.x - p.x, dy = q.y - p.y;
    let c1, c2, lx, ly, anc = 'middle';
    if (/[lr]/.test(a.fs) && a.fs === a.ts) {                     /* both on the same side: an arc beside two lines */
      const s = a.fs === 'l' ? -1 : 1, x = s < 0 ? Math.min(p.x, q.x) - a.h * (nar ? .8 : 1) : Math.max(p.x, q.x) + a.h * (nar ? .8 : 1);
      c1 = { x, y: p.y + dy * .12 }; c2 = { x: x + s * 2, y: q.y - dy * .1 }; lx = x + s * 2; ly = p.y + dy * .52 + 5; anc = s < 0 ? 'end' : 'start';
      if (nar) { lx = (s < 0 ? Math.max(p.x, q.x) : Math.min(p.x, q.x)) - s * 6; ly = p.y + dy * .5 + 5; anc = s < 0 ? 'start' : 'end'; }
    } else if (/[tb]/.test(a.fs) && a.fs === a.ts) {              /* over or under a line: the further, the higher */
      const s = a.fs === 't' ? -1 : 1, h = a.h || 5 + Math.min(34, Math.abs(dx) * .32);
      c1 = { x: p.x + dx * .1, y: p.y + s * h }; c2 = { x: q.x - dx * .16, y: q.y + s * h }; lx = p.x + dx / 2; ly = s < 0 ? Math.min(p.y, q.y) - h * .75 - 7 : Math.max(p.y, q.y) + h * .75 + 17;
    } else if (a.fs === 'b') { c1 = { x: p.x + dx * .15, y: p.y + a.h }; c2 = { x: q.x - dx * .1, y: q.y - a.h }; }
    else { c1 = { x: p.x + dx * .3, y: p.y + dy * .22 }; c2 = { x: p.x + dx * .7, y: p.y + dy * .82 }; }
    const g = svgEl('g', { class: 'ar hc' + a.c, style: '--n:' + a.d }), d = 'M' + n1(p.x) + ' ' + n1(p.y) + 'C' + [c1.x, c1.y, c2.x, c2.y, q.x, q.y].map(n1).join(' ');
    let ux = q.x - c2.x, uy = q.y - c2.y; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
    const wing = (t, r) => n1(q.x - r * (ux * Math.cos(t) - uy * Math.sin(t))) + ' ' + n1(q.y - r * (ux * Math.sin(t) + uy * Math.cos(t)));
    g.append(svgEl('path', { d, pathLength: 1, class: 'arl' }), svgEl('path', { d: 'M' + wing(.5, 8.5) + 'L' + n1(q.x) + ' ' + n1(q.y) + 'L' + wing(-.58, 7.5), class: 'arh' }));
    if (a.lab) { const t = svgEl('text', { x: n1(lx), y: n1(ly), 'text-anchor': anc }); t.textContent = a.lab; g.append(t); }
    sv.append(g);
  });
  inn.append(sv);
}
/* the figure: coloured segments, a tint, an angle — under the letters */
function hlDraw(svg, hl, move) {
  const g = $('g[data-pn]', svg); if (!g) return false;
  $$('.fhx', g).forEach(e => e.remove());
  const P = {}; g.dataset.pn.split(' ').forEach(s => { const [n, x, y] = s.split(','); P[n] = { x: +x, y: +y }; });
  const top = svgEl('g', { class: 'fhx' + (move ? ' move' : '') }), low = svgEl('g', { class: 'fhx' }), L = hlParse(hl).filter(p => [...p.n].every(c => P[c]));
  L.sort((a, b) => a.w - b.w).forEach(p => {
    const q = [...p.n].map(c => P[c]);
    if (p.ang) {
      const v = q[1], dir = t => { const l = Math.hypot(t.x - v.x, t.y - v.y) || 1; return { x: (t.x - v.x) / l, y: (t.y - v.y) / l }; }, a = dir(q[0]), b = dir(q[2]), r = 26;
      top.append(svgEl('path', { d: 'M' + v.x + ' ' + v.y + 'L' + (v.x + a.x * r) + ' ' + (v.y + a.y * r) + 'A' + r + ' ' + r + ' 0 0 ' + (a.x * b.y - a.y * b.x > 0 ? 1 : 0) + ' ' + (v.x + b.x * r) + ' ' + (v.y + b.y * r) + 'Z', class: 'fha hc' + p.c }));
    } else if (q.length === 3) low.append(svgEl('path', { d: 'M' + q.map(t => t.x + ' ' + t.y).join('L') + 'Z', class: 'fht hc' + p.c }));
    else top.append(svgEl('line', { x1: q[0].x, y1: q[0].y, x2: q[1].x, y2: q[1].y, pathLength: 1, class: 'fhs hc' + p.c + (p.w ? ' w' : '') }));
  });
  g.prepend(low); g.insertBefore(top, $$('text', g).find(t => t.parentNode === g) || null);
  return true;
}
/* after a solution (or its next step) has been put on the page: box — where the solution is, svg — the figure of the statement */
function marksMount(it, k, box, svg) {
  const last = $$('.stp', box).pop();
  if (!AR_RO && window.ResizeObserver) AR_RO = new ResizeObserver(es => es.forEach(e => { const b = e.target.parentNode; if (!b || !b.isConnected) AR_RO.unobserve(e.target); else if (e.target.dataset.w !== e.contentRect.width.toFixed(0)) { e.target.dataset.w = e.contentRect.width.toFixed(0); arDraw(b, false); } }));
  $$('.arb', box).forEach(b => { const i = b.firstElementChild; arDraw(b, last && last.contains(b)); i.dataset.w = i.getBoundingClientRect().width.toFixed(0); if (AR_RO) AR_RO.observe(i); });
  if (svg) hlDraw(svg, hlAt(it, k), hlAt(it, k) !== hlAt(it, k - 1) || k === 1);
}
