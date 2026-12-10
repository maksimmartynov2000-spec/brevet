/* ===================== SCRATCH: blocks, interpreter, pictures (no DOM, runs in the tests too) =====================
   The blocks are those of Scratch 3 in French, with the labels of the official translation (scratch-l10n, editor/blocks/fr.json
   and editor/extensions/fr.json): «avancer de 10 pas», «tourner ↻ de 15 degrés», «stylo en position d'écriture»…
   A program: { s: [blocks of the main script], d: [{ n: 'carré', l: 'carré %1', p: ['côté'], b: [blocks] }] — «Mes Blocs» }
   A block:   { o: 'move', a: [50] } · { o: 'repeat', a: [4], b: [ … ] } · { o: 'ifelse', a: [cond], b: [ … ], e: [ … ] }
   Inputs:    a number or a text · a reporter { o: 'add', a: [x, y] } · a variable { v: 'x' } · a parameter { p: 'côté' } ·
              a blank to fill { q: 'a' } (exercises «compléter le script»).
   Build programs with SB (below): SB.prog([SB.flag(), SB.pd(), SB.repeat(4, [SB.move(50), SB.turnR(90)])]).
     scrRun(prog, o)         — a generator: it runs the program one block at a time (the screen highlights the block)
     scrRunAll(prog, o)      — runs to the end: what the sprite said, where it is, what the pen drew
     scrSame(a, b, o)        — do two programs behave the same (same drawing / same words / same place) on the same tests?
     scrFig(prog, o)         — an SVG picture of the script, as printed in a brevet subject
     scrDrawing(state, o)    — an SVG picture of what the pen drew */

/* ---------- the blocks: category, shape, official French label (%1… — the inputs, in the order of the label) ---------- */
const SCR_OPS = {
  flag: { c: 'events', s: 'hat', l: 'quand %F est cliqué' },
  move: { c: 'motion', l: 'avancer de %1 pas' },
  turnR: { c: 'motion', l: 'tourner ↻ de %1 degrés' },
  turnL: { c: 'motion', l: 'tourner ↺ de %1 degrés' },
  point: { c: 'motion', l: "s'orienter à %1" },
  goto: { c: 'motion', l: 'aller à x: %1 y: %2' },
  glide: { c: 'motion', l: 'glisser en %1 secondes à x: %2 y: %3' },
  chx: { c: 'motion', l: 'ajouter %1 à x' },
  setx: { c: 'motion', l: 'mettre x à %1' },
  chy: { c: 'motion', l: 'ajouter %1 à y' },
  sety: { c: 'motion', l: 'mettre y à %1' },
  say: { c: 'looks', l: 'dire %1' },
  sayt: { c: 'looks', l: 'dire %1 pendant %2 secondes' },
  show: { c: 'looks', l: 'montrer' },
  hide: { c: 'looks', l: 'cacher' },
  clear: { c: 'pen', l: 'effacer tout' },
  pd: { c: 'pen', l: "stylo en position d'écriture" },
  pu: { c: 'pen', l: 'relever le stylo' },
  pcol: { c: 'pen', l: 'mettre la couleur du stylo à %1' },
  psize: { c: 'pen', l: 'mettre la taille du stylo à %1' },
  wait: { c: 'control', l: 'attendre %1 secondes' },
  repeat: { c: 'control', s: 'c', l: 'répéter %1 fois' },
  forever: { c: 'control', s: 'cap', l: 'répéter indéfiniment' },
  if: { c: 'control', s: 'c', l: 'si %1 alors' },
  ifelse: { c: 'control', s: 'e', l: 'si %1 alors' },
  until: { c: 'control', s: 'c', l: "répéter jusqu'à ce que %1" },
  stop: { c: 'control', s: 'end', l: 'stop %S' },               /* %S — the menu «tout ▾» */
  ask: { c: 'sensing', l: 'demander %1 et attendre' },
  set: { c: 'variables', l: 'mettre %1 à %2' },          /* a: [variable, value] */
  change: { c: 'variables', l: 'ajouter %1 à %2' },      /* a: [value, variable] — «ajouter 1 à compteur» */
  call: { c: 'myblocks' },                               /* { o: 'call', n: 'carré', a: [50] } — the label comes from the definition */
  /* reporters (round) and conditions (hexagonal) */
  answer: { c: 'sensing', s: 'rep', l: 'réponse' },
  xpos: { c: 'motion', s: 'rep', l: 'abscisse x' },
  ypos: { c: 'motion', s: 'rep', l: 'ordonnée y' },
  dir: { c: 'motion', s: 'rep', l: 'direction' },
  add: { c: 'operators', s: 'rep', l: '%1 + %2' },
  sub: { c: 'operators', s: 'rep', l: '%1 - %2' },
  mul: { c: 'operators', s: 'rep', l: '%1 * %2' },
  div: { c: 'operators', s: 'rep', l: '%1 / %2' },
  rand: { c: 'operators', s: 'rep', l: 'nombre aléatoire entre %1 et %2' },
  mod: { c: 'operators', s: 'rep', l: '%1 modulo %2' },
  round: { c: 'operators', s: 'rep', l: 'arrondi de %1' },
  sqrt: { c: 'operators', s: 'rep', l: '%M de %1' },
  join: { c: 'operators', s: 'rep', l: 'regrouper %1 et %2' },
  gt: { c: 'operators', s: 'bool', l: '%1 > %2' },
  lt: { c: 'operators', s: 'bool', l: '%1 < %2' },
  eq: { c: 'operators', s: 'bool', l: '%1 = %2' },
  and: { c: 'operators', s: 'bool', l: '%1 et %2' },
  or: { c: 'operators', s: 'bool', l: '%1 ou %2' },
  not: { c: 'operators', s: 'bool', l: 'non %1' }
};
const SCR_CAT = { motion: 'Mouvement', looks: 'Apparence', events: 'Événements', control: 'Contrôle', sensing: 'Capteurs', operators: 'Opérateurs', variables: 'Variables', myblocks: 'Mes Blocs', pen: 'Stylo' };
const SCR_STACK = o => { const s = (SCR_OPS[o] || {}).s; return !s || s === 'c' || s === 'e' || s === 'cap' || s === 'end'; };

