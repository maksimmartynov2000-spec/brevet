/* ===================== QUESTIONS ON SCREEN: statement, answer fields, maths keypad ===================== */
/* statement block: text (FR/RU), big formula, figure */
function qHtml(it, num) {
  let h = '<div class="instr">' + (num ? '<span class="exnum">' + num + '</span>' : '') + bt(it.q) + '</div>';
  if (it.m) h += '<div class="prompt">' + K(mi(it.m), true) + '</div>';
  else if (it.tex) h += '<div class="prompt">' + K(it.tex, true) + '</div>';
  if (it.fig) h += '<div class="figw">' + it.fig + '</div>';
  return h;
}
/* the right answer, as TeX */
function keyTex(spec, it) {
  if (spec.show) return spec.show;
  const f = spec.forms || [];
  if (spec.k === 'mcq') return '\\text{' + String(spec.opts[spec.c].fr).replace(/\$[^$]*\$/g, m => m).replace(/[{}\\$]/g, '') + '}';
  if (spec.k === 'order') return '';
  if (spec.k === 'ratio') return String(spec.key).split(':').join(' : ');
  if (spec.k === 'list') return String(spec.key).split(',').map(x => texNum(x.trim())).join(' ;\\; ');
  if (spec.k === 'dur') return '\\text{' + durStr(+spec.key, spec.u || 'hm') + '}';
  if (spec.k === 'time') return '\\text{' + clock24(+spec.key) + '}';
  if (spec.k === 'num' && (spec.dp != null || spec.sf != null)) return texNum(String(spec.key));
  if (spec.k === 'expr') return mi(spec.key);
  if (spec.k === 'num') { const v = ev(parse(spec.key), {}); if (f.includes('std')) return stdTex(v); return mi(spec.key); }
  if (spec.k === 'sol') return (spec.v || 'x') + '=' + splitList(spec.key).map(x => mi(x)).join(' \\text{ ou } ');
  if (spec.k === 'subj') return mi(spec.v + '=' + spec.key);
  return '';
}
const unitTex = u => u ? '\\;\\text{' + String(u).replace(/%/g, '\\%').replace(/€/g, '€').replace(/²/g, '}^2\\text{').replace(/³/g, '}^3\\text{') + '}' : '';
function answerHtml(spec) {
  if (spec.k === 'formula') return '<code class="xcode">' + esc(tabNorm(spec.key)) + '</code>' + (spec.fill ? ' <span class="muted">в ' + spec.at + ', затем копия до ' + spec.fill + '</span>' : '');
  if (spec.k === 'sheet') {
    /* one formula copied over a range: the first cell and «копия до …»; otherwise every cell */
    const tg = [].concat(...spec.tg.map(tabCells)), f = tg[0], one = c => esc(tabNorm(spec.key[c] == null ? '' : spec.key[c]));
    const fill = tg.length > 1 && spec.tg.length === 1 && String(spec.key[f] || '').trim()[0] === '=' && tg.every(a => tabNorm(tabFill({ [f]: spec.key[f] }, f, tg[tg.length - 1])[a] || '') === tabNorm(spec.key[a] || ''));
    if (fill || tg.length === 1) return f + ': <code class="xcode">' + one(f) + '</code>' + (fill ? ' <span class="muted">и копия до ' + tg[tg.length - 1] + '</span>' : '');
    return tg.map(a => a + ': <code class="xcode">' + one(a) + '</code>').join(' · ');
  }
  if (spec.k === 'scratch') return spec.mode === 'fill' ? (() => { const lab = scrBlankLab(spec.prog); return scrBlanks(spec.prog).map(b => lab(b) + ' ' + (b.t === 'b' ? '<span class="muted">блок</span> «' + esc(scrBlockText(b.opts[+spec.key[b.q]])) + '»' : '<b>' + esc(scrNumS(spec.key[b.q])) + '</b>')).join(' · '); })()
    : '<div class="figw">' + scrFig(spec.ref) + '</div>';
  if (spec.k === 'multi') return spec.parts.map(p => (p.lab ? bt(p.lab) + ' ' : '') + answerHtml(p.spec)).join('<br>');
  if (spec.k === 'mcq') return '<b>' + 'ABCDEFGH'[spec.c] + '.</b> ' + bt(spec.opts[spec.c]);
  if (spec.k === 'order') return '<ol class="ordok">' + spec.items.map(s => '<li>' + bt(s) + '</li>').join('') + '</ol>';
  return K(keyTex(spec) + unitTex(spec.unit));
}
/* upto — how many steps are open (lesson mode shows them one by one); null — all of them */
function solHtml(it, upto, qi) {
  const all = it.sol || [], n = upto == null ? all.length : Math.min(all.length, Math.max(1, upto));
  return '<div class="sol">' + all.slice(0, n).map(s => {
    let h = '<div class="stp">';
    if (s.ru) h += '<div>' + rt(s.ru) + '</div>';
    if (s.m) h += '<div class="mth">' + K(mi(s.m) + unitTex(s.u)) + '</div>';
    if (s.tex) h += '<div class="mth">' + K(s.tex) + '</div>';
    if (s.svg) h += '<div class="figw">' + s.svg + '</div>';
    return h + '</div>';
  }).join('') + '</div>' + (n < all.length ? '<button type="button" class="btn small" ' + (qi == null ? 'id="bStep"' : 'data-stepq="' + qi + '"') + '>Следующий шаг · ' + n + ' из ' + all.length + '</button>' : redacHtml(it));
}
/* «Как записать на экзамене»: the model answer in French (Partie 2) */
function redacHtml(it) {
  if (!it.redac || !it.redac.length) return '';
  return '<div class="redac"><div class="chl">Как записать на экзамене</div><div class="redtx frtx" lang="fr">' + it.redac.map(l => '<p>' + rt(frTypo(l)) + '</p>').join('') + '</div></div>';
}
/* Under a field there are no hints about the form of the answer: the statement says it (as on the exam),
   and a wrong form is explained after «Проверить». Only how to type several answers is said. */
