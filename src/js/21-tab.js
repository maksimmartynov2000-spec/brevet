/* ===================== TABLEUR: a small French spreadsheet (no DOM, runs in the tests too) =====================
   The rules of a spreadsheet in French (LibreOffice Calc, Excel), as the brevet uses it:
   a formula starts with «=», a number has a decimal comma (7,5), arguments are separated by «;», functions have
   French names (SOMME, MOYENNE, MAX, MIN…), «$» freezes the column or the row of an address when the formula is copied.
   A sheet is what was typed in the cells, as text: { A1: 'x', A2: '3', B2: '=2*A2+1' }.
     tabCalc(cells)            — the values: .v('B2') → 3 | 'texte' | true | { err: '#DIV/0!' } | null (empty cell)
     tabFill(cells, 'B2', 'B9') — «Recopier vers le bas / vers la droite»: the formula of B2 copied into B3…B9
     tabShift('=A2*$B$1', 0, 3) — the formula moved 3 rows down: '=A5*$B$1'
     tabSame(…)                — do two ways of filling a sheet always give the same numbers (the data changed at random)?
     tabFig(cells, o)          — a picture of the sheet for a question, like a screenshot of the exam */

const TAB_COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const tabCol = s => { let n = 0; for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const tabColS = i => (i < 26 ? TAB_COLS[i] : TAB_COLS[Math.floor(i / 26) - 1] + TAB_COLS[i % 26]);
const tabA = (c, r) => tabColS(c) + r;                                   /* column 1, row 2 → 'B2' */
const TAB_REF = /^(\$?)([A-Z]{1,2})(\$?)([1-9]\d{0,3})$/;
function tabRef(s) { const m = TAB_REF.exec(String(s).toUpperCase()); return m ? { c: tabCol(m[2]), r: +m[4], ac: !!m[1], ar: !!m[3] } : null; }
const tabRefS = f => (f.ac ? '$' : '') + tabColS(f.c) + (f.ar ? '$' : '') + f.r;
/* the cells of a block 'B2:D5', row by row */
function tabRange(a, b) {
  const p = typeof a === 'string' ? tabRef(a) : a, q = typeof b === 'string' ? tabRef(b) : b, out = [];
  for (let r = Math.min(p.r, q.r); r <= Math.max(p.r, q.r); r++) for (let c = Math.min(p.c, q.c); c <= Math.max(p.c, q.c); c++) out.push(tabA(c, r));
  return out;
}
const tabCells = s => (s.includes(':') ? tabRange(...s.split(':')) : [s]);   /* 'B2:B9' or 'B2' → addresses */

/* ---------- functions: French names; the English ones are recognised only to say how they are called in French ---------- */
const TAB_EN = { SUM: 'SOMME', AVERAGE: 'MOYENNE', MEAN: 'MOYENNE', COUNT: 'NB', COUNTA: 'NBVAL', COUNTIF: 'NB.SI', IF: 'SI', ROUND: 'ARRONDI', SQRT: 'RACINE', MEDIAN: 'MEDIANE',
  RAND: 'ALEA', RANDBETWEEN: 'ALEA.ENTRE.BORNES', PRODUCT: 'PRODUIT', POWER: 'PUISSANCE', INT: 'ENT', SOM: 'SOMME', SUMM: 'SOMME', MOYENE: 'MOYENNE' };
const tabNums = (vals) => vals.filter(v => typeof v === 'number');
function tabArgs(args, ctx, flat) {             /* values of the arguments; ranges give all their cells */
  const out = [];
  for (const a of args) {
    if (a.k === 'rg') { tabRange(a.a, a.b).forEach(x => out.push({ v: ctx.get(x), cell: true })); continue; }
    out.push({ v: tabEv(a, ctx), cell: a.k === 'r' });
  }
  return flat ? out.map(o => o.v) : out;
}
const tabErrOf = vs => vs.find(v => v && typeof v === 'object' && v.err);
/* a criterion of NB.SI: 6, "Pile", ">=10", "<>0" */
function tabCrit(c) {
  if (typeof c === 'number') return v => typeof v === 'number' && Math.abs(v - c) < 1e-9;
  const m = /^(<=|>=|<>|<|>|=)?\s*(.*)$/.exec(String(c)), op = m[1] || '=', n = tabNum(m[2]);
  if (n == null) return v => (op === '<>' ? String(v == null ? '' : v).toLowerCase() !== m[2].toLowerCase() : String(v == null ? '' : v).toLowerCase() === m[2].toLowerCase());
  return v => typeof v === 'number' && ({ '=': v === n, '<>': v !== n, '<': v < n, '>': v > n, '<=': v <= n, '>=': v >= n })[op];
}
const TAB_FN = {
  SOMME: (a, ctx) => { const vs = tabArgs(a, ctx), e = tabErrOf(vs.map(o => o.v)); if (e) return e; return vs.reduce((s, o) => s + (typeof o.v === 'number' ? o.v : (!o.cell && typeof o.v === 'boolean' ? +o.v : 0)), 0); },
  MOYENNE: (a, ctx) => { const vs = tabArgs(a, ctx, true), e = tabErrOf(vs); if (e) return e; const ns = tabNums(vs); return ns.length ? ns.reduce((s, v) => s + v, 0) / ns.length : { err: '#DIV/0!' }; },
  MAX: (a, ctx) => { const vs = tabArgs(a, ctx, true), e = tabErrOf(vs); if (e) return e; const ns = tabNums(vs); return ns.length ? Math.max(...ns) : 0; },
  MIN: (a, ctx) => { const vs = tabArgs(a, ctx, true), e = tabErrOf(vs); if (e) return e; const ns = tabNums(vs); return ns.length ? Math.min(...ns) : 0; },
  NB: (a, ctx) => tabNums(tabArgs(a, ctx, true)).length,
  NBVAL: (a, ctx) => tabArgs(a, ctx, true).filter(v => v != null && v !== '').length,
  'NB.SI': (a, ctx) => { if (a.length !== 2 || a[0].k !== 'rg') return { err: '#VALEUR!' }; const ok = tabCrit(tabEv(a[1], ctx)); return tabRange(a[0].a, a[0].b).filter(x => ok(ctx.get(x))).length; },
  MEDIANE: (a, ctx) => { const vs = tabArgs(a, ctx, true), e = tabErrOf(vs); if (e) return e; const ns = tabNums(vs).sort((x, y) => x - y), n = ns.length; return !n ? { err: '#NOMBRE!' } : n % 2 ? ns[(n - 1) / 2] : (ns[n / 2 - 1] + ns[n / 2]) / 2; },
  PRODUIT: (a, ctx) => { const vs = tabArgs(a, ctx, true), e = tabErrOf(vs); if (e) return e; return tabNums(vs).reduce((s, v) => s * v, 1); },
  SI: (a, ctx) => { if (a.length < 2 || a.length > 3) return { err: '#VALEUR!' }; const c = tabEv(a[0], ctx); if (c && c.err) return c; const t = typeof c === 'number' ? c !== 0 : !!c; return t ? tabEv(a[1], ctx) : a[2] ? tabEv(a[2], ctx) : false; },
  ARRONDI: (a, ctx) => tabNumFn(a, ctx, 2, (x, k) => { const p = Math.pow(10, Math.trunc(k)); return Math.sign(x) * Math.round(Math.abs(x) * p + 1e-9) / p; }),
  ENT: (a, ctx) => tabNumFn(a, ctx, 1, x => Math.floor(x)),
  ABS: (a, ctx) => tabNumFn(a, ctx, 1, x => Math.abs(x)),
  RACINE: (a, ctx) => tabNumFn(a, ctx, 1, x => (x < 0 ? { err: '#NOMBRE!' } : Math.sqrt(x))),
  PUISSANCE: (a, ctx) => tabNumFn(a, ctx, 2, (x, k) => Math.pow(x, k)),
  ALEA: (a, ctx) => (a.length ? { err: '#VALEUR!' } : ctx.rand()),
  'ALEA.ENTRE.BORNES': (a, ctx) => tabNumFn(a, ctx, 2, (x, y) => Math.ceil(x) + Math.floor(ctx.rand() * (Math.floor(y) - Math.ceil(x) + 1)))
};
function tabNumFn(a, ctx, n, f) {
  if (a.length !== n || a.some(x => x.k === 'rg')) return { err: '#VALEUR!' };
  const vs = a.map(x => tabEv(x, ctx)), e = tabErrOf(vs); if (e) return e;
  const ns = vs.map(v => (v == null ? 0 : v)); if (ns.some(v => typeof v !== 'number')) return { err: '#VALEUR!' };
  return f(...ns);
}

/* ---------- reading a formula ---------- */
const TAB_E = ru => { const e = new Error(ru); e.terr = ru; return e; };
const TAB_MSG = {
  times: 'Знак «×» таблица не понимает. Умножение — звёздочка «*».',
  div: 'Знак «÷» таблица не понимает. Деление — «/».',
  point: 'Во французской таблице десятичный знак — запятая: 7,5, а не 7.5.',
  sep: 'Аргументы функции разделяются точкой с запятой «;», например MAX(A2;B2): запятая — это десятичный знак.',
  letter: 'В формуле есть буква или слово без номера строки. Адрес ячейки — буква и число вместе, например A2.',
  par: 'Проверь скобки: каждая «(» должна закрываться «)».',
  empty: 'После «=» ничего нет.',
  cut: 'Формула оборвалась: после знака действия должно что-то стоять.',
  range: 'Диапазон (например B2:B7) можно использовать только внутри функции: SOMME(B2:B7).',
  bad: 'Таблица не может прочитать формулу. Проверь знаки и скобки.',
  two: 'Между двумя числами или адресами нужен знак действия: умножение — «*», деление — «/».'
};
/* «=somme(b2:b5)» → «=SOMME(B2:B5)»: like a spreadsheet, letters outside quotes become capitals */
const tabNorm = s => String(s == null ? '' : s).trim().split(/("[^"]*"?)/).map((p, i) => (i % 2 ? p : p.toUpperCase())).join('');
/* a number typed in a cell: «7,5», «-3», «1 200», «20 %» */
function tabNum(s) {
  const t = String(s).trim().replace(/[   ]/g, '').replace('−', '-');
  let m = /^([+-]?\d+(?:,\d+)?)%$/.exec(t); if (m) return +m[1].replace(',', '.') / 100;
  m = /^[+-]?\d+(?:,\d+)?$/.exec(t); return m ? +t.replace(',', '.') : null;
}
function tabLex(src) {
  const s = tabNorm(src), out = []; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '×') throw TAB_E(TAB_MSG.times);
    if (ch === '÷') throw TAB_E(TAB_MSG.div);
    if (/\d/.test(ch)) {
      const m = /^\d+(?:,\d+)?/.exec(s.slice(i)); i += m[0].length;
      if (s[i] === '.' && /\d/.test(s[i + 1] || '')) throw TAB_E(TAB_MSG.point);
      if (s[i] === ',') throw TAB_E(TAB_MSG.sep);
      out.push({ t: 'n', v: +m[0].replace(',', '.') }); continue;
    }
    if (ch === '$' || /[A-Z]/.test(ch)) {
      const m = /^\$?[A-Z]{1,2}\$?\d+/.exec(s.slice(i));
      if (m && !/[A-Z0-9.(]/.test(s[i + m[0].length] || '')) { out.push({ t: 'r', v: tabRef(m[0]) }); i += m[0].length; continue; }
      const w = /^[A-Z][A-Z0-9.]*/.exec(s.slice(i));
      if (w) {
        let j = i + w[0].length; while (s[j] === ' ') j++;
        if (s[j] === '(') { out.push({ t: 'f', v: w[0] }); i += w[0].length; continue; }
        if (w[0] === 'VRAI' || w[0] === 'FAUX') { out.push({ t: 'b', v: w[0] === 'VRAI' }); i += w[0].length; continue; }
      }
      throw TAB_E(ch === 'X' && /\d/.test(s[i - 1] || '') ? TAB_MSG.times.replace('Знак «×»', 'Буква «x»') : TAB_MSG.letter);
    }
    if (ch === '"') { const j = s.indexOf('"', i + 1); if (j < 0) throw TAB_E('Текст в формуле берут в кавычки с двух сторон: "Pile".'); out.push({ t: 's', v: s.slice(i + 1, j) }); i = j + 1; continue; }
    const two = s.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>') { out.push({ t: 'o', v: two }); i += 2; continue; }
    if ('+-*/^%&=<>'.includes(ch)) { out.push({ t: 'o', v: ch }); i++; continue; }
    if ('();:'.includes(ch)) { out.push({ t: ch }); i++; continue; }
    if (ch === ',') throw TAB_E(TAB_MSG.sep);
    if (ch === '.') throw TAB_E(TAB_MSG.point);
    throw TAB_E(TAB_MSG.bad);
  }
  return out;
}
/* formula text (with «=») → tree; throws an Error with .terr (Russian) when it cannot be read */
function tabParse(src) {
  const s = tabNorm(src);
  if (s[0] !== '=') throw TAB_E('Формула начинается со знака «=».');
  const tk = tabLex(s.slice(1)); let i = 0;
  if (!tk.length) throw TAB_E(TAB_MSG.empty);
  const peek = () => tk[i], take = () => tk[i++];
  const isOp = (t, ...os) => t && t.t === 'o' && os.includes(t.v);
  function cmp() { let l = cat(); while (isOp(peek(), '=', '<>', '<', '>', '<=', '>=')) { const o = take().v; l = { k: 'b', o, l, r: cat() }; } return l; }
  function cat() { let l = add(); while (isOp(peek(), '&')) { take(); l = { k: 'b', o: '&', l, r: add() }; } return l; }
  function add() { let l = mul(); while (isOp(peek(), '+', '-')) { const o = take().v; l = { k: 'b', o, l, r: mul() }; } return l; }
  function mul() { let l = pow(); while (isOp(peek(), '*', '/')) { const o = take().v; l = { k: 'b', o, l, r: pow() }; } return l; }
  function pow() { let l = una(); while (isOp(peek(), '^')) { take(); l = { k: 'b', o: '^', l, r: una() }; } return l; }
  function una() { if (isOp(peek(), '-', '+')) { const o = take().v; const x = una(); return o === '-' ? { k: 'u', x } : x; } return pct(); }
  function pct() { let x = prim(); while (isOp(peek(), '%')) { take(); x = { k: 'pc', x }; } return x; }
  function prim(inArg) {
    const t = take();
    if (!t) throw TAB_E(TAB_MSG.cut);
    if (t.t === 'n') return { k: 'n', v: t.v };
    if (t.t === 's') return { k: 's', v: t.v };
    if (t.t === 'b') return { k: 'n', v: t.v };
    if (t.t === 'r') {
      if (peek() && peek().t === ':') { take(); const u = take(); if (!u || u.t !== 'r') throw TAB_E(TAB_MSG.bad); if (!inArg) throw TAB_E(TAB_MSG.range); return { k: 'rg', a: t.v, b: u.v }; }
      return { k: 'r', ref: t.v };
    }
    if (t.t === 'f') {
      take();   /* ( */
      const args = [];
      if (peek() && peek().t === ')') take();
      else for (;;) {
        args.push(arg());
        const u = take();
        if (!u) throw TAB_E(TAB_MSG.par);
        if (u.t === ')') break;
        if (u.t !== ';') throw TAB_E(u.t === 'r' || u.t === 'n' ? TAB_MSG.two : TAB_MSG.bad);
      }
      return { k: 'f', n: t.v, a: args };
    }
    if (t.t === '(') { const x = cmp(); const u = take(); if (!u || u.t !== ')') throw TAB_E(TAB_MSG.par); return x; }
    if (t.t === ')') throw TAB_E(TAB_MSG.par);
    throw TAB_E(t.t === 'o' ? TAB_MSG.cut : TAB_MSG.bad);
  }
  function arg() {   /* an argument may be a range */
    const t = peek();
    if (t && t.t === 'r' && tk[i + 1] && tk[i + 1].t === ':') return prim(true);
    return cmp();
  }
  const tree = cmp();
  if (i < tk.length) { const t = tk[i]; throw TAB_E(t.t === ')' || t.t === '(' ? TAB_MSG.par : t.t === ':' ? TAB_MSG.range : t.t === 'n' || t.t === 'r' || t.t === 'f' ? TAB_MSG.two : TAB_MSG.bad); }
  return tree;
}
/* everything a tree uses: functions and addresses */
function tabWalk(n, f) { if (!n) return; f(n); if (n.l) tabWalk(n.l, f); if (n.r) tabWalk(n.r, f); if (n.x) tabWalk(n.x, f); if (n.a && Array.isArray(n.a)) n.a.forEach(x => tabWalk(x, f)); }
function tabUses(tree) { const refs = [], fns = []; tabWalk(tree, n => { if (n.k === 'r') refs.push(tabA(n.ref.c, n.ref.r)); if (n.k === 'rg') refs.push(...tabRange(n.a, n.b)); if (n.k === 'f') fns.push(n.n); }); return { refs, fns }; }

/* ---------- computing ---------- */
const tabIsErr = v => !!(v && typeof v === 'object' && v.err);
function tabArith(o, a, b) {
  if (tabIsErr(a)) return a; if (tabIsErr(b)) return b;
  const n = v => (v == null ? 0 : typeof v === 'boolean' ? +v : v);
  a = n(a); b = n(b);
  if (typeof a !== 'number' || typeof b !== 'number') return { err: '#VALEUR!' };
  if (o === '+') return a + b; if (o === '-') return a - b; if (o === '*') return a * b;
  if (o === '/') return b === 0 ? { err: '#DIV/0!' } : a / b;
  if (o === '^') { const p = Math.pow(a, b); return isFinite(p) ? p : { err: '#NOMBRE!' }; }
  return { err: '#VALEUR!' };
}
function tabEv(n, ctx) {
  switch (n.k) {
    case 'n': return n.v;
    case 's': return n.v;
    case 'r': { const v = ctx.get(tabA(n.ref.c, n.ref.r)); return v; }
    case 'rg': return { err: '#VALEUR!' };
    case 'u': { const v = tabEv(n.x, ctx); return tabArith('-', 0, v); }
    case 'pc': { const v = tabEv(n.x, ctx); return tabArith('/', v, 100); }
    case 'f': { const f = TAB_FN[n.n]; return f ? f(n.a, ctx) : { err: '#NOM?' }; }
    case 'b': {
      const a = tabEv(n.l, ctx), b = tabEv(n.r, ctx);
      if (n.o === '&') { if (tabIsErr(a)) return a; if (tabIsErr(b)) return b; return tabShow(a) + tabShow(b); }
      if ('+-*/^'.includes(n.o)) return tabArith(n.o, a, b);
      if (tabIsErr(a)) return a; if (tabIsErr(b)) return b;
      const x = a == null ? 0 : a, y = b == null ? 0 : b;
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).toLowerCase() < String(y).toLowerCase() ? -1 : String(x).toLowerCase() > String(y).toLowerCase() ? 1 : 0;
      return { '=': Math.abs(c) < 1e-12, '<>': Math.abs(c) >= 1e-12, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[n.o];
    }
  }
  return { err: '#VALEUR!' };
}
/* the values of a sheet, computed on demand; a cell that uses itself (even through others) shows Err:522 */
const TAB_CIRC = { err: 'Err:522', circ: true };
function tabCalc(cells, rand) {
  const memo = new Map(), busy = new Set(), rnd = rand || Math.random;
  const get = a => {
    if (memo.has(a)) return memo.get(a);
    if (busy.has(a)) return TAB_CIRC;
    busy.add(a);
    const v = tabCellVal(cells[a], { get, rand: rnd });
    busy.delete(a); memo.set(a, v); return v;
  };
  return { v: get };
}
function tabCellVal(raw, ctx) {
  if (raw == null || String(raw).trim() === '') return null;
  const s = String(raw).trim();
  if (s[0] === '=') {
    let tree; try { tree = tabParse(s); } catch (e) { return { err: '#ERREUR', ru: e.terr || TAB_MSG.bad }; }
    const v = tabEv(tree, ctx);
    if (v == null) return 0;               /* =A1 with A1 empty shows 0 */
    if (typeof v === 'number' && !isFinite(v)) return { err: '#NOMBRE!' };
    return v;
  }
  const n = tabNum(s); return n == null ? s : n;
}
/* a value as the cell shows it: 7,5 · -3 · VRAI · #DIV/0! (at most 10 significant digits, like the default format) */
function tabShow(v) {
  if (v == null) return '';
  if (tabIsErr(v)) return v.err;
  if (typeof v === 'boolean') return v ? 'VRAI' : 'FAUX';
  if (typeof v === 'number') {
    if (Object.is(v, -0)) v = 0;
    let t = Math.abs(v) >= 1e11 || (Math.abs(v) < 1e-5 && v !== 0) ? v.toExponential(5).replace(/\.?0+e/, 'e').replace('e', 'E') : String(+v.toPrecision(10));
    return t.replace('.', ',');
  }
  return String(v);
}
/* what a constant cell shows: the number in the French way (the text as typed) */
const tabShowRaw = raw => { const n = tabNum(raw); return n == null ? String(raw) : /%\s*$/.test(String(raw)) ? String(raw).replace(/\s+/g, '').replace('.', ',') : tabShow(n); };

/* ---------- copying a formula ---------- */
/* every address not frozen by «$» moves with the cell: dc columns to the right, dr rows down; out of the sheet → #REF! */
function tabShift(f, dc, dr) {
  const s = tabNorm(f);
  if (s[0] !== '=') return s;
  return s.split(/("[^"]*")/).map((p, i) => (i % 2 ? p : p.replace(/(^|[^A-Z0-9.$])(\$?)([A-Z]{1,2})(\$?)(\d+)(?![A-Z0-9(.])/g, (m, pre, ac, col, ar, row) => {
    const c = ac ? tabCol(col) : tabCol(col) + dc, r = ar ? +row : +row + dr;
    return pre + (c < 0 || r < 1 ? '#REF!' : ac + tabColS(c) + ar + r);
  }))).join('');
}
/* «Recopier»: the content of `from` copied into every cell up to `to` (down the column or along the row) */
function tabFill(cells, from, to) {
  const out = Object.assign({}, cells), p = tabRef(from), q = tabRef(to), raw = cells[from];
  if (!p || !q || raw == null) return out;
  tabRange(p, q).forEach(a => { if (a === from) return; const t = tabRef(a); out[a] = String(raw).trim()[0] === '=' ? tabShift(raw, t.c - p.c, t.r - p.r) : raw; });
  return out;
}