/* ---------- building programs (content files) ---------- */
const SB = {
  prog: (s, d) => ({ s, d: d || [] }),
  def: (l, p, b) => ({ n: String(l).replace(/\s*%\d/g, '').trim(), l, p: p || [], b }),
  flag: () => ({ o: 'flag' }),
  move: n => ({ o: 'move', a: [n] }), turnR: n => ({ o: 'turnR', a: [n] }), turnL: n => ({ o: 'turnL', a: [n] }), point: n => ({ o: 'point', a: [n] }),
  goto: (x, y) => ({ o: 'goto', a: [x, y] }), glide: (t, x, y) => ({ o: 'glide', a: [t, x, y] }),
  chx: n => ({ o: 'chx', a: [n] }), setx: n => ({ o: 'setx', a: [n] }), chy: n => ({ o: 'chy', a: [n] }), sety: n => ({ o: 'sety', a: [n] }),
  say: (v, t) => (t == null ? { o: 'say', a: [v] } : { o: 'sayt', a: [v, t] }), show: () => ({ o: 'show' }), hide: () => ({ o: 'hide' }),
  clear: () => ({ o: 'clear' }), pd: () => ({ o: 'pd' }), pu: () => ({ o: 'pu' }), pcol: c => ({ o: 'pcol', a: [c] }), psize: n => ({ o: 'psize', a: [n] }),
  wait: t => ({ o: 'wait', a: [t] }), repeat: (n, b) => ({ o: 'repeat', a: [n], b }), forever: b => ({ o: 'forever', b }),
  if: (c, b) => ({ o: 'if', a: [c], b }), ifelse: (c, b, e) => ({ o: 'ifelse', a: [c], b, e }), until: (c, b) => ({ o: 'until', a: [c], b }), stop: () => ({ o: 'stop' }),
  ask: q => ({ o: 'ask', a: [q] }), set: (v, x) => ({ o: 'set', a: [v, x] }), change: (v, x) => ({ o: 'change', a: [x, v] }),
  call: (n, ...a) => ({ o: 'call', n, a }),
  v: n => ({ v: n }), p: n => ({ p: n }), q: (k, t) => ({ q: k, t: t || 'n' }),
  ans: () => ({ o: 'answer' }), xpos: () => ({ o: 'xpos' }), ypos: () => ({ o: 'ypos' }), dir: () => ({ o: 'dir' }),
  add: (a, b) => ({ o: 'add', a: [a, b] }), sub: (a, b) => ({ o: 'sub', a: [a, b] }), mul: (a, b) => ({ o: 'mul', a: [a, b] }), div: (a, b) => ({ o: 'div', a: [a, b] }),
  rand: (a, b) => ({ o: 'rand', a: [a, b] }), mod: (a, b) => ({ o: 'mod', a: [a, b] }), round: a => ({ o: 'round', a: [a] }), sqrt: a => ({ o: 'sqrt', a: [a] }),
  join: (a, b) => ({ o: 'join', a: [a, b] }), gt: (a, b) => ({ o: 'gt', a: [a, b] }), lt: (a, b) => ({ o: 'lt', a: [a, b] }), eq: (a, b) => ({ o: 'eq', a: [a, b] }),
  and: (a, b) => ({ o: 'and', a: [a, b] }), or: (a, b) => ({ o: 'or', a: [a, b] }), not: a => ({ o: 'not', a: [a] })
};
const scrCopy = x => JSON.parse(JSON.stringify(x));
/* every block of a program, with a callback (blocks inside loops and definitions too) */
function scrEach(list, f, depth) { (list || []).forEach(b => { f(b, depth || 0); scrEach(b.b, f, (depth || 0) + 1); scrEach(b.e, f, (depth || 0) + 1); }); }
function scrAllBlocks(prog) { const out = []; scrEach(prog.s, b => out.push(b)); (prog.d || []).forEach(d => scrEach(d.b, b => out.push(b))); return out; }
/* the blanks { q } of a program, in the order of reading */
function scrBlanks(prog) {
  const out = [];
  const visit = a => { if (a && typeof a === 'object') { if (a.q != null) out.push(a); (a.a || []).forEach(visit); } };
  const blocks = scrAllBlocks(prog); blocks.forEach(b => { if (b.q != null) out.push(b); (b.a || []).forEach(visit); });
  return out;
}
/* fill the blanks: vals { a: 60, b: 1 } — a number or a text for an input, the index of the chosen option for a block */
function scrFill(prog, vals) {
  const p = scrCopy(prog);
  const fix = a => {
    if (!a || typeof a !== 'object') return a;
    if (a.q != null) return vals[a.q] == null || String(vals[a.q]).trim() === '' ? a : scrLit(vals[a.q]);
    if (a.a) a.a = a.a.map(fix);
    return a;
  };
  const walk = list => (list || []).map(b => {
    if (b.q != null && b.t === 'b') { const o = vals[b.q]; return o != null && o !== '' && b.opts && b.opts[+o] ? walk([scrCopy(b.opts[+o])])[0] : b; }
    if (b.a) b.a = b.a.map(fix); if (b.b) b.b = walk(b.b); if (b.e) b.e = walk(b.e); return b;
  });
  p.s = walk(p.s); (p.d || []).forEach(d => { d.b = walk(d.b); });
  return p;
}
/* labels of the blanks in the picture and in the fields: ①, ②, ③… in the order of reading */
const SCR_CIRC = '①②③④⑤⑥⑦⑧⑨';
function scrBlankLab(prog) { const m = {}; scrBlanks(prog).forEach((b, i) => { m[b.q] = SCR_CIRC[i] || '(' + (i + 1) + ')'; }); return a => m[a.q] || '…'; }
/* a typed number «7,5» → 7.5; a text stays a text */
function scrLit(v) { if (typeof v === 'number') return v; const t = String(v).trim().replace(',', '.').replace('−', '-'); return t !== '' && isFinite(+t) ? +t : String(v); }

