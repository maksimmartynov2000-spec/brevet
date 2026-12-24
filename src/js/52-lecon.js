/* ===================== LESSONS «с нуля», SANDBOXES, and «watch it run» after an answer =====================
   A lesson (lecon({...}) in src/content, the tableur and Scratch chapters) is a few steps opened one after another with
   «Дальше»: an explanation, a sheet or a script to touch, two or three easy tasks. The tasks are checked and have solutions,
   but they do not count for the topics. A lesson done → DB.ls[id] (it travels in the progress code).
   The sandbox («Песочница») is a free sheet or a free Scratch with every block. What is in it stays on this device only:
   brevet:lab:<profile>:tb | al in localStorage. */

const lcOf = ch => LECONS.filter(l => l.ch === ch);
const LCN = id => LECONS.find(l => l.id === id);
const lcDone = id => !!(DB && DB.ls && DB.ls[id]);

/* ---------- the chapter screen: the lessons first ---------- */
function lessonsHtml(ch) {
  const ls = lcOf(ch); if (!ls.length) return '';
  const nd = ls.filter(l => lcDone(l.id)).length, nx = ls.find(l => !lcDone(l.id));
  return '<div class="sechead">Уроки с нуля<span class="secsub">' + (nd === ls.length ? 'все пройдены — к любому можно вернуться' : 'по 5–7 минут · пройдено ' + nd + ' из ' + ls.length) + '</span></div><div class="skills">' +
    ls.map((l, i) => '<a class="skill lcrow' + (l === nx && nd ? ' nx' : '') + '" href="#/lc/' + l.id + '"><span class="lcn' + (lcDone(l.id) ? ' done' : '') + '">' + (lcDone(l.id) ? ico('check') : i + 1) + '</span><span class="nm"><b>' + esc(l.ru) + '</b><span class="frn" lang="fr">' + esc(l.fr) + '</span></span>' +
      (l === nx && nd ? '<span class="pill b">следующий</span>' : '') + '</a>').join('') + '</div>';
}

/* ---------- after an answer: watch the script run (Scratch), open the sheet of the task (tableur) ----------
   A question may carry run: prog (+ runStart: { x, y, d }) and live: cells. st — the state of the question (done, xl, xt). */
function extraHtml(it, st, key) {
  if (!it || !st || !st.done || (!it.run && !it.live)) return '';
  let h = '<div class="row xtra">';
  if (it.run) h += '<button type="button" class="btn" data-xrun="' + key + '">' + ico('play') + 'Посмотреть, как выполняется</button>';
  if (it.live) h += '<button type="button" class="btn' + (st.xl ? ' on' : '') + '" data-xlive="' + key + '" aria-pressed="' + !!st.xl + '">' + ico('grid') + (st.xl ? 'Скрыть таблицу' : 'Открыть в таблице') + '</button>';
  h += '</div>';
  if (it.live && st.xl) h += '<div class="xlivebox"><p class="muted">Таблица этого задания. Выбери ячейку — в строке формул видно, что в ней записано. Поменяй число — формулы пересчитаются.</p><div class="xlive" id="xl-' + key + '"></div></div>';
  return h;
}
function wireExtra(root, it, st, key, rerender) {
  if (!root || !it) return;
  const r = root.querySelector('[data-xrun="' + key + '"]'); if (r) r.onclick = () => sxShowRun(it.run, { start: it.runStart });
  const l = root.querySelector('[data-xlive="' + key + '"]'); if (l) l.onclick = () => { st.xl = !st.xl; rerender(); };
  const box = root.querySelector('#xl-' + key);
  if (box) xsMount(box, 'xl-' + key, { sh: it.live, typed: st.xt || {}, free: true, sig: it, onChange: t => { st.xt = t; } });
}

