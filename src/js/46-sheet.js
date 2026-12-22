/* ===================== LIVE SHEET: a French spreadsheet on the screen =====================
   The student selects a cell, types in the formula bar (on a touch screen — our keypad: column letters, = + - * / ( ) : ;
   $ and SOMME, MOYENNE, MAX, MIN), taps cells to put their addresses into the formula, and copies a formula down or to
   the right («Recopier»). A formula with a mistake is refused with an explanation, as a real spreadsheet does.
   Used by the answer kind 'sheet' (src/js/45-fields.js), the lessons and the sandbox («Песочница»).
   The engine — reading formulas, values, copying — is src/js/21-tab.js. */

const XS = {};               /* id → the state of a sheet on the screen */
const XS_ERR = {
  '#DIV/0!': 'деление на ноль.',
  '#VALEUR!': 'в вычислении участвует текст (например, заголовок столбца) или диапазон вне функции.',
  '#NOM?': 'таблица не знает такую функцию. Во французской таблице: SOMME, MOYENNE, MAX, MIN…',
  '#REF!': 'после копирования адрес вышел за край листа.',
  '#NOMBRE!': 'такое число не вычислить (например, корень из отрицательного).',
  'Err:522': 'формула ссылается на свою же ячейку — посчитать её нельзя.',
  '#ERREUR': 'формула записана с ошибкой.'
};
/* o: { sh: cells of the exercise (locked), typed: cells the student filled, tg: ['B2:B9'] — the cells to fill (the others
        are locked), edit: more editable ranges, free: true — every cell is editable (sandbox), cols, rows, lock: read-only,
        sig: what is on the screen (same sig → the selection is kept after a redraw), onChange(typed) } */