/* ---------- running ---------- */
/* Scratch's rules for numbers: a text that is not a number counts as 0; numbers are compared as numbers, texts as texts */
const scrNum = v => { if (typeof v === 'number') return isNaN(v) ? 0 : v; if (typeof v === 'boolean') return +v; const t = String(v == null ? '' : v).trim(); if (t === '') return 0; const n = +t; return isNaN(n) ? 0 : n; };
const scrStr = v => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(10))) : typeof v === 'boolean' ? String(v) : String(v == null ? '' : v));
function scrCmp(a, b) {
  const na = typeof a === 'number' ? a : (String(a).trim() === '' ? NaN : +a), nb = typeof b === 'number' ? b : (String(b).trim() === '' ? NaN : +b);
  if (!isNaN(na) && !isNaN(nb)) return na - nb;
  const x = scrStr(a).toLowerCase(), y = scrStr(b).toLowerCase(); return x < y ? -1 : x > y ? 1 : 0;
}
const scrWrap = d => { d = ((d + 180) % 360 + 360) % 360 - 180; return d === -180 ? 180 : d; };   /* Scratch keeps the direction in (−180 ; 180] */
const scrSnap = v => { const r = Math.round(v), z = Math.abs(v - r) < 1e-9 ? r : Math.round(v * 1e9) / 1e9; return z === 0 ? 0 : z; };   /* no «-0» */
const SCR_LIMIT = 200000;
function scrState(o) {
  o = o || {};
  return { x: o.x || 0, y: o.y || 0, d: o.d == null ? 90 : o.d, pen: false, col: '#1F3558', size: 1, vis: true, bub: null, out: [], lines: [], vars: Object.assign({}, o.vars || {}),
    ans: '', inputs: (o.inputs || []).slice(), rng: o.rng || mkRng(o.seed || 1), n: 0, t: 0, stop: false, err: null, asking: null, asked: 0 };
}
function scrVal(a, S, env, sc) {
  if (a == null) return '';
  if (typeof a !== 'object') return a;
  if (a.v != null) return S.vars[a.v] == null ? 0 : S.vars[a.v];
  if (a.p != null) return sc && sc[a.p] != null ? sc[a.p] : '';
  if (a.q != null) return '';
  const g = i => scrVal(a.a[i], S, env, sc), n = i => scrNum(g(i));
  switch (a.o) {
    case 'answer': return S.ans;
    case 'xpos': return scrSnap(S.x);
    case 'ypos': return scrSnap(S.y);
    case 'dir': return S.d;
    case 'add': return n(0) + n(1);
    case 'sub': return n(0) - n(1);
    case 'mul': return n(0) * n(1);
    case 'div': return n(1) === 0 ? (n(0) === 0 ? NaN : n(0) > 0 ? Infinity : -Infinity) : n(0) / n(1);
    case 'mod': { const x = n(0), m = n(1); return m === 0 ? NaN : ((x % m) + m) % m; }
    case 'round': return Math.round(n(0));
    case 'sqrt': return Math.sqrt(n(0));
    case 'rand': {
      const lo = n(0), hi = n(1), ints = [g(0), g(1)].every(v => !String(v).includes('.'));
      const a1 = Math.min(lo, hi), b1 = Math.max(lo, hi);
      return ints ? a1 + Math.floor(S.rng() * (b1 - a1 + 1)) : a1 + S.rng() * (b1 - a1);
    }
    case 'join': return scrStr(g(0)) + scrStr(g(1));
    case 'gt': return scrCmp(g(0), g(1)) > 0;
    case 'lt': return scrCmp(g(0), g(1)) < 0;
    case 'eq': return scrCmp(g(0), g(1)) === 0;
    case 'and': return !!g(0) && !!g(1);
    case 'or': return !!g(0) || !!g(1);
    case 'not': return !g(0);
  }
  return '';
}
function scrTo(S, x, y) {
  x = scrSnap(x); y = scrSnap(y);
  if (S.pen && (x !== S.x || y !== S.y)) S.lines.push([S.x, S.y, x, y, S.col, S.size]);
  S.x = x; S.y = y;
}
/* the program, one block at a time: yields { b: the block, it: number of the lap of a loop } before doing it;
   «demander» yields { ask: question } — the caller puts the answer in S.ans (or it is taken from S.inputs) */
function* scrRun(prog, S, env) {
  env = env || {};
  const defs = {}; (prog.d || []).forEach(d => { defs[d.n] = d; });
  function* list(bs, sc, depth) { for (const b of bs || []) { if (S.stop || S.err) return; yield* one(b, sc, depth); } }
  function* one(b, sc, depth) {
    if (++S.n > SCR_LIMIT) { S.err = 'limit'; return; }
    const v = i => scrVal(b.a[i], S, env, sc), n = i => scrNum(v(i));
    if (b.q != null) { S.err = 'blank'; return; }
    if (b.o !== 'flag') yield { b };
    switch (b.o) {
      case 'flag': return;
      case 'move': { const r = (90 - S.d) * Math.PI / 180, k = n(0); scrTo(S, S.x + k * Math.cos(r), S.y + k * Math.sin(r)); return; }
      case 'turnR': S.d = scrWrap(S.d + n(0)); return;
      case 'turnL': S.d = scrWrap(S.d - n(0)); return;
      case 'point': S.d = scrWrap(n(0)); return;
      case 'goto': scrTo(S, n(0), n(1)); return;
      case 'glide': S.t += Math.max(0, n(0)); scrTo(S, n(1), n(2)); return;
      case 'chx': scrTo(S, S.x + n(0), S.y); return;
      case 'setx': scrTo(S, n(0), S.y); return;
      case 'chy': scrTo(S, S.x, S.y + n(0)); return;
      case 'sety': scrTo(S, S.x, n(0)); return;
      case 'say': S.bub = scrStr(v(0)); S.out.push(S.bub); return;
      case 'sayt': S.bub = scrStr(v(0)); S.out.push(S.bub); S.t += Math.max(0, n(1)); yield { b, wait: Math.max(0, n(1)) }; S.bub = null; return;
      case 'show': S.vis = true; return;
      case 'hide': S.vis = false; return;
      case 'clear': S.lines = []; return;
      case 'pd': S.pen = true; return;
      case 'pu': S.pen = false; return;
      case 'pcol': S.col = String(v(0)); return;
      case 'psize': S.size = Math.max(1, n(0)); return;
      case 'wait': S.t += Math.max(0, n(0)); yield { b, wait: Math.max(0, n(0)) }; return;
      case 'repeat': { const k = Math.round(n(0)); for (let i = 0; i < k; i++) { if (i) yield { b, it: i + 1 }; yield* list(b.b, sc, depth + 1); if (S.stop || S.err) return; } return; }
      case 'forever': for (let i = 0; ; i++) { if (i) yield { b, it: i + 1 }; yield* list(b.b, sc, depth + 1); if (S.stop || S.err) return; if (!(b.b || []).length && ++S.n > SCR_LIMIT) { S.err = 'limit'; return; } }
      case 'until': for (let i = 0; !scrVal(b.a[0], S, env, sc); i++) { if (i) yield { b, it: i + 1 }; yield* list(b.b, sc, depth + 1); if (S.stop || S.err) return; if (++S.n > SCR_LIMIT) { S.err = 'limit'; return; } } return;
      case 'if': if (v(0)) yield* list(b.b, sc, depth + 1); return;
      case 'ifelse': yield* list(v(0) ? b.b : b.e, sc, depth + 1); return;
      case 'stop': S.stop = true; return;
      case 'ask': {
        S.asking = scrStr(v(0)); S.asked++;
        if (S.inputs.length) S.ans = scrLit(S.inputs.shift()); else { yield { b, ask: S.asking }; }
        S.asking = null; return;
      }
      case 'set': S.vars[b.a[0]] = scrLit(v(1)); return;
      case 'change': S.vars[b.a[1]] = scrNum(S.vars[b.a[1]]) + n(0); return;
      case 'call': {
        const d = defs[b.n]; if (!d) return;
        if (depth > 60) { S.err = 'limit'; return; }
        const sc2 = {}; d.p.forEach((p, i) => { sc2[p] = b.a[i] == null ? '' : scrVal(b.a[i], S, env, sc); });
        yield* list(d.b, sc2, depth + 1); return;
      }
    }
  }
  yield* list(prog.s, null, 0);
}
/* run to the end (no waiting): the final state. o: { inputs: [answers to «demander»], seed, x, y, d } */
function scrRunAll(prog, o) {
  const S = scrState(o), it = scrRun(prog, S);
  for (let st = it.next(); !st.done; st = it.next()) { if (st.value && st.value.ask != null) S.ans = ''; if (S.err) break; }
  return S;
}