function fmtHelp(spec) {
  if (spec.k === 'sol') return 'Если решений несколько — через «;»';
  if (spec.k === 'list') return 'Несколько чисел — через «;»';
  if (spec.k === 'ratio') return 'Отношение — через «:»';
  return '';
}
function varsFor(it) {
  const s = new Set();
  const add = str => { try { varsOf(parse(str)).forEach(v => s.add(v)); } catch (e) { (String(str).match(/[a-zA-Z]/g) || []).forEach(v => s.add(v)); } };
  if (it.m) String(it.m).split(/[=;<>≤≥]/).forEach(p => p.trim() && add(p.replace(/root\(|sqrt\(|cbrt\(/g, '(')));
  fieldsOf(it.ans).forEach(f => { if (f.spec.k === 'expr' || f.spec.k === 'subj') { add(f.spec.key); if (f.spec.v) s.add(f.spec.v); } });
  if (fieldsOf(it.ans).every(f => f.spec.k !== 'expr' && f.spec.k !== 'subj')) return [];
  const arr = [...s].filter(v => /^[a-zA-Z]$/.test(v));
  if (!arr.length) arr.push('x');
  return arr.slice(0, 4);
}
const fieldsOf = spec => spec.k === 'multi' ? spec.parts.map(p => ({ lab: p.lab, spec: p.spec })) : [{ lab: null, spec }];

/* ---------- one answer field ----------
   st = { mark: 'ok'|'bad', reveal: bool, lock: bool } */
const FIELD_SPEC = {}, FIELD_VARS = {};
let VALS = {};                          /* current values of the fields on screen (practice or test) */
let ON_INPUT = null, ON_ENTER = null;   /* hooks of the screen: what to do on typing and on the ✓ key */
function fieldHtml(f, id, val, st) {
  const sp = f.spec; FIELD_SPEC[id] = sp;
  let h = '';
  if (f.lab) h += '<label class="flab" for="' + id + '">' + bt(f.lab) + '</label>';
  if (sp.k === 'mcq') {
    return h + '<div class="opts" role="radiogroup">' + sp.opts.map((o, k) => {
      let c = 'opt'; if (val !== '' && val != null && +val === k) c += ' on';
      if (st && st.reveal && k === sp.c) c += ' right'; else if (st && st.reveal && val !== '' && val != null && +val === k) c += ' wrong';
      return '<button type="button" class="' + c + '" role="radio" aria-checked="' + (c.includes(' on') ? 'true' : 'false') + '" data-opt="' + k + '" data-for="' + id + '"' + (st && st.lock ? ' disabled' : '') + '><span class="l">' + 'ABCDEFGH'[k] + '</span>' + bt(o) + '</button>';
    }).join('') + '</div>';
  }
  if (sp.k === 'order') {
    const chosen = String(val || '').split(',').filter(x => x !== '').map(Number);
    const lock = st && st.lock;
    h += '<div class="ord" data-ord="' + id + '">';
    h += '<ol class="ordsel">' + chosen.map((k, i) => '<li><button type="button" class="ordit on' + (st && st.reveal ? (k === i ? ' right' : ' wrong') : '') + '" data-ordrm="' + i + '" data-for="' + id + '"' + (lock ? ' disabled' : '') + '><span class="l">' + (i + 1) + '</span>' + bt(sp.items[k]) + '</button></li>').join('') +
      (chosen.length < sp.items.length ? '<li class="ordslot">' + (chosen.length ? 'Дальше — следующий шаг' : 'Нажимай на шаги ниже в нужном порядке') + '</li>' : '') + '</ol>';
    const pool = sp.perm.filter(k => !chosen.includes(k));
    if (pool.length) h += '<div class="ordpool">' + pool.map(k => '<button type="button" class="ordit" data-ordadd="' + k + '" data-for="' + id + '"' + (lock ? ' disabled' : '') + '>' + bt(sp.items[k]) + '</button>').join('') + '</div>';
    return h + '</div>';
  }
  if (sp.k === 'sheet') return h + '<div class="xlive" data-xs="' + id + '"></div>';
  if (sp.k === 'scratch' && sp.mode !== 'fill') return h + '<div class="sxed" data-sxe="' + id + '"></div>';
  if (sp.k === 'scratch') return h + scrFillHtml(sp, id, val, st);
  const cls = st && st.mark ? (st.mark === 'ok' ? ' ok' : ' bad') : '';
  if (sp.k === 'formula') return h + '<div class="unitrow fxrow"><span class="xnm">' + esc(sp.at) + '</span><span class="xfx">fx</span>' +
    '<input class="inp fx' + cls + '" id="' + id + '" data-field="' + id + '" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" inputmode="' + (ownKb() ? 'none' : 'text') + '" value="' + esc(val || '') + '"' + (st && st.lock ? ' readonly' : '') + ' aria-label="формула для ячейки ' + esc(sp.at) + '"></div>';
  h += '<div class="unitrow">' + (sp.pre ? '<span class="unit pre">' + esc(sp.pre) + '</span>' : '') +
    '<input class="inp' + cls + '" id="' + id + '" data-field="' + id + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" inputmode="' + (ownKb() ? 'none' : 'text') + '" value="' + esc(val || '') + '"' + (st && st.lock ? ' readonly' : '') + ' aria-label="ответ">' +
    (sp.unit ? '<span class="unit">' + esc(sp.unit) + '</span>' : '') + '</div>';
  h += '<div class="pv" id="pv-' + id + '"></div>';
  const fh = fmtHelp(sp); if (fh && !(st && st.lock)) h += '<div class="syn">' + fh + '</div>';
  return h;
}
function updatePreview(inp) {
  const id = inp.dataset.field, spec = FIELD_SPEC[id]; const pv = document.getElementById('pv-' + id); if (!pv || !spec) return;
  const v = inp.value.trim(); if (!v || inp.readOnly || /^-?\d+([.,]\d+)?$/.test(v) || spec.k === 'formula' || spec.k === 'scratch') { pv.innerHTML = ''; return; }
  try { pv.innerHTML = K(previewTex(spec, v.replace(/(\d),(\d)/g, '$1.$2'))); }
  catch (e) { pv.innerHTML = e && e.merr ? '<span class="err">' + esc(e.ru) + '</span>' : ''; }
}
/* attach behaviour to the fields of a block (each element once); vals = object that receives the values */
const once = el => { if (el.dataset.w) return false; el.dataset.w = '1'; return true; };
function wireFields(root, vals, lockAll) {
  VALS = vals;
  if (VIEW.words) wrapWords(root);
  $$('input.inp', root).filter(once).forEach(inp => {
    updatePreview(inp);
    inp.addEventListener('input', () => {
      const id = inp.dataset.field;
      if (inp.dataset.sub) { const o = jsonOr(vals[id], {}); o[inp.dataset.sub] = inp.value; vals[id] = JSON.stringify(o); } else vals[id] = inp.value;
      updatePreview(inp); if (ON_INPUT) ON_INPUT(id);
    });
    inp.addEventListener('focus', () => { if (inp.readOnly) return; ACTIVE = inp; showKb(FIELD_VARS[inp.dataset.field] || [], FIELD_SPEC[inp.dataset.field]); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); enterKey(); } });
  });
  $$('[data-sopt]', root).filter(once).forEach(b => b.addEventListener('click', () => {
    if (lockAll || b.disabled) return; const id = b.dataset.for, o = jsonOr(vals[id], {}); o[b.dataset.sub] = b.dataset.sopt; vals[id] = JSON.stringify(o);
    $$('[data-for="' + id + '"][data-sub="' + b.dataset.sub + '"]', root).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    vib(8); if (ON_INPUT) ON_INPUT(id);
  }));
  $$('[data-xs]', root).filter(once).forEach(el => {
    const id = el.dataset.xs, sp = FIELD_SPEC[id];
    xsMount(el, id, { sh: sp.sh, typed: jsonOr(vals[id], {}), tg: sp.tg, edit: sp.edit, cols: sp.cols, rows: sp.rows, lock: !!lockAll, sig: sp,
      onChange: t => { vals[id] = JSON.stringify(t); if (ON_INPUT) ON_INPUT(id); } });
  });
  $$('[data-sxe]', root).filter(once).forEach(el => {
    const id = el.dataset.sxe, sp = FIELD_SPEC[id];
    sxMount(el, id, { spec: sp, prog: jsonOr(vals[id], null) || scrCopy(sp.prog || SB.prog([SB.flag()])), lock: !!lockAll, sig: sp,
      onChange: pr => { vals[id] = JSON.stringify(pr); if (ON_INPUT) ON_INPUT(id); } });
  });
  $$('[data-opt]', root).filter(once).forEach(b => b.addEventListener('click', () => {
    if (lockAll || b.disabled) return; const id = b.dataset.for; vals[id] = b.dataset.opt;
    $$('[data-for="' + id + '"][data-opt]', root).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    vib(8); if (ON_INPUT) ON_INPUT(id);
  }));
  $$('[data-ord]', root).filter(once).forEach(box => box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || lockAll) return; const id = box.dataset.ord;
    const cur = String(vals[id] || '').split(',').filter(x => x !== '');
    if (b.dataset.ordadd != null) cur.push(b.dataset.ordadd); else if (b.dataset.ordrm != null) cur.splice(+b.dataset.ordrm);
    vals[id] = cur.join(','); vib(8);
    const wrap = document.createElement('div'); wrap.innerHTML = fieldHtml({ lab: null, spec: FIELD_SPEC[id] }, id, vals[id], null);
    box.replaceWith(wrap.firstChild); wireFields(root, vals, lockAll);
    if (ON_INPUT) ON_INPUT(id);
  }));
}