function xsMount(el, id, o) {
  const prev = XS[id], keep = prev && prev.sig != null && prev.sig === o.sig;
  const st = XS[id] = Object.assign({ sel: null, copy: null, msg: '', showF: false }, keep ? { sel: prev.sel, showF: prev.showF } : {}, o, { el, id });
  st.typed = Object.assign({}, o.typed || {});
  st.ed = new Set([].concat(...[].concat(o.tg || [], o.edit || []).map(tabCells)));
  if (!st.sel) st.sel = (o.tg && o.tg.length ? tabCells(o.tg[0])[0] : 'A1');
  xsRender(id);
}
const xsEditable = (st, a) => !st.lock && (st.free || st.ed.has(a));
const xsCells = st => Object.assign({}, st.sh || {}, st.typed);
function xsSize(st) {
  const ks = Object.keys(xsCells(st)).concat([...st.ed]).map(tabRef).filter(Boolean);
  return { nc: st.cols || Math.max(3, ...ks.map(k => k.c + 1)), nr: st.rows || Math.max(3, ...ks.map(k => k.r)) };
}
function xsRender(id) {
  const st = XS[id], el = st && st.el; if (!el || !el.isConnected) return;
  const cells = xsCells(st), val = tabCalc(cells, Math.random), { nc, nr } = xsSize(st);
  const sel = tabRef(st.sel) || { c: 0, r: 1 }, raw = cells[st.sel];
  const own = ownKb();
  let h = '<div class="xbar"><span class="xnm">' + st.sel + '</span><span class="xfx">fx</span>' +
    '<input class="xin" data-xin="' + id + '" data-for="' + st.sel + '" value="' + esc(raw == null ? '' : raw) + '" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" inputmode="' + (own ? 'none' : 'text') + '"' +
    (xsEditable(st, st.sel) ? '' : ' readonly') + ' aria-label="содержимое ячейки ' + st.sel + '"></div>';
  h += '<div class="xmsg" role="status">' + (st.msg || '') + '</div>';
  h += '<div class="xsc"><table class="xgrid live"><tr><th class="xc"></th>';
  for (let c = 0; c < nc; c++) h += '<th class="xh' + (sel.c === c ? ' on' : '') + '">' + tabColS(c) + '</th>';
  h += '</tr>';
  for (let r = 1; r <= nr; r++) {
    h += '<tr><th class="xr' + (sel.r === r ? ' on' : '') + '">' + r + '</th>';
    for (let c = 0; c < nc; c++) {
      const a = tabA(c, r), x = cells[a];
      let t = '', cls = xsEditable(st, a) ? ' ed' : ' lk';
      if (x != null && String(x).trim() !== '') {
        const isF = String(x).trim()[0] === '=';
        if (isF && st.showF) { t = esc(x); cls += ' fm'; }
        else { const v = isF ? val.v(a) : null; t = esc(isF ? tabShow(v) : tabShowRaw(x)); if (isF ? typeof v === 'number' : tabNum(x) != null) cls += ' nb'; if (isF && tabIsErr(v)) cls += ' er'; }
      }
      if (a === st.sel) cls += ' sel';
      if (st.typed[a] != null && !(st.sh && st.sh[a] === st.typed[a])) cls += ' mine';
      h += '<td class="xd' + cls + '" data-a="' + a + '">' + t + '</td>';
    }
    h += '</tr>';
  }
  h += '</table></div>';
  if (!st.lock) h += '<div class="xtools">' +
    '<button type="button" class="btn small' + (st.copy === 'down' ? ' on' : '') + '" data-xa="down" title="Скопировать формулу вниз (recopier vers le bas)">Recopier ↓</button>' +
    '<button type="button" class="btn small' + (st.copy === 'right' ? ' on' : '') + '" data-xa="right" title="Скопировать формулу вправо (recopier vers la droite)">Recopier →</button>' +
    '<button type="button" class="btn small ghost" data-xa="del">Effacer</button>' +
    '<button type="button" class="btn small ghost' + (st.showF ? ' on' : '') + '" data-xa="f" aria-pressed="' + st.showF + '">' + (st.showF ? 'Значения' : 'Формулы') + '</button></div>';
  else h += '<div class="xtools"><button type="button" class="btn small ghost' + (st.showF ? ' on' : '') + '" data-xa="f" aria-pressed="' + st.showF + '">' + (st.showF ? 'Значения' : 'Формулы') + '</button></div>';
  el.innerHTML = h;
  xsWire(id);
}
function xsWire(id) {
  const st = XS[id], el = st.el, inp = $('.xin', el);
  $$('td[data-a]', el).forEach(td => {
    /* keep the cursor in the formula bar while a formula is being typed: a tap on a cell inserts its address */
    td.addEventListener('pointerdown', e => { if (document.activeElement === inp || ACTIVE === inp) e.preventDefault(); });
    td.addEventListener('click', () => xsTap(id, td.dataset.a));
  });
  $$('[data-xa]', el).forEach(b => {
    b.addEventListener('pointerdown', e => { if (document.activeElement === inp) e.preventDefault(); });
    b.addEventListener('click', () => xsAction(id, b.dataset.xa));
  });
  if (!inp) return;
  inp.addEventListener('focus', () => {
    if (inp.readOnly) { inp.blur(); return; }
    ACTIVE = inp; showKb([], { k: 'sheet' });
  });
  inp.addEventListener('input', () => { if (st.msg) { st.msg = ''; const m = $('.xmsg', el); if (m) m.innerHTML = ''; } });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); xsEnter(id); }
    else if (e.key === 'Escape') { e.preventDefault(); const raw = xsCells(st)[st.sel]; inp.value = raw == null ? '' : raw; inp.blur(); hideKb(); }
  });
  /* leaving the bar (a tap elsewhere, «Проверить»): what was typed goes into the cell */
  inp.addEventListener('blur', () => { if (XS[id] === st && st.el.isConnected && inp.isConnected && inp.dataset.for === st.sel) xsCommit(id); });
  /* (a re-render removes this bar while it still has the focus: the browser sends «blur», but the selection has already moved
     to another cell — what was typed here is committed already and must not go into that cell) */
}
/* what is said about a cell when it is selected */
function xsInfo(st, a) {
  const raw = xsCells(st)[a]; if (raw == null) return '';
  if (String(raw).trim()[0] === '=') {
    const v = tabCalc(xsCells(st), () => 0.5).v(a);
    if (tabIsErr(v)) return '<span class="err">' + esc(v.err) + ': ' + esc(v.ru || XS_ERR[v.err] || '') + '</span>';
  }
  return '';
}
function xsTap(id, a) {
  const st = XS[id], inp = $('.xin', st.el);
  if (st.copy) return xsCopyTo(id, a);
  const editing = inp && !inp.readOnly && (document.activeElement === inp || ACTIVE === inp);
  if (editing && /^=/.test(inp.value.trim()) && a !== st.sel) {
    /* the address goes where the cursor is, as in a real spreadsheet */
    const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
    inp.setRangeText(a, s, e, 'end'); inp.focus({ preventScroll: true }); inp.dispatchEvent(new Event('input')); vib(5);
    return;
  }
  if (editing && !xsCommit(id)) return;            /* a formula with a mistake stays in the bar until it is fixed */
  st.sel = a; st.msg = xsInfo(st, a); xsRender(id);
  const ni = $('.xin', st.el);
  if (ni && !ni.readOnly) { ni.focus({ preventScroll: true }); const n = ni.value.length; try { ni.setSelectionRange(n, n); } catch (e) { /* old browsers */ } }
  else if (ACTIVE) hideKb();
}
/* the bar → the cell. false: the formula has a mistake, nothing is changed */
function xsCommit(id) {
  const st = XS[id], inp = st && $('.xin', st.el); if (!inp || inp.readOnly || !st.sel) return true;
  const a = st.sel; let v = inp.value.trim();
  const old = st.typed[a] != null ? String(st.typed[a]) : (st.sh && st.sh[a] != null ? String(st.sh[a]) : '');
  if (v === old) return true;
  if (v[0] === '=') {
    v = tabNorm(v);
    try { tabParse(v); } catch (e) { st.msg = '<span class="err">' + esc(e.terr || TAB_MSG.bad) + '</span>'; const m = $('.xmsg', st.el); if (m) m.innerHTML = st.msg; vib([30, 40, 30]); return false; }
    const en = tabUses(tabParse(v)).fns.find(f => TAB_EN[f] && !TAB_FN[f]);
    st.msg = en ? '<span class="err">Во французской таблице — ' + TAB_EN[en] + ', а не ' + en + '. Таблица покажет #NOM?.</span>' : '';
  } else st.msg = '';
  if (v === '') delete st.typed[a]; else st.typed[a] = v;
  if (st.onChange) st.onChange(Object.assign({}, st.typed));
  return true;
}
/* Enter (the keypad's «Ввод» too): the cell is filled, the selection goes one row down — as in a spreadsheet */
function xsEnter(id) {
  const st = XS[id]; if (!xsCommit(id)) return;
  const p = tabRef(st.sel), below = p && tabA(p.c, p.r + 1);
  const { nr } = xsSize(st);
  if (below && p.r + 1 <= nr && xsEditable(st, below)) { st.sel = below; st.msg = st.msg || xsInfo(st, below); xsRender(id); const ni = $('.xin', st.el); if (ni) ni.focus({ preventScroll: true }); }
  else { xsRender(id); hideKb(); }
}
function xsAction(id, k) {
  const st = XS[id];
  if (k === 'f') { if (!xsCommit(id)) return; st.showF = !st.showF; xsRender(id); return; }
  if (k === 'del') { if (!xsEditable(st, st.sel)) { st.msg = 'Это данные задания — их менять не нужно.'; xsRender(id); return; } delete st.typed[st.sel]; st.msg = ''; if (st.onChange) st.onChange(Object.assign({}, st.typed)); xsRender(id); return; }
  if (k === 'down' || k === 'right') {
    if (st.copy === k) { st.copy = null; st.msg = ''; xsRender(id); return; }
    if (!xsCommit(id)) return;
    const raw = xsCells(st)[st.sel];
    if (raw == null || String(raw).trim() === '') { st.msg = 'Сначала выбери ячейку, в которой есть формула, — её и будем копировать.'; xsRender(id); return; }
    st.copy = k;
    st.msg = 'Коснись последней ячейки, до которой копировать ' + (k === 'down' ? 'вниз (в этом же столбце).' : 'вправо (в этой же строке).');
    xsRender(id); hideKb();
  }
}
function xsCopyTo(id, a) {
  const st = XS[id], from = st.sel, p = tabRef(from), q = tabRef(a), k = st.copy;
  if (a === from) { st.copy = null; st.msg = ''; xsRender(id); return; }
  if (k === 'down' ? q.c !== p.c || q.r < p.r : q.r !== p.r || q.c < p.c) { st.msg = k === 'down' ? 'Коснись ячейки ниже ' + from + ', в столбце ' + tabColS(p.c) + '.' : 'Коснись ячейки правее ' + from + ', в строке ' + p.r + '.'; xsRender(id); return; }
  const range = tabRange(p, q).filter(x => x !== from);
  if (range.some(x => !xsEditable(st, x))) { st.copy = null; st.msg = 'Туда копировать нельзя: там данные задания.'; xsRender(id); return; }
  const all = tabFill(xsCells(st), from, a);
  range.forEach(x => { st.typed[x] = all[x]; });
  st.copy = null;
  st.msg = 'Скопировано в ' + range[0] + (range.length > 1 ? ':' + range[range.length - 1] : '') + '. Выбери любую из этих ячеек — увидишь, как сдвинулись адреса.';
  if (st.onChange) st.onChange(Object.assign({}, st.typed));
  vib(10); xsRender(id);
}