/* ---------- comparing what two programs do ---------- */
/* the drawing as a set of maximal segments: a side drawn in two steps or in the other direction is the same side */
function scrCanon(lines) {
  const groups = new Map();
  lines.forEach(([x1, y1, x2, y2]) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); if (L < 1e-6) return;
    let ux = dx / L, uy = dy / L; if (ux < -1e-9 || (Math.abs(ux) <= 1e-9 && uy < 0)) { ux = -ux; uy = -uy; }
    const ang = Math.round(Math.atan2(uy, ux) * 180 / Math.PI * 100) / 100, off = Math.round((x1 * -uy + y1 * ux) * 100) / 100;
    const k = ang + '|' + off, t1 = x1 * ux + y1 * uy, t2 = x2 * ux + y2 * uy;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push([Math.min(t1, t2), Math.max(t1, t2)]);
  });
  const out = [];
  [...groups.keys()].sort().forEach(k => {
    const iv = groups.get(k).sort((a, b) => a[0] - b[0]), m = [];
    iv.forEach(([a, b]) => { const l = m[m.length - 1]; if (l && a <= l[1] + 0.01) l[1] = Math.max(l[1], b); else m.push([a, b]); });
    m.forEach(([a, b]) => out.push(k + '|' + Math.round(a * 10) / 10 + '|' + Math.round(b * 10) / 10));
  });
  return out;
}
/* the length of all the pen lines, a line drawn twice counted twice */
const scrInk = lines => lines.reduce((s, [x1, y1, x2, y2]) => s + Math.hypot(x2 - x1, y2 - y1), 0);
/* what to compare: 'draw' (the pen), 'say' (what the sprite said), 'pos' (where it ends), 'var:x' (a variable at the end)
   tests: [{ inputs, seed }] — every test is run on both programs */
function scrSame(mine, ref, o) {
  o = o || {};
  const what = o.what || ['draw'], tests = o.tests || [{}];
  for (const t of tests) {
    const A = scrRunAll(mine, Object.assign({}, o.start || {}, t)), B = scrRunAll(ref, Object.assign({}, o.start || {}, t));
    if (A.err) return { ok: false, why: A.err, A, B, t };
    for (const w of what) {
      if (w === 'draw') {
        const a = scrCanon(A.lines), b = scrCanon(B.lines); if (a.length !== b.length || a.some((x, i) => x !== b[i])) return { ok: false, why: 'draw', A, B, t };
        /* o.trace (filling in, fixing): the same drawing with its lines drawn once more (a loop repeated 8 times instead of 4) is not the expected script */
        if (o.trace) { const la = scrInk(A.lines), lb = scrInk(B.lines); if (la > lb + Math.max(0.5, lb / 100)) return { ok: false, why: 'retrace', A, B, t }; }
      }
      if (w === 'say') { const a = A.out, b = B.out; if (a.length !== b.length || a.some((x, i) => scrCmp(x, b[i]) !== 0)) return { ok: false, why: 'say', A, B, t }; }
      if (w === 'last') { const a = A.out[A.out.length - 1], b = B.out[B.out.length - 1]; if (a == null || scrCmp(a, b) !== 0) return { ok: false, why: 'say', A, B, t }; }
      if (w === 'pos' && (Math.abs(A.x - B.x) > 0.01 || Math.abs(A.y - B.y) > 0.01)) return { ok: false, why: 'pos', A, B, t };
      if (w === 'dir' && A.d !== B.d) return { ok: false, why: 'dir', A, B, t };
      if (w.startsWith('var:')) { const k = w.slice(4); if (scrCmp(A.vars[k] == null ? 0 : A.vars[k], B.vars[k] == null ? 0 : B.vars[k]) !== 0) return { ok: false, why: w, A, B, t }; }
    }
  }
  return { ok: true };
}
/* the answer to a Scratch exercise. spec: { k: 'scratch', mode: 'fill' | 'fix' | 'build' | 'free', prog (shown), ref (right program),
   what: ['draw'], tests: [{ inputs }], pal: [opcodes] (build/free), blocks (build: the blocks to arrange) }
   input: JSON — fill: { a: 60, … }; the others: the student's program */