/* ---------- maths keypad ----------
   On a touch screen our keypad replaces the phone keyboard (fields have inputmode=none).
   With a mouse, or when the student chose the usual keyboard, the fields are ordinary: nothing blocks typing. */
const ownKb = () => !(DB && DB.kbd) && !!window.matchMedia && matchMedia('(pointer: coarse)').matches;
let ACTIVE = null;
const KEYS = [
  ['7'], ['8'], ['9'], ['+', 'op'], ['−', 'op', '-'], ['(', 'op'], [')', 'op'], ['^', 'op'], ['⌫', 'op', 'BK'],
  ['4'], ['5'], ['6'], ['×', 'op', '×'], ['/', 'op'], ['√', 'op'], ['x²', 'op', '^2'], [';', 'op', ' ; '], ['=', 'op'],
  ['1'], ['2'], ['3'], ['0'], [',', 'op', ','], ['π', 'op', 'π'], ['%', 'op', '%'], ['←', 'op', 'L'], ['→', 'op', 'R']];
function showKb(vars, spec) {
  const kb = $('#kb');
  if (!ownKb()) { kb.hidden = true; document.documentElement.style.setProperty('--kb-h', '0px'); if (ACTIVE && ACTIVE.inputMode === 'none') ACTIVE.inputMode = 'text'; return; }
  if (isTabSpec(spec)) {
    kb.innerHTML = kbTabHtml(spec); kb.hidden = false; document.documentElement.classList.add('kbon');
    document.documentElement.style.setProperty('--kb-h', kb.offsetHeight + 'px');
    $$('.k', kb).forEach(b => { b.addEventListener('pointerdown', e => e.preventDefault()); b.addEventListener('click', () => keyPress(b.dataset.k)); });
    if (ACTIVE) { const r = ACTIVE.getBoundingClientRect(); const lim = window.innerHeight - kb.offsetHeight - 80; if (r.bottom > lim) window.scrollBy({ top: r.bottom - lim, behavior: 'smooth' }); }
    return;
  }
  const vs = (vars || []).slice(0, 4);
  let h = '<div class="in">' + KEYS.map(([l, c, v]) => '<button type="button" class="k ' + (c || '') + '" data-k="' + esc(v || l) + '" aria-label="' + esc(l) + '">' + l + '</button>').join('');
  vs.forEach(v => h += '<button type="button" class="k v" data-k="' + v + '">' + v + '</button>');
  h += '<button type="button" class="k op fn hide" data-k="HIDE" style="grid-column:span ' + (9 - vs.length - 3) + '" aria-label="Скрыть клавиатуру">' + ico('kb') + '<span>скрыть</span></button>';
  h += '<button type="button" class="k go" data-k="ENTER" style="grid-column:span 3">' + (window.KB_GO || 'Проверить') + '</button></div>';
  kb.innerHTML = h; kb.hidden = false; document.documentElement.classList.add('kbon');
  document.documentElement.style.setProperty('--kb-h', kb.offsetHeight + 'px');
  $$('.k', kb).forEach(b => { b.addEventListener('pointerdown', e => e.preventDefault()); b.addEventListener('click', () => keyPress(b.dataset.k)); });
  if (ACTIVE) { const r = ACTIVE.getBoundingClientRect(); const lim = window.innerHeight - kb.offsetHeight - 80; if (r.bottom > lim) window.scrollBy({ top: r.bottom - lim, behavior: 'smooth' }); }
}
function hideKb() { const kb = $('#kb'); if (kb) kb.hidden = true; document.documentElement.classList.remove('kbon'); document.documentElement.style.setProperty('--kb-h', '0px'); if (ACTIVE) ACTIVE.blur(); ACTIVE = null; }
document.addEventListener('pointerdown', e => { if (!ACTIVE) return; if (e.target.closest('#kb') || e.target.closest('input.inp, input.xin, .xlive') || e.target.closest('button')) return; hideKb(); });
function keyPress(k) {
  const el = ACTIVE; if (!el) return;
  if (k === 'ENTER') return el.dataset.xin ? xsEnter(el.dataset.xin) : enterKey();
  if (k === 'HIDE') return hideKb();
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
  if (k === 'BK') { if (s === e && s > 0) el.setRangeText('', s - 1, s, 'end'); else el.setRangeText('', s, e, 'end'); }
  else if (k === 'L') { const p = Math.max(0, s - 1); el.setSelectionRange(p, p); }
  else if (k === 'R') { const p = Math.min(el.value.length, e + 1); el.setSelectionRange(p, p); }
  else if (/^[A-Z.]{3,}\($/.test(k)) { el.setRangeText(k, s, e, 'end'); const p = el.selectionStart; el.setRangeText(')', p, p, 'start'); }   /* SOMME() — the cursor inside */
  else { el.setRangeText(k === '√' ? '√(' : k, s, e, 'end'); if (k === '√') { const p = el.selectionStart; el.setRangeText(')', p, p, 'start'); } }
  el.focus({ preventScroll: true });
  el.dispatchEvent(new Event('input'));
  vib(5);
}
function enterKey() { if (ON_ENTER) ON_ENTER(); else hideKb(); }
/* a computer keyboard: Enter — check or go on; the letters A–D choose an answer when the screen has one question with options */
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || $('#sheet') || $('.cele')) return;
  const t = e.target, typing = t && t.matches && t.matches('input, textarea, select, [contenteditable]');
  if (e.key === 'Enter' && !typing && !(t && t.closest && t.closest('button, a, summary'))) { if (ON_ENTER && $('#app .q')) { e.preventDefault(); ON_ENTER(); } return; }
  if (typing || !/^[a-h]$/i.test(e.key)) return;
  const groups = $$('#app .opts'); if (groups.length !== 1) return;
  const b = $$('[data-opt]', groups[0])[e.key.toLowerCase().charCodeAt(0) - 97]; if (b && !b.disabled) { e.preventDefault(); b.click(); }
});

/* typed answer → what the checker reads: French decimal comma, π, % sign */
function tidyIn(spec, v) {
  if (v == null) return v;
  let s = String(v);
  if (spec.k === 'expr' || spec.k === 'subj') s = s.replace(/(\d),(\d)/g, '$1.$2');
  /* π is read by the engine itself (6π = 6 × π); a % sign after a number is the unit, not part of the number */
  if (spec.k === 'num' || spec.k === 'sol') s = s.replace(/%\s*$/, '');
  return s;
}
const gradeField = (spec, v) => grade(spec, tidyIn(spec, v));
const jsonOr = (s, d) => { if (s == null || s === '') return d; if (typeof s === 'object') return s; try { return JSON.parse(s); } catch (e) { return d; } };