/* ---------- checking a formula by what it computes ----------
   Two ways of filling the sheet are «the same» when the cells `targets` show the same values with the data of the
   exercise AND with other numbers put at random in the data cells: so a formula with the right address passes, and a
   formula that only copies a number (=3*4+5 instead of =3*A2+5) or takes the wrong cell is caught. */
const tabClose = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
  : tabIsErr(a) || tabIsErr(b) ? tabIsErr(a) && tabIsErr(b) && a.err === b.err : (a == null ? '' : String(a)) === (b == null ? '' : String(b)));
function tabSame(base, mine, ref, targets, o) {
  o = o || {};
  const data = Object.keys(base).filter(a => !(o.fixed || []).includes(a) && !targets.includes(a) && String(base[a]).trim()[0] !== '=' && tabNum(base[a]) != null);
  const r = mkRng(o.seed || 12345);
  const res = { ok: true, orig: true };
  let tries = 0;
  for (let k = 0; k <= (o.trials || 6) && tries < 40; tries++) {
    const b = Object.assign({}, base);
    if (k > 0) data.forEach(a => { const v = tabNum(base[a]); b[a] = String(Number.isInteger(v) ? r.nz(-20, 60) : r.ri(-200, 600) / 10).replace('.', ','); });
    const A = tabCalc(Object.assign({}, b, mine), () => 0.5), B = tabCalc(Object.assign({}, b, ref), () => 0.5);
    if (k > 0 && targets.some(t => tabIsErr(B.v(t)))) continue;   /* these random numbers break the right formula itself (÷0): other numbers */
    for (const t of targets) {
      const a = A.v(t), bb = B.v(t);
      if (!tabClose(a, bb)) { res.ok = false; if (k === 0) res.orig = false; if (!res.first) res.first = { cell: t, trial: k, mine: a, ref: bb }; }
    }
    if (!res.ok && k > 0) break;
    k++;
  }
  /* then each data cell in turn much bigger and much smaller, the others as on the sheet: a range one cell short
     (=MIN(B2:B5) for =MIN(B2:B6)) is caught even when the random numbers never made that cell the smallest */
  if (res.ok) {
    for (const a of data) {
      for (const d of [1000, -1000]) {
        const b = Object.assign({}, base); b[a] = String(tabNum(base[a]) + d).replace('.', ',');
        const A = tabCalc(Object.assign({}, b, mine), () => 0.5), B = tabCalc(Object.assign({}, b, ref), () => 0.5);
        if (targets.some(t => tabIsErr(B.v(t)))) continue;
        for (const t of targets) {
          const x = A.v(t), y = B.v(t);
          if (!tabClose(x, y)) { res.ok = false; if (!res.first) res.first = { cell: t, trial: 'cell ' + a, mine: x, ref: y }; }
        }
        if (!res.ok) return res;
      }
    }
  }
  return res;
}
/* the student's formula → a verdict for 05-grade.js. spec: { k: 'formula', key: '=3*A2+5', at: 'B2', sh: {cells}, fill: 'B9'?, fixed?: [...] } */
function tabGradeFormula(spec, input) {
  const raw = String(input || '').trim();
  if (!raw) return R_NO(GM('', 'Напиши формулу.'), { empty: true });
  const s = tabNorm(raw);
  if (s[0] !== '=') {
    let ok = false; try { tabParse('=' + s); ok = true; } catch (e) { /* not even a formula */ }
    return R_NO(GM('', 'Формула в таблице всегда начинается со знака «=»' + (ok ? ': без него таблица покажет этот текст, а не результат.' : '.')));
  }
  let tree; try { tree = tabParse(s); } catch (e) { return R_NO(GM('', e.terr || TAB_MSG.bad), { syntax: true }); }
  const use = tabUses(tree);
  const en = use.fns.find(f => !TAB_FN[f] && TAB_EN[f]);
  if (en) return R_NO(GM('', 'Во французской таблице функция называется ' + TAB_EN[en] + ', а не ' + en + '. На экзамене таблица французская.'));
  const unk = use.fns.find(f => !TAB_FN[f]);
  if (unk) return R_NO(GM('', 'Таблица не знает функцию ' + unk + ' — она покажет #NOM?. Проверь название.'));
  if (use.refs.includes(spec.at)) return R_NO(GM('', 'Формула ссылается на свою же ячейку ' + spec.at + ': таблица не может посчитать ячейку через её же результат.'));
  const keyTree = tabParse(spec.key), keyUse = tabUses(keyTree);
  const one = c => ({ [spec.at]: c });
  const mine = spec.fill ? tabFill(Object.assign({}, spec.sh, one(s)), spec.at, spec.fill) : one(s);
  const ref = spec.fill ? tabFill(Object.assign({}, spec.sh, one(spec.key)), spec.at, spec.fill) : one(spec.key);
  const tg = spec.fill ? tabRange(spec.at, spec.fill) : [spec.at];
  const strip = m => { const o = {}; tg.forEach(a => { o[a] = m[a]; }); return o; };
  const res = tabSame(spec.sh, strip(mine), strip(ref), tg, { fixed: spec.fixed, seed: 777 });
  if (res.ok) return R_OK();
  if (keyUse.refs.length && !use.refs.length) return R_NO(GM('', 'В формуле нет ни одного адреса — только числа. Нужно указать ячейки (например ' + keyUse.refs[0] + '): тогда при другом числе в ячейке или после растягивания формула посчитает заново.'));
  /* «=-B1^2+3»: in a spreadsheet the minus sticks to the number in B1, so this is (−B1)² + 3 — a classic trap */
  const neg = /(?:^=|\()\s*-\s*(\$?[A-Z]{1,2}\$?\d+)\s*\^\s*(\d+)/.exec(s);
  if (neg) {
    const fx1 = s.replace(/(^=|\()\s*-\s*(\$?[A-Z]{1,2}\$?\d+)\s*\^/g, '$1-1*$2^');
    const m1 = spec.fill ? tabFill(Object.assign({}, spec.sh, one(fx1)), spec.at, spec.fill) : one(fx1);
    if (tabSame(spec.sh, strip(m1), strip(ref), tg, { fixed: spec.fixed, seed: 777 }).ok) return R_NO(GM('', 'В таблице минус перед адресом возводится в степень вместе с числом: -' + neg[1] + '^' + neg[2] + ' — это (−' + neg[1] + ')^' + neg[2] + ', то есть без минуса. Чтобы вычесть степень, поставь скобки: -(' + neg[1] + '^' + neg[2] + ').'));
  }
  const atRes = tabSame(spec.sh, one(s), one(spec.key), [spec.at], { fixed: spec.fixed, seed: 778 });
  if (spec.fill && atRes.ok) return R_NO(GM('', 'В ячейке ' + spec.at + ' формула считает верно, но её растягивают до ' + spec.fill + ', а при растягивании адреса сдвигаются вместе с формулой: в ' + spec.fill + ' она превратится в «' + esc(mine[spec.fill]) + '» и возьмёт не те ячейки.' + (/\$/.test(s) ? ' Знак $ не даёт адресу сдвигаться — здесь он мешает.' : '')));
  if (res.orig) return R_NO(GM('', 'С этими числами ответ совпадает случайно: формула берёт не те ячейки или в ней стоит готовое число вместо адреса. Поменяй мысленно число в ячейке — пересчитается ли формула правильно?'), { near: true });
  const f = res.first;
  if (f && typeof f.ref === 'number' && !tabIsErr(f.mine)) return R_NO(GM('', 'Проверь по ячейке ' + f.cell + ': с числами из таблицы твоя формула даёт ' + esc(tabShow(f.mine)) + ', а должно получиться ' + tabShow(f.ref) + '.'));
  if (f && tabIsErr(f.mine)) return R_NO(GM('', 'Таблица покажет ' + f.mine.err + ' в ячейке ' + f.cell + (f.mine.err === '#VALEUR!' ? ': формула пытается считать с текстом (например, с заголовком столбца).' : f.mine.err === '#DIV/0!' ? ': получается деление на ноль.' : '.')));
  return R_NO();
}
/* a live sheet: the student fills cells. spec: { k: 'sheet', sh: {cells shown}, key: {cell: right content}, tg: ['B2:B9'], fixed? }
   input: JSON of the cells the student typed, { B2: '=…', … } */
function tabGradeSheet(spec, input) {
  let mine = {}; try { mine = typeof input === 'string' ? JSON.parse(input || '{}') : (input || {}); } catch (e) { mine = {}; }
  const tg = [].concat(...spec.tg.map(tabCells));
  const typed = tg.filter(a => mine[a] != null && String(mine[a]).trim() !== '');
  if (!typed.length) return R_NO(GM('', 'Заполни ячейки ' + spec.tg.join(', ') + '.'), { empty: true });
  for (const a of typed) { const t = String(mine[a]).trim(); if (t[0] === '=') { try { tabParse(t); } catch (e) { return R_NO(GM('', 'Ячейка ' + a + ': ' + (e.terr || TAB_MSG.bad)), { syntax: true }); } } }
  const missing = tg.filter(a => !typed.includes(a));
  const firstOk = typed.length && tabSame(spec.sh, { [tg[0]]: mine[tg[0]] }, { [tg[0]]: spec.key[tg[0]] }, [tg[0]], { fixed: spec.fixed, seed: 779 }).ok;
  if (missing.length) return R_NO(GM('', firstOk ? 'Первая формула верна. Теперь её нужно скопировать: выбери ' + tg[0] + ', нажми «Recopier» и коснись ' + tg[tg.length - 1] + '.' : 'Заполнены не все ячейки: ещё ' + missing.slice(0, 4).join(', ') + (missing.length > 4 ? '…' : '') + '.'));
  const notF = tg.filter(a => String(spec.key[a] || '').trim()[0] === '=' && String(mine[a]).trim()[0] !== '=');
  if (notF.length) return R_NO(GM('', 'В ячейке ' + notF[0] + ' число, а нужна формула: число не пересчитается, если данные изменятся.'));
  const all = (m) => { const o = {}; tg.forEach(a => { o[a] = m[a]; }); return o; };
  for (const a of typed) {
    if (String(mine[a]).trim()[0] !== '=') continue;
    const en = tabUses(tabParse(mine[a])).fns.find(f => TAB_EN[f] && !TAB_FN[f]);
    if (en) return R_NO(GM('', 'Ячейка ' + a + ': во французской таблице функция называется ' + TAB_EN[en] + ', а не ' + en + '.'));
  }
  const res = tabSame(spec.sh, all(mine), all(spec.key), tg, { fixed: spec.fixed, seed: 780 });
  if (res.ok) return R_OK();
  if (firstOk) return R_NO(GM('', 'В ' + tg[0] + ' формула верна, но в ' + res.first.cell + ' — нет. Выбери ' + res.first.cell + ': в строке fx видно, какие ячейки берёт формула там.' + (typed.some(a => /\$/.test(String(mine[a]))) ? ' Знак $ не даёт адресу сдвигаться при копировании — здесь он мешает.' : '')));
  if (res.orig) return R_NO(GM('', 'С этими числами всё совпадает, но формулы берут не те ячейки или в них стоят готовые числа. Если поменять данные, результат станет неверным.'), { near: true });
  const f = res.first;
  return R_NO(GM('', 'Ячейка ' + f.cell + ': получается ' + (esc(tabShow(f.mine)) || 'пусто') + ', а должно быть ' + tabShow(f.ref) + '.'));
}

/* ---------- a picture of a sheet (a question, a solution, a printed sheet) ----------
   o: { cols: 4, rows: 6 (how much to show), sel: 'B2' (selected cell, its content in the formula bar),
        f: true (cells show their formulas), q: { B5: '?' } (cells shown with a mark), hide: ['C2'] (shown empty), hl: ['B2:B6'] } */
function tabFig(cells, o) {
  o = o || {};
  const keys = Object.keys(cells).map(tabRef).filter(Boolean);
  const nc = o.cols || Math.max(1, ...keys.map(k => k.c + 1)), nr = o.rows || Math.max(1, ...keys.map(k => k.r));
  const val = tabCalc(cells, () => 0.5), hl = new Set([].concat(...(o.hl || []).map(tabCells))), hide = new Set(o.hide || []);
  let h = '<div class="xls' + (o.f ? ' xf' : '') + '" lang="fr">';
  if (o.sel) h += '<div class="xbar"><span class="xnm">' + o.sel + '</span><span class="xfx">fx</span><span class="xfm">' + esc(tabNorm(cells[o.sel] || '')) + '</span></div>';
  h += '<table class="xgrid"><tr><th class="xc"></th>';
  for (let c = 0; c < nc; c++) h += '<th class="xh' + (o.sel && tabRef(o.sel).c === c ? ' on' : '') + '">' + tabColS(c) + '</th>';
  h += '</tr>';
  for (let r = 1; r <= nr; r++) {
    h += '<tr><th class="xr' + (o.sel && tabRef(o.sel).r === r ? ' on' : '') + '">' + r + '</th>';
    for (let c = 0; c < nc; c++) {
      const a = tabA(c, r), raw = cells[a], q = o.q && o.q[a];
      let t = '', cls = '';
      if (q != null) { t = q; cls = ' q'; }
      else if (!hide.has(a) && raw != null && String(raw).trim() !== '') {
        const isF = String(raw).trim()[0] === '=';
        if (isF && o.f) { t = esc(tabNorm(raw)); cls = ' fm'; }
        else { const v = isF ? val.v(a) : null; t = esc(isF ? tabShow(v) : tabShowRaw(raw)); cls = (isF ? typeof v === 'number' : tabNum(raw) != null) ? ' nb' : ''; }
      }
      if (o.sel === a) cls += ' sel';
      if (hl.has(a)) cls += ' hl';
      h += '<td class="xd' + cls + '">' + t + '</td>';
    }
    h += '</tr>';
  }
  return h + '</table></div>';
}