function scrGrade(spec, input) {
  let v = null; try { v = typeof input === 'string' ? JSON.parse(input || 'null') : input; } catch (e) { v = null; }
  if (v == null || (spec.mode === 'fill' && !Object.keys(v).length)) return R_NO(GM('', spec.mode === 'fill' ? 'Заполни пропуски в скрипте.' : 'Собери скрипт.'), { empty: true });
  let mine;
  if (spec.mode === 'fill') {
    const bl = scrBlanks(spec.prog), miss = bl.filter(b => v[b.q] == null || String(v[b.q]).trim() === '');
    if (miss.length) return R_NO(GM('', miss.length === bl.length ? 'Заполни пропуски в скрипте.' : 'Заполни все пропуски: ' + (miss.length === 1 ? 'остался ещё один.' : 'осталось ' + miss.length + '.')), { empty: true });
    const bad = bl.find(b => b.t !== 'b' && b.t !== 's' && !isFinite(scrLit(v[b.q])));
    if (bad) return R_NO(GM('', 'В пропуске ' + scrBlankLab(spec.prog)(bad) + ' должно стоять число.'), { syntax: true });
    mine = scrFill(spec.prog, v);
  } else mine = v;
  if (!mine || !Array.isArray(mine.s)) return R_NO(GM('', 'Собери скрипт.'), { empty: true });
  if (!mine.s.length || (mine.s[0].o === 'flag' && mine.s.length === 1)) return R_NO(GM('', 'Скрипт пустой: добавь блоки.'), { empty: true });
  if (spec.mode !== 'fill' && spec.flag !== false && (mine.s[0] || {}).o !== 'flag') return R_NO(GM('', 'Скрипт должен начинаться с блока «quand … est cliqué», иначе он не запустится.'));
  const res = scrSame(mine, spec.ref, { what: spec.what, tests: spec.tests, start: spec.start, trace: spec.mode === 'fill' || spec.mode === 'fix' });
  if (res.ok) return R_OK();
  if (res.why === 'limit') return R_NO(GM('', 'Скрипт не заканчивается: цикл повторяется бесконечно. Проверь условие или число повторений.'));
  if (res.why === 'blank') return R_NO(GM('', 'В скрипте остался незаполненный пропуск.'));
  if (res.why === 'retrace') return R_NO(GM('', 'Рисунок получается тот же, но спрайт обводит его линии ещё раз. Проверь число повторений: фигура должна рисоваться один раз.'));
  if (res.why === 'draw') {
    const a = res.A.lines.length, b = res.B.lines.length;
    return R_NO(GM('', !a ? 'Спрайт ничего не рисует: не забыт ли «stylo en position d\'écriture»?' : 'Спрайт рисует другую фигуру. Запусти скрипт и сравни рисунок с тем, что нужно.' + (Math.abs(a - b) > 0 && b > 0 && a !== b ? '' : '')));
  }
  if (res.why === 'say') { const a = res.A.out, b = res.B.out; return R_NO(GM('', a.length ? 'Спрайт говорит ' + a.slice(-3).join(', ') + (res.t && res.t.inputs && res.t.inputs.length ? ' (если ввести ' + res.t.inputs.join(', ') + ')' : '') + ', а должен — ' + b.slice(-3).join(', ') + '.' : 'Спрайт ничего не говорит: нужен блок «dire».')); }
  if (res.why === 'pos') return R_NO(GM('', 'В конце спрайт оказывается в точке (' + nf(scrSnap(res.A.x)) + ' ; ' + nf(scrSnap(res.A.y)) + '), а нужно — (' + nf(scrSnap(res.B.x)) + ' ; ' + nf(scrSnap(res.B.y)) + ').'));
  if (res.why === 'dir') return R_NO(GM('', 'Спрайт смотрит не в ту сторону: направление ' + res.A.d + ' вместо ' + res.B.d + '.'));
  if (res.why.startsWith('var:')) return R_NO(GM('', 'В конце переменная «' + res.why.slice(4) + '» равна ' + scrStr(res.A.vars[res.why.slice(4)] || 0) + ', а должна быть ' + scrStr(res.B.vars[res.why.slice(4)] || 0) + '.'));
  return R_NO();
}

/* ---------- pictures of scripts: the shapes and colours of Scratch 3, the French labels ---------- */
const SCR_COL = { motion: ['#4C97FF', '#3373CC'], looks: ['#9966FF', '#774DCB'], events: ['#FFBF00', '#CC9900'], control: ['#FFAB19', '#CF8B17'],
  sensing: ['#5CB1D6', '#2E8EB8'], operators: ['#59C059', '#389438'], variables: ['#FF8C1A', '#DB6E00'], pen: ['#0FBD8C', '#0B8E69'], myblocks: ['#FF6680', '#FF4D6A'] };
const SCR_FONT = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px";
const SCR_CW = {};
[[' iljI.,:;\'!|’', 250], ['ftr()[]-', 330], ['cksvxyz?', 500], ['îïíì', 280], ['mw', 800], ['MW', 900], ['+=<>−×', 584], ['*', 389], ['/', 280], ['↻↺…', 1000], ['▾', 600], ['%', 889], ['°', 400]]
  .forEach(([cs, w]) => { for (const c of cs) SCR_CW[c] = w; });