/* ---------- the keypad for formulas (touch screens): replaces the maths keypad while a formula is typed ---------- */
const KEYS_TAB = [
  ['=', 'op'], ['A', 'cl'], ['B', 'cl'], ['C', 'cl'], ['D', 'cl'], ['E', 'cl'], ['F', 'cl'], ['G', 'cl'], ['⌫', 'op', 'BK'],
  ['7'], ['8'], ['9'], ['+', 'op'], ['−', 'op', '-'], ['(', 'op'], [')', 'op'], [':', 'op'], [';', 'op'],
  ['4'], ['5'], ['6'], ['*', 'op'], ['/', 'op'], ['^', 'op'], ['$', 'op'], [',', 'op'], ['%', 'op'],
  ['1'], ['2'], ['3'], ['0'], ['SOMME', 'op fx', 'SOMME(', 2], ['MOYENNE', 'op fx', 'MOYENNE(', 3],
  ['MAX', 'op fx', 'MAX('], ['MIN', 'op fx', 'MIN('], ['←', 'op', 'L'], ['→', 'op', 'R']];
const isTabSpec = spec => !!spec && (spec.k === 'formula' || spec.k === 'sheet');
function kbTabHtml(spec) {
  const own = window.KB_GO === null && spec.k !== 'sheet';      /* the button is in the bottom panel */
  let h = '<div class="in">' + KEYS_TAB.map(([l, c, v, span]) => '<button type="button" class="k ' + (c || '') + '" data-k="' + esc(v || l) + '" aria-label="' + esc(l) + '"' + (span ? ' style="grid-column:span ' + span + '"' : '') + '>' + l + '</button>').join('');
  h += '<button type="button" class="k op fn hide" data-k="HIDE" style="grid-column:span ' + (own ? 5 : 2) + '" aria-label="Скрыть клавиатуру">' + ico('kb') + '<span>скрыть</span></button>';
  if (!own) h += '<button type="button" class="k go" data-k="ENTER" style="grid-column:span 3">' + (spec.k === 'sheet' ? 'Ввод' : (window.KB_GO || 'Проверить')) + '</button>';
  h += '</div>';
  return h;
}