/* ===================== the lesson player ===================== */
let LC = null;               /* { id, l, k: steps open, st: { step: task state }, typed: { step: cells }, progs: { step: program } } */
function viewLesson(id) {
  const l = LCN(id); if (!l) return go('#/prog');
  P = null;
  LC = { id, l, k: 1, st: {}, typed: {}, progs: {} };
  l.steps.forEach((s, i) => { if (s.task) LC.st[i] = lcNewTask(s); });
  chrome({ title: 'Урок', back: '#/ch/' + l.ch, tr: true, words: true, kb: true, task: true, onTr: () => {} });
  let h = lcHeadHtml();
  for (let i = 0; i < LC.k; i++) h += lcStepHtml(i);
  /* «Дальше» is always in the same place, the panel at the bottom of the screen (as in the tasks); the end of the lesson is on the page */
  h += '<div id="lcNavBox"></div><div class="dock" id="dock"></div>';
  shell(h, 'lesson'); lcNavPut(); dockWatch();
  for (let i = 0; i < LC.k; i++) lcMount(i);
  lcWireNav();
  if (!$('#app .bi')) $('#tTr').hidden = true;
}
function lcNewTask(s) {
  const seed = rnd(); let it = null;
  try { it = fixQ(s.task(mkRng(seed))); } catch (e) { console.error(e); }
  return { it, seed, vals: {}, tries: 0, done: false, ok: null, fb: null, sol: false, marks: [], n: 0 };
}
function lcHeadHtml() {
  const l = LC.l, ls = lcOf(l.ch), c = CH(l.ch);
  return '<section class="card hero lchead"><div class="htx"><span class="chnum">Урок ' + (ls.indexOf(l) + 1) + ' из ' + ls.length + (c ? ' · ' + esc(c.ru) : '') + '</span><b class="h2">' + esc(l.ru) + '</b><span class="frn" lang="fr">' + esc(l.fr) + '</span></div>' +
    '<div class="bar"><i id="lcBar" style="width:' + pct(LC.k, l.steps.length) + '%"></i></div></section>';
}
/* the explanation: paragraphs (a string or an array), formulas in $…$, the spreadsheet in `…`, **bold** for the key words */
const lcText = t => (t == null ? '' : '<div class="lctx">' + [].concat(t).map(p => '<p>' + rt(p).replace(/\*\*([^*<>]+)\*\*/g, '<b>$1</b>') + '</p>').join('') + '</div>');
function lcStepHtml(i) {
  const s = LC.l.steps[i];
  if (s.task) return '<section class="card q lcstep" id="lcs' + i + '">' + lcTaskInner(i) + '</section>';
  let h = '<section class="card lcstep" id="lcs' + i + '">' + lcText(s.t);
  if (s.fig) h += '<div class="figw">' + s.fig + '</div>';
  if (s.sheet) h += '<div class="xlive" id="lcx' + i + '"></div>';
  if (s.scr) h += '<div class="sxed" id="lcr' + i + '"></div>';
  if (s.ed) h += '<div class="sxed" id="lce' + i + '"></div>';
  return h + '</section>';
}
function lcTaskInner(i) {
  const s = LC.l.steps[i], T = LC.st[i], it = T.it;
  const tn = LC.l.steps.slice(0, i + 1).filter(x => x.task).length;
  let h = lcText(s.t) + '<div class="chips"><span class="chip">' + ico('pen') + 'Задание ' + tn + '</span><span class="chip ok">в темы не засчитывается</span></div>';
  if (!it) return h + '<p>Не получилось составить задание.</p>';
  const fs = fieldsOf(it.ans);
  fs.forEach((f, j) => { FIELD_VARS['l' + i + 'f' + j] = varsFor(it); });
  h += qHtml(it);
  h += '<div class="ansbox' + (fs.length > 1 ? ' multi' : '') + '">' + fs.map((f, j) => '<div class="part' + (T.marks[j] ? ' ' + T.marks[j] : '') + '">' + fieldHtml(f, 'l' + i + 'f' + j, T.vals['l' + i + 'f' + j], { mark: T.marks[j], reveal: T.done && T.ok === false, lock: T.done }) + '</div>').join('') + '</div>';
  if (T.fb) h += '<div class="fb pop ' + T.fb.cls + '" role="status"><b class="t">' + T.fb.t + '</b>' + (T.fb.m ? '<span>' + T.fb.m + '</span>' : '') + '</div>';
  h += '<div class="row qbtns">' + (T.done ? '' : '<button type="button" class="btn primary" data-lchk="' + i + '">' + ico('check') + 'Проверить</button>') + (T.sol ? '' : '<button type="button" class="btn ghost" data-lsol="' + i + '">Решение</button>') + '</div>';
  h += extraHtml(it, T, 'l' + i);
  if (T.sol) h += '<div class="solbox"><h3>Решение</h3>' + solSteps(it, T.step, i) + '</div>';
  return h;
}
function lcMount(i) {
  const s = LC.l.steps[i], el = $('#lcs' + i); if (!el) return;
  if (s.sheet) {
    const o = s.sheet;
    xsMount($('#lcx' + i), 'lcx' + i, { sh: o.sh || {}, tg: o.tg, edit: o.edit, free: !!o.free, cols: o.cols, rows: o.rows, typed: LC.typed[i] || {}, sig: s, onChange: t => { LC.typed[i] = t; } });
  }
  if (s.scr) sxMount($('#lcr' + i), 'lcr' + i, { prog: scrCopy(s.scr), lock: true, start: s.start || {}, sig: s });
  if (s.ed) sxMount($('#lce' + i), 'lce' + i, { prog: LC.progs[i] || scrCopy(s.ed.prog || SB.prog([SB.flag()])), pal: s.ed.pal || null, vars: s.ed.vars, start: s.ed.start || s.start || {}, free: !!s.ed.free, sig: s, onChange: p => { LC.progs[i] = p; } });
  if (s.task) lcWireTask(i);
  if (VIEW.words) wrapWords(el);
}
function lcWireTask(i) {
  const el = $('#lcs' + i), T = LC.st[i]; if (!el || !T || !T.it) return;
  ON_INPUT = id => { const m = /^l(\d+)f/.exec(id || ''); const X = m && LC && LC.st[+m[1]]; if (X && X.fb && !X.done) { X.fb = null; const f = $('#lcs' + m[1] + ' .fb'); if (f) f.remove(); } };
  ON_ENTER = () => { const m = ACTIVE && /^l(\d+)f/.exec(ACTIVE.dataset.field || ''); if (m) lcCheck(+m[1]); };
  window.KB_GO = 'Проверить';
  wireFields(el, T.vals, T.done);
  const c = el.querySelector('[data-lchk]'); if (c) c.onclick = () => lcCheck(i);
  const sb = el.querySelector('[data-lsol]'); if (sb) sb.onclick = () => { T.sol = true; T.step = 1; if (!T.done) { T.done = true; T.ok = false; } lcTaskRender(i); lcNavRender(); const x = $('#lcs' + i + ' .solbox'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $$('[data-stepq]', el).forEach(b => b.onclick = () => { T.step = b.dataset.all ? 99 : T.step + 1; lcTaskRender(i); if (!b.dataset.all) toView($$('#lcs' + i + ' .stp').pop()); });
  wireExtra(el, T.it, T, 'l' + i, () => lcTaskRender(i));
}
function lcTaskRender(i) {
  const el = $('#lcs' + i); if (!el) return;
  el.innerHTML = lcTaskInner(i); delete el.dataset.ww;
  lcWireTask(i);
  if (VIEW.words) wrapWords(el);
  if (LC.st[i].done) hideKb();
}
function lcCheck(i) {
  const T = LC && LC.st[i]; if (!T || T.done || !T.it) return;
  const fs = fieldsOf(T.it.ans); let allOk = true, empty = false, msg = null, near = false, syntax = false; T.marks = [];
  fs.forEach((f, j) => {
    const g = gradeField(f.spec, T.vals['l' + i + 'f' + j]);
    if (g.empty) { empty = f.spec.k === 'order' && g.msg ? g.msg.ru : empty || true; return; }
    if (g.syntax) syntax = true;
    if (!g.ok) { allOk = false; if (g.near) near = true; if (!msg && g.msg) msg = g.msg.ru; }
    T.marks[j] = g.ok ? 'ok' : 'bad';
  });
  if (empty) { T.fb = { cls: 'info', t: typeof empty === 'string' ? empty : 'Сначала ответь', m: '' }; T.marks = []; return lcTaskRender(i); }
  if (syntax && !allOk) { T.fb = { cls: 'near', t: 'Не получается прочитать ответ', m: msg || '' }; return lcTaskRender(i); }
  T.tries++;
  if (allOk) { T.done = true; T.ok = true; T.fb = { cls: 'ok', t: T.tries === 1 ? 'Верно!' : 'Теперь верно', m: '' }; vib(25); }
  else { vib([40, 60, 40]); T.fb = { cls: near ? 'near' : 'bad', t: near ? 'Почти' : 'Пока неверно', m: (msg || '') + (T.tries >= 2 ? ' Открой решение — в уроке это нормально.' : ' Исправь и проверь ещё раз.') }; }
  lcTaskRender(i);
  if (T.done) lcNavRender();
  else { const c = $('#lcs' + i); if (c) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); } }
}
/* under the last open step: «Дальше», or — at the end — the lesson is done */
function lcNavHtml() {
  const l = LC.l, n = l.steps.length, T = LC.st[LC.k - 1];
  if (T && !T.done) return '';
  if (LC.k < n) return '<div class="dockr lcnav"><span class="muted">шаг ' + LC.k + ' из ' + n + '</span><button type="button" class="btn primary big" id="lcNext">' + ico('play') + 'Дальше</button></div>';
  const ls = lcOf(l.ch), at = ls.indexOf(l), nx = ls.slice(at + 1).find(x => !lcDone(x.id)) || ls.find(x => x !== l && !lcDone(x.id));
  const tp = chTopics(l.ch).find(t => !isM(t.id));
  return '<section class="nextbox hot lcend"><b class="t">' + ico('check') + ' Урок пройден</b><span class="muted">' + (nx ? 'Следующий урок — «' + esc(nx.ru) + '».' : 'Все уроки главы пройдены — дальше темы главы: там задания как на экзамене.') + '</span><div class="row">' +
    (nx ? '<a class="btn primary" href="#/lc/' + nx.id + '">' + ico('play') + 'Следующий урок</a>' : tp ? '<a class="btn primary" href="#/t/' + tp.id + '">' + ico('play') + esc(tp.ru) + '</a>' : '') +
    '<a class="btn" href="#/ch/' + l.ch + '">К главе</a></div></section>';
}
function lcNavRender() {
  if (!$('#lcNavBox')) return;
  lcNavPut(); lcWireNav();
}
function lcNavPut() {
  const h = lcNavHtml(), end = LC.k >= LC.l.steps.length;
  $('#lcNavBox').innerHTML = end ? h : ''; $('#dock').innerHTML = end ? '' : h;
}
function lcWireNav() {
  /* the last step is open (and its task answered): the lesson is done */
  if (LC.k >= LC.l.steps.length && !(LC.st[LC.k - 1] && !LC.st[LC.k - 1].done) && !lcDone(LC.id)) { DB.ls[LC.id] = Date.now(); save(); }
  const b = $('#lcNext'); if (!b) return;
  b.onclick = () => {
    if (VIEW.trOn) setTr(false);               /* the next step is in French again */
    const i = LC.k++; hideKb();
    $('#lcNavBox').insertAdjacentHTML('beforebegin', lcStepHtml(LC.k - 1));
    lcMount(LC.k - 1);
    const bar = $('#lcBar'); if (bar) bar.style.width = pct(LC.k, LC.l.steps.length) + '%';
    lcNavRender();
    if ($('#app .bi')) $('#tTr').hidden = false;
    const el = $('#lcs' + (i + 1)); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
}

/* ===================== SANDBOXES ===================== */
const LAB = { tb: { ic: 'grid', ru: 'Песочница · таблица' }, al: { ic: 'play', ru: 'Песочница · Scratch' } };
const labKey = k => 'lab:' + (DB ? DB.id : 'x') + ':' + k;
/* examples to start from: the cells of a sheet */
function labTbEx() {
  const fn = { A1: 'x', A2: 'f(x)' };
  [-3, -2, -1, 0, 1, 2, 3].forEach((x, i) => { fn[tabColS(i + 1) + '1'] = String(x); });
  fn.B2 = '=2*B1^2-3'; Object.assign(fn, tabFill(fn, 'B2', 'H2'));
  return [
    { ru: 'Покупки', cells: { A1: 'Article', B1: 'Prix (€)', C1: 'Quantité', D1: 'Total (€)', A2: 'Cahier', B2: '2,5', C2: '4', D2: '=B2*C2', A3: 'Stylo', B3: '1,2', C3: '10', D3: '=B3*C3', A4: 'Classeur', B4: '4,8', C4: '2', D4: '=B4*C4', A6: 'Total', D6: '=SOMME(D2:D4)' } },
    { ru: 'Функция', cells: fn },
    { ru: 'Оценки', cells: { A1: 'Élève', B1: 'Note', A2: 'Léa', B2: '14', A3: 'Hugo', B3: '9', A4: 'Inès', B4: '17', A5: 'Tom', B5: '11', A6: 'Zoé', B6: '15', A8: 'Moyenne', B8: '=MOYENNE(B2:B6)', A9: 'Étendue', B9: '=MAX(B2:B6)-MIN(B2:B6)' } },
    { ru: 'Пустой лист', cells: {} }
  ];
}
function labAlEx() {
  return [
    { ru: 'Квадрат', prog: SB.prog([SB.flag(), SB.clear(), SB.goto(-50, -50), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnR(90)]), SB.pu()]) },
    { ru: 'Многоугольник', prog: SB.prog([SB.flag(), SB.clear(), SB.goto(-40, -80), SB.point(90), SB.ask('Combien de côtés ?'), SB.set('n', SB.ans()), SB.pd(), SB.repeat(SB.v('n'), [SB.move(60), SB.turnR(SB.div(360, SB.v('n')))]), SB.pu()]) },
    { ru: 'Программа вычислений', prog: SB.prog([SB.flag(), SB.ask('Choisis un nombre.'), SB.set('x', SB.ans()), SB.set('y', SB.mul(SB.add(SB.v('x'), 3), 2)), SB.say(SB.v('y'))]) },
    { ru: 'Кубик', prog: SB.prog([SB.flag(), SB.set('d', SB.rand(1, 6)), SB.ifelse(SB.eq(SB.v('d'), 6), [SB.say('Gagné !', 2)], [SB.say(SB.join('Perdu : ', SB.v('d')), 2)])]) },
    { ru: 'Свой блок', prog: SB.prog([SB.flag(), SB.clear(), SB.goto(-150, -50), SB.point(90), SB.pd(), SB.call('carré', 40), SB.pu(), SB.move(70), SB.pd(), SB.call('carré', 80), SB.pu()], [SB.def('carré %1', ['côté'], [SB.repeat(4, [SB.move(SB.p('côté')), SB.turnR(90)])])]) },
    { ru: 'Пусто', prog: SB.prog([SB.flag()]) }
  ];
}
function viewLab(k) {
  const L = LAB[k]; if (!L) return go('#/prog');
  P = null;
  chrome({ title: L.ru, back: '#/ch/' + k, tab: -1, kb: k === 'tb' });
  const ex = k === 'tb' ? labTbEx() : labAlEx();
  let saved = LS.get(labKey(k), null);
  if (k === 'tb' && !isObj(saved)) saved = null;
  if (k === 'al' && !(saved && Array.isArray(saved.s))) saved = null;
  const intro = k === 'tb'
    ? 'Свободный лист: пиши числа и формулы (с «=»), копируй вниз и вправо, меняй числа — формулы пересчитаются. Функции — по-французски: `SOMME`, `MOYENNE`, `MAX`, `MIN`.'
    : 'Свободный Scratch: все блоки, свои переменные и свой блок. Собери скрипт, нажми «Запустить» или «Шаг» — блок, который выполняется, подсвечен.';
  let h = '<section class="card"><p class="muted">' + rt(intro) + '</p><p class="muted small">Сохраняется только на этом устройстве.</p><div class="labex"><span class="muted">Начать с примера:</span>' +
    ex.map((e, i) => '<button type="button" class="btn small" data-lex="' + i + '">' + esc(e.ru) + '</button>').join('') + '</div></section>';
  h += '<section class="card labbox"><div class="' + (k === 'tb' ? 'xlive' : 'sxed') + '" id="labW"></div></section>';
  shell(h, 'lab');
  const mount = v => {
    if (k === 'tb') xsMount($('#labW'), 'lab', { sh: {}, typed: v, free: true, cols: 8, rows: 16, sig: null, onChange: t => LS.set(labKey(k), t) });
    else sxMount($('#labW'), 'lab', { prog: v, free: true, sig: null, onChange: p => LS.set(labKey(k), p) });
  };
  mount(saved || (k === 'tb' ? Object.assign({}, ex[0].cells) : scrCopy(ex[0].prog)));
  $$('[data-lex]').forEach(b => b.onclick = () => {
    const e = ex[+b.dataset.lex], put = () => { const v = k === 'tb' ? Object.assign({}, e.cells) : scrCopy(e.prog); LS.set(labKey(k), v); mount(v); toast('Пример «' + e.ru + '»'); };
    const cur = LS.get(labKey(k), null), empty = !cur || (k === 'tb' ? !Object.keys(cur).length : !(cur.s && cur.s.length > 1));
    if (empty) put(); else confirmSheet('Заменить то, что сейчас в песочнице?', 'Пример «' + esc(e.ru) + '» встанет вместо твоего ' + (k === 'tb' ? 'листа' : 'скрипта') + '. Вернуть прежний будет нельзя.', 'Заменить', put);
  });
}

ROUTES.push([/^#\/lc\/([\w.-]+)$/, m => viewLesson(m[1])], [/^#\/lab\/(tb|al)$/, m => viewLab(m[1])]);