/* width of a label at 14 px: Helvetica metrics + 8 % (Inter, Roboto and SF are a little wider) */
function scrTW(s) { let w = 0; for (const c of String(s)) w += SCR_CW[c] || (/[A-ZÀ-Ý]/.test(c) ? 680 : 570); return w * 14 * 1.08 / 1000; }
const scrEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* inline style: the theme's rule «.fig text» must not repaint the labels of the blocks */
const scrST = (x, y, s, fill, anc) => '<text x="' + fx(x, 1) + '" y="' + fx(y, 1) + '"' + (anc ? ' text-anchor="' + anc + '"' : '') + ' style="fill:' + fill + ';' + SCR_FONT + '">' + scrEsc(s) + '</text>';
const scrSR = (x, y, w, h, rx, fill, stroke, dash) => '<rect x="' + fx(x, 1) + '" y="' + fx(y, 1) + '" width="' + fx(w, 1) + '" height="' + fx(h, 1) + '" rx="' + fx(rx, 1) + '" style="fill:' + fill + ';stroke:' + stroke + (dash ? ';stroke-dasharray:4 3' : '') + '"/>';
/* tokens of a block line: label strings and inputs */
const scrIn = v => ({ k: 'in', t: String(v) });                       /* white input: number or text */
const scrTk = x => (x && typeof x === 'object' ? x : scrIn(x));
const scrVr = n => ({ k: 'rep', c: 'variables', t: n });              /* variable reporter */
const SCR_REP = { k: 'rep', c: 'sensing', t: 'réponse' };
const scrOp = (a, o, b) => ({ k: 'op', ch: [scrTk(a), o, scrTk(b)] });   /* (a o b) */
const scrCmpT = (a, o, b) => ({ k: 'bool', ch: [scrTk(a), o, scrTk(b)] }); /* <a o b> */
const scrDd = n => ({ k: 'dd', t: n });                                /* variable menu in «mettre» / «ajouter» */
function scrSz(tk) {
  if (typeof tk === 'string') return { w: scrTW(tk), h: 16 };
  if (tk.k === 'flag') return { w: 24, h: 22 };
  if (tk.k === 'in') return { w: Math.max(scrTW(tk.t) + 18, 30), h: 24 };
  if (tk.k === 'blank') return { w: Math.max(scrTW(tk.t) + 22, 40), h: 24 };
  if (tk.k === 'col') return { w: 34, h: 24 };
  if (tk.k === 'dd' || tk.k === 'mdd') return { w: scrTW(tk.t) + 30, h: 24 };
  if (tk.k === 'rep' || tk.k === 'pr') return { w: Math.max(scrTW(tk.t) + 22, 32), h: 26 };
  const cs = tk.ch.map(scrSz), h = Math.max(28, Math.max(...cs.map(c => c.h)) + 6), pad = tk.k === 'bool' ? h / 2 + 2 : 8;
  return { w: 2 * pad + cs.reduce((s, c) => s + c.w, 0) + 5 * (cs.length - 1), h, pad };
}
function scrFlag(x, y) {
  return '<path d="M' + fx(x + 1, 1) + ',' + fx(y + 1, 1) + 'v19" style="fill:none;stroke:#45993D;stroke-width:2.4;stroke-linecap:round"/>' +
    '<path d="M' + fx(x + 2, 1) + ',' + fx(y + 1.5, 1) + 'c4.5,-2.5 9,2.5 14,0v10c-5,2.5 -9.5,-2.5 -14,0z" style="fill:#4CBF56;stroke:#45993D;stroke-width:1.2;stroke-linejoin:round"/>';
}
function scrTkSvg(tk, x, cy, dark) {
  if (typeof tk === 'string') return scrST(x, cy + 5, tk, '#FFFFFF');
  const z = scrSz(tk), y = cy - z.h / 2;
  if (tk.k === 'flag') return scrFlag(x + 3, cy - 11);
  if (tk.k === 'in') return scrSR(x, y, z.w, z.h, z.h / 2, '#FFFFFF', dark) + scrST(x + z.w / 2, cy + 5, tk.t, '#575E75', 'middle');
  if (tk.k === 'blank') return scrSR(x, y, z.w, z.h, 5, '#FFF6D9', '#9A6A00', true) + scrST(x + z.w / 2, cy + 5, tk.t, '#7A5400', 'middle');
  if (tk.k === 'col') return scrSR(x, y, z.w, z.h, z.h / 2, '#FFFFFF', dark) + '<circle cx="' + fx(x + z.w / 2, 1) + '" cy="' + fx(cy, 1) + '" r="8" style="fill:' + tk.v + ';stroke:#00000033"/>';
  if (tk.k === 'dd' || tk.k === 'mdd') return scrSR(x, y, z.w, z.h, tk.k === 'dd' ? 6 : z.h / 2, tk.k === 'dd' ? dark : '#FFFFFF33', dark) + scrST(x + 9, cy + 5, tk.t, '#FFFFFF') + scrST(x + z.w - 8, cy + 5, '▾', '#FFFFFF', 'end');
  if (tk.k === 'rep' || tk.k === 'pr') { const c = SCR_COL[tk.k === 'pr' ? 'myblocks' : tk.c]; return scrSR(x, y, z.w, z.h, z.h / 2, c[0], c[1]) + scrST(x + z.w / 2, cy + 5, tk.t, '#FFFFFF', 'middle'); }
  const c = SCR_COL[tk.c || 'operators'];
  let s = tk.k === 'op' || tk.k === 'proto' ? scrSR(x, y, z.w, z.h, tk.k === 'proto' ? 5 : z.h / 2, tk.k === 'proto' ? '#FF4D6A' : c[0], c[1])
    : '<path d="M' + fx(x, 1) + ',' + fx(cy, 1) + 'l' + fx(z.h / 2, 1) + ',' + fx(-z.h / 2, 1) + 'H' + fx(x + z.w - z.h / 2, 1) + 'l' + fx(z.h / 2, 1) + ',' + fx(z.h / 2, 1) + 'l' + fx(-z.h / 2, 1) + ',' + fx(z.h / 2, 1) + 'H' + fx(x + z.h / 2, 1) + 'Z" style="fill:' + c[0] + ';stroke:' + c[1] + '"/>';
  let cx = x + z.pad;
  tk.ch.forEach(ch => { s += scrTkSvg(ch, cx, cy, c[1]); cx += scrSz(ch).w + 5; });
  return s;
}
/* sizes of blocks */
const SCR_ARM = 16;
const scrLH = b => Math.max(38, Math.max(...b.t.map(t => scrSz(t).h)) + 12);
const scrLW = b => 20 + b.t.reduce((s, t) => s + scrSz(t).w, 0) + 6 * (b.t.length - 1);
const scrSH = bs => bs.reduce((s, b) => s + scrBH(b), 0);
function scrBH(b) { if (!b.body) return scrLH(b) + (b.def ? 10 : 0); return scrLH(b) + Math.max(scrSH(b.body), 24) + (b.els ? 32 + Math.max(scrSH(b.els), 24) : 0) + 24; }
/* outlines: top edge with the notch, bottom edge with the tab */
const scrTop = (x, y, w) => 'M' + fx(x, 1) + ',' + fx(y + 4, 1) + 'a4,4 0 0 1 4,-4H' + fx(x + 12, 1) + 'l4,4h12l4,-4H' + fx(x + w - 4, 1) + 'a4,4 0 0 1 4,4';
const scrBot = (x, y2, w) => 'V' + fx(y2 - 4, 1) + 'a4,4 0 0 1 -4,4H' + fx(x + 32, 1) + 'l-4,4h-12l-4,-4H' + fx(x + 4, 1) + 'a4,4 0 0 1 -4,-4Z';
const scrBotFlat = (x, y2, w) => 'V' + fx(y2 - 4, 1) + 'a4,4 0 0 1 -4,4H' + fx(x + 4, 1) + 'a4,4 0 0 1 -4,-4Z';
const scrArm = (x, y, w, A) => 'a4,4 0 0 1 -4,4H' + fx(x + A + 32, 1) + 'l-4,4h-12l-4,-4H' + fx(x + A + 4, 1) + 'a4,4 0 0 0 -4,4';
const scrArmEnd = (x, yy, w, A) => 'V' + fx(yy - 4, 1) + 'a4,4 0 0 0 4,4H' + fx(x + A + 12, 1) + 'l4,4h12l4,-4H' + fx(x + w - 4, 1) + 'a4,4 0 0 1 4,4';
function scrCPath(x, y, w, h1, i1, hm, i2, cap) {
  let d = scrTop(x, y, w) + 'V' + fx(y + h1 - 4, 1) + scrArm(x, y + h1, w, SCR_ARM), yy = y + h1 + i1;
  d += scrArmEnd(x, yy, w, SCR_ARM);
  if (hm) { d += 'V' + fx(yy + hm - 4, 1) + scrArm(x, yy + hm, w, SCR_ARM); yy += hm + i2; d += scrArmEnd(x, yy, w, SCR_ARM); }
  return d + (cap ? scrBotFlat : scrBot)(x, yy + 24, w);
}
const scrPathS = (d, c, hl) => '<path d="' + d + '" style="fill:' + c[0] + ';stroke:' + (hl ? '#E3A94B' : c[1]) + (hl ? ';stroke-width:3' : '') + '"/>';
function scrLine(b, x, y, h, c, st) { let cx = x + 10; b.t.forEach(tk => { st.s += scrTkSvg(tk, cx, y + h / 2, c[1]); cx += scrSz(tk).w + 6; }); }
function scrDrawT(bs, x, y, st) {
  for (const b of bs) {
    const c = SCR_COL[b.c], h = scrLH(b) + (b.def ? 10 : 0), w = Math.max(scrLW(b), b.hat ? (b.def ? 150 : 104) : b.body ? 96 : 56);
    if (st.num) { st.n++; st.s += '<text x="4" y="' + fx(y + h / 2 + 5, 1) + '" class="ftm" text-anchor="start">' + st.n + '</text>'; }
    if (b.body) {
      const i1 = Math.max(scrSH(b.body), 24), hm = b.els ? 32 : 0, i2 = b.els ? Math.max(scrSH(b.els), 24) : 0;
      st.s += scrPathS(scrCPath(x, y, w, h, i1, hm, i2, b.cap), c, b.hl);
      scrLine(b, x, y, h, c, st);
      scrDrawT(b.body, x + SCR_ARM, y + h, st);
      if (b.els) { st.s += scrST(x + 10, y + h + i1 + hm / 2 + 5, 'sinon', '#FFFFFF'); scrDrawT(b.els, x + SCR_ARM, y + h + i1 + hm, st); }
    } else if (b.blank) {
      st.s += scrSR(x, y, Math.max(w, 120), h - 4, 6, '#FFF6D9', '#9A6A00', true) + scrST(x + 12, y + h / 2 + 3, b.t[0].t, '#7A5400');
    } else {
      const top = b.def ? 'M' + fx(x, 1) + ',' + fx(y + 6, 1) + 'c' + fx(w * 0.25, 1) + ',-26 ' + fx(w * 0.75, 1) + ',-26 ' + fx(w, 1) + ',0' + 'V' + fx(y + 6, 1)
        : b.hat ? 'M' + fx(x, 1) + ',' + fx(y, 1) + 'c22,-18 58,-18 80,0H' + fx(x + w - 4, 1) + 'a4,4 0 0 1 4,4' : scrTop(x, y, w);
      st.s += scrPathS(top + (b.end ? scrBotFlat : scrBot)(x, y + h, w), c, b.hl);
      scrLine(b, x, y + (b.def ? 6 : 0), h - (b.def ? 6 : 0), c, st);
    }
    st.maxX = Math.max(st.maxX, x + w);
    y += scrBH(b);
  }
  return y;
}
/* a script in tokens: {s: svg inside, w, h}; o.num — line numbers, o.y — vertical offset */
function scrScrT(bs, o) {
  o = o || {};
  const st = { s: '', n: o.n0 || 0, num: !!o.num, maxX: 0 }, y = scrDrawT(bs, o.num ? 26 : 2, (o.y || 0) + (bs[0] && bs[0].hat ? (bs[0].def ? 26 : 20) : 2), st);
  return { s: st.s, w: st.maxX, h: y + 6, n: st.n };
}
/* a script picture at its natural size (block text 14 px): never blown up to the whole width, shrunk at most to 12 px text —
   a wider script scrolls sideways inside its frame (.scrx) */
function scrSvgFig(w, h, s, label) {
  const W = Math.ceil(w);
  return '<div class="scrx">' + svgFig(W, h, s, label || 'script Scratch').replace('<svg ', '<svg style="width:' + W + 'px;max-width:100%;min-width:' + Math.ceil(W * 12 / 14) + 'px" ') + '</div>';
}
function scrFigT(bs, o) { const z = scrScrT(bs, o); return scrSvgFig(z.w + 4, Math.ceil(z.h), z.s); }

/* ---------- model → tokens ---------- */
const scrNumS = v => (typeof v === 'number' ? scrStr(v) : String(v));
function scrArgTk(a, ctx) {
  if (a == null) return scrIn('');
  if (typeof a !== 'object') return scrIn(scrNumS(a));
  if (a.q != null) return { k: 'blank', t: ctx && ctx.blankLab ? ctx.blankLab(a) : '…' };
  if (a.v != null) return scrVr(a.v);
  if (a.p != null) return { k: 'pr', t: a.p };
  if (a.col) return { k: 'col', v: a.col };
  const op = SCR_OPS[a.o]; if (!op) return scrIn('?');
  const parts = scrLabelTk(a, op.l, ctx);
  if (op.s === 'rep' && parts.length === 1 && typeof parts[0] === 'string') return { k: 'rep', c: op.c, t: parts[0] };
  return { k: op.s === 'bool' ? 'bool' : 'op', c: op.c, ch: parts };
}
function scrLabelTk(b, l, ctx) {
  const out = [];
  String(l).split(/(%\d|%F|%M|%S)/).forEach(p => {
    if (!p) return;
    if (p === '%F') out.push({ k: 'flag' });
    else if (p === '%M') out.push({ k: 'mdd', t: 'racine' });
    else if (p === '%S') out.push({ k: 'dd', t: 'tout' });
    else if (/^%\d$/.test(p)) {
      const i = +p[1] - 1, a = (b.a || [])[i];
      if ((b.o === 'set' && i === 0) || (b.o === 'change' && i === 1)) out.push(a && a.q != null ? { k: 'blank', t: ctx && ctx.blankLab ? ctx.blankLab(a) : '…' } : scrDd(a));
      else if (b.o === 'pcol' && typeof a === 'string' && a[0] === '#') out.push({ k: 'col', v: a });
      else out.push(scrArgTk(a, ctx));
    } else { const t = p.trim(); if (t) out.push(t); }
  });
  return out;
}
function scrTokB(b, ctx) {
  if (b.q != null && b.t === 'b') return { c: 'control', t: [{ k: 'blank', t: ctx && ctx.blankLab ? ctx.blankLab(b) : '…' }], blank: true };
  if (b.o === 'call') { const d = (ctx && ctx.defs || {})[b.n], l = d ? d.l : b.n + (b.a || []).map((_, i) => ' %' + (i + 1)).join(''); return { c: 'myblocks', t: scrLabelTk(b, l, ctx), hl: b.hl }; }
  const op = SCR_OPS[b.o]; if (!op) return { c: 'control', t: ['?'] };
  const tb = { c: op.c, t: scrLabelTk(b, op.l, ctx), hl: b.hl };
  if (op.s === 'hat') tb.hat = true;
  if (op.s === 'end') tb.end = true;
  if (op.s === 'c' || op.s === 'e' || op.s === 'cap') { tb.body = (b.b || []).map(x => scrTokB(x, ctx)); if (op.s === 'e') tb.els = (b.e || []).map(x => scrTokB(x, ctx)); if (op.s === 'cap') tb.cap = true; }
  return tb;
}
function scrDefTok(d, ctx) {
  const proto = { k: 'proto', c: 'myblocks', ch: String(d.l).split(/(%\d)/).filter(Boolean).map(p => (/^%\d$/.test(p) ? { k: 'pr', t: d.p[+p[1] - 1] } : p.trim())).filter(Boolean) };
  return [{ c: 'myblocks', hat: true, def: true, t: ['définir', proto] }].concat(d.b.map(x => scrTokB(x, ctx)));
}
/* the picture of a program as in a subject: definitions of «Mes Blocs» first, then the main script.
   o: { num: line numbers, blankLab: q → label of a blank, title: false } */
function scrFig(prog, o) {
  o = o || {};
  const ctx = { defs: {}, blankLab: o.blankLab };
  (prog.d || []).forEach(d => { ctx.defs[d.n] = d; });
  let n0 = 0;
  const parts = (o.mainFirst ? [prog.s] : []).concat((prog.d || []).map(d => ({ def: d }))).concat(o.mainFirst ? [] : [prog.s]), figs = [];
  parts.forEach(p => {
    const toks = p.def ? scrDefTok(p.def, ctx) : p.map(b => scrTokB(b, ctx));
    if (!toks.length) return;
    const z = scrScrT(toks, { num: o.num, y: 0, n0 });
    figs.push(scrSvgFig(z.w + 4, Math.ceil(z.h + 6), z.s)); n0 = z.n;
  });
  /* several scripts (the main one and the blocks «définir»): side by side where there is room — on paper, a tablet, a computer — one under the other on a phone */
  return figs.length > 1 ? '<div class="scrs">' + figs.join('') + '</div>' : figs[0] || scrSvgFig(40, 20, '');
}

/* ---------- what the pen drew, on squared paper ----------
   o: { grid: 20 (a square = 20 steps; 0 — no grid), w: 340, h: 220, start: [x, y] (the starting point), label } */
function scrDrawInner(S, o, W, H, k0) {
  const L = S.lines, pts = L.length ? L.flatMap(l => [[l[0], l[1]], [l[2], l[3]]]) : [[S.x, S.y]];
  if (o.start) pts.push(o.start);
  const pad = 18;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 - x0 < 20) { x0 -= 10; x1 += 10; } if (y1 - y0 < 20) { y0 -= 10; y1 += 10; }
  const k = k0 || Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0), 2);
  const ox = (W - k * (x1 - x0)) / 2 - k * x0, oy = (H + k * (y1 - y0)) / 2 + k * y0;
  const P = (x, y) => [ox + k * x, oy - k * y];
  let s = '';
  const g = o.grid;
  if (g) {
    for (let gx = Math.ceil((-ox / k) / g) * g; P(gx, 0)[0] <= W + 0.01; gx += g) { const a = P(gx, 0)[0]; s += '<line x1="' + fx(a, 1) + '" y1="0" x2="' + fx(a, 1) + '" y2="' + H + '" class="fgrid"/>'; }
    for (let gy = Math.ceil(((oy - H) / k) / g) * g; P(0, gy)[1] >= -0.01; gy += g) { const b = P(0, gy)[1]; s += '<line x1="0" y1="' + fx(b, 1) + '" x2="' + W + '" y2="' + fx(b, 1) + '" class="fgrid"/>'; }
  }
  L.forEach(l => { const a = P(l[0], l[1]), b = P(l[2], l[3]); s += '<line x1="' + fx(a[0], 1) + '" y1="' + fx(a[1], 1) + '" x2="' + fx(b[0], 1) + '" y2="' + fx(b[1], 1) + '" class="fhl"/>'; });
  if (o.start) { const a = P(o.start[0], o.start[1]); s += '<circle cx="' + fx(a[0], 1) + '" cy="' + fx(a[1], 1) + '" r="4.5" class="fpt"/>'; }
  return { s, k };
}
function scrDrawing(S, o) {
  o = o || {};
  const W = o.w || 340, H = o.h || 220;
  return svgFig(W, H, scrDrawInner(S, o, W, H).s, o.label || 'dessin du lutin');
}
/* four drawings A, B, C, D in one picture, at the same scale («Quel dessin obtient-on ?») */
function scrDrawings(list, o) {
  o = o || {};
  const n = list.length, cols = o.cols || 2, rows = Math.ceil(n / cols), W = 340, cw = W / cols, ch = o.ch || 150, H = rows * (ch + 22);
  const ks = list.map(S => scrDrawInner(S, o, cw - 10, ch).k), k = Math.min(...ks);
  let s = '';
  list.forEach((S, i) => {
    const cx = (i % cols) * cw, cy = Math.floor(i / cols) * (ch + 22);
    s += '<g transform="translate(' + fx(cx + 5, 1) + ',' + fx(cy + 20, 1) + ')"><rect x="0" y="0" width="' + fx(cw - 10, 1) + '" height="' + ch + '" rx="6" class="fbox"/>' + scrDrawInner(S, o, cw - 10, ch, k).s + '</g>' +
      '<text x="' + fx(cx + 8, 1) + '" y="' + fx(cy + 15, 1) + '" class="ftx" style="font-weight:600">' + 'ABCDEF'[i] + '</text>';
  });
  return svgFig(W, H, s, o.label || 'dessins');
}
