/* ===================== LEARNING MODEL: mastery, reviews, readiness, what was done today ===================== */
const TP = id => TOPICS.find(t => t.id === id);
const PB = id => PROBLEMS.find(p => p.id === id);
const CH = id => CHAPTERS.find(c => c.id === id);
const chNum = id => CHAPTERS.findIndex(c => c.id === id) + 1;
const MAIN = () => TOPICS;                                    /* every topic counts for the readiness */
const skOf = id => DB.sk[id] || { a: 0, c: 0, s: 0, m: 0, t: 0, r: '' };
const isM = id => !!(DB.sk[id] && DB.sk[id].m);
const isWeak = id => { const s = DB.sk[id]; return !!s && /0/.test((s.r || '').slice(-3)) && !/11$/.test(s.r || ''); };
const isDue = id => { const s = DB.sk[id]; return !!s && !!s.m && !!s.due && Date.now() >= s.due; };
const totalTasks = () => dbTasks(DB);
const todayKey = () => ymd(new Date());
const todayN = () => DB.days[todayKey()] || 0;
const dayLog = () => { const k = todayKey(); return DB.log[k] = Object.assign({ n: 0, ok: 0, tr: 0, w: 0 }, DB.log[k]); };
/* what was done today on this device, topic by topic and problem by problem — for «Сегодня» (not in the progress code) */
function today() {
  const k = todayKey();
  if (!DB.td || DB.td.day !== k) DB.td = { day: k, tp: {}, pb: {} };
  return DB.td;
}

/* A topic is mastered after MASTER_N right answers in a row at the first try (30-store.js).
   A mastered topic is due for a review after 3, 10 and 30 days (then every 30): «Программа» marks it «повторить».
   Right — the next date; wrong — the topic returns to work and needs MASTER_N right answers in a row again. */
const REV = [3, 10, 30];
/* one answer at the first try. → 'new' (just mastered) | 'kept' (review passed) | 'lost' (review failed) | null.
   o.sec — seconds spent on the task */
function record(id, ok, o) {
  const now = Date.now();
  const s = DB.sk[id] = Object.assign({ a: 0, c: 0, s: 0, m: 0, t: 0, r: '' }, DB.sk[id]);
  const due = !!s.m && !!s.due && now >= s.due;
  s.a++; if (ok) { s.c++; s.s++; } else s.s = 0; s.t = now; s.r = ((s.r || '') + (ok ? '1' : '0')).slice(-8);
  let ev = null;
  if (s.m) {
    if (due && ok) { s.rv = Math.min(7, (s.rv || 0) + 1); s.due = plusDays(now, REV[Math.min(s.rv, REV.length - 1)]); ev = 'kept'; }
    else if (due) { s.m = 0; s.s = 0; s.rv = 0; s.due = 0; ev = 'lost'; }
    else if (!ok) slip(s);
  } else if (s.s >= MASTER_N) { s.m = 1; s.md = now; s.rv = 0; s.due = plusDays(now, REV[0]); ev = 'new'; }
  if (o && o.sec > 0) s.tm = Math.max(1, Math.min(510, Math.round(s.tm ? 0.7 * s.tm + 0.3 * o.sec : o.sec)));
  const x = today().tp[id] = today().tp[id] || { n: 0, ok: 0, ev: null }; x.n++; if (ok) x.ok++; if (ev) x.ev = ev;
  dayNote(ok);
  if (ev === 'new') { const t = TP(id); celebrate({ ic: 'check', title: 'Тема освоена', text: (t ? t.ru : '') + ' — ' + MASTER_N + ' верных ответов подряд. Через 3 дня в «Программе» у неё появится пометка «повторить».' }); }
  return ev;
}
/* a mistake in a mastered topic outside a review (a mixed set, a mock exam): the topic is marked «повторить» at once */
function slip(s) { s.rv = Math.max(0, (s.rv || 0) - 1); s.due = Date.now(); }
/* every checked answer of the day: the counters and the readiness of the day */
function dayNote(ok) {
  const k = todayKey(); DB.days[k] = (DB.days[k] || 0) + 1;
  const lg = dayLog(); lg.n++; if (ok) lg.ok++;
  DB.rd[k] = ready().p;
  trimOld();
  save();
}
/* more than 400 days of history: the oldest days are kept as one total */
function trimOld() {
  const ks = Object.keys(DB.days).sort(); if (ks.length <= 400) return;
  const cut = ks[ks.length - 400], o = DB.old || { upto: cut, n: 0, days: 0 };
  ks.slice(0, ks.length - 400).forEach(k => { o.n += DB.days[k] || 0; if (DB.days[k]) o.days++; delete DB.days[k]; delete DB.log[k]; delete DB.goalH[k]; });
  if (o.upto < cut) o.upto = cut; DB.old = o;
  const rk = Object.keys(DB.rd).sort(); rk.slice(0, Math.max(0, rk.length - 200)).forEach(k => delete DB.rd[k]);
}

/* ---------- time spent studying today ----------
   Counted every 15 seconds while a task is on screen (a topic, a problem, a mock exam, the words) and the student
   has touched the screen or the keyboard within the last minute: a phone left open on a task does not count. */
let ACT = 0;
['pointerdown', 'keydown', 'input'].forEach(ev => document.addEventListener(ev, () => { ACT = Date.now(); }, true));
const STUDY = /^#\/(t\/|pb\/|exam\/run|mots\/rev|lc\/|lab\/)/;
setInterval(() => {
  if (!DB || READONLY || document.visibilityState !== 'visible' || Date.now() - ACT > 60000 || !STUDY.test(location.hash)) return;
  const lg = dayLog(); lg.sec = (lg.sec || 0) + 15; saveSoon();
}, 15000);

/* ---------- a task of a topic that needs no calculator (Partie 1) ---------- */
const rnd = () => Math.floor(Math.random() * 1e9);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* a type of the topic «as on the exam» (the live sheet and the Scratch editor are for training only) */
const paperVi = t => { const vs = t.paper && t.paper.length ? t.paper : [0]; return vs[Math.floor(Math.random() * vs.length)]; };
function noCalcItem(t) {
  for (let k = 0; k < 24; k++) {
    const vi = paperVi(t), seed = rnd();
    try { if (!t.gen(mkRng(seed), vi).calc) return { tid: t.id, vi, seed }; } catch (e) { /* try other numbers */ }
  }
  return null;
}
const isShort = t => !t.calc && t.ch !== 'lg' && t.paper.length > 0;              /* can be asked in Partie 1: no calculator, and it is maths, not the language trainer */

/* ---------- readiness for the brevet ---------- */
function ready() {
  const main = MAIN(), m = main.filter(t => isM(t.id)).length;
  const pbs = PROBLEMS.length ? PROBLEMS.reduce((s, p) => s + ((DB.pb[p.id] || {}).best || 0), 0) / PROBLEMS.length : 0;
  const last = DB.exams.filter(e => e.mode === 'blanc' || e.mode === 'p1' || e.mode === 'p2').slice(-1)[0];
  const ex = last && last.max ? last.note / last.max : 0;
  return { p: Math.round(100 * (0.5 * (main.length ? m / main.length : 0) + 0.25 * pbs + 0.25 * ex)), m, n: main.length, pb: Math.round(100 * pbs), ex: last ? Math.round(100 * ex) : null };
}
/* how the readiness changed over n days: null when there is nothing to compare with */
function readyDelta(n) {
  const now = ready().p, lim = addDaysKey(todayKey(), -n);
  const k = Object.keys(DB.rd || {}).filter(x => x <= lim).sort().pop();
  return k == null ? null : now - DB.rd[k];
}
function chProgress(ch) { const ts = MAIN().filter(t => t.ch === ch); return [ts.filter(t => isM(t.id)).length, ts.length]; }

/* ---------- the order of the topics in a chapter, as on its screen: base first, then the brevet level ---------- */
const chTopics = ch => [1, 2].flatMap(l => TOPICS.filter(t => t.ch === ch && t.lvl === l));
/* after a topic is mastered: the next topic of its chapter that is not mastered yet (null — nothing left after it) */
function nextTopic(id) {
  const t = TP(id); if (!t) return null;
  const list = chTopics(t.ch), i = list.findIndex(x => x.id === id);
  return list.slice(i + 1).find(x => !isM(x.id)) || null;
}

/* ===================== PRACTICE: one topic, endless questions =====================
   mode: a topic id — that topic; 'err' — topics with recent mistakes; 'mix:<chapter>' — a chapter mixed */
let P = null;                /* { mode, id, it, vi, seed, vals, tries, hint, sol, done, ok, fb, n, tr, due, t0, away, sec } */
const VROT = {};
function pickVi(t) { const k = VROT[t.id] = ((VROT[t.id] == null ? Math.floor(Math.random() * t.variants) : VROT[t.id] + 1)) % t.variants; return k; }
function makeItem(t) {
  const vi = pickVi(t), seed = rnd();
  let it; try { it = t.gen(mkRng(seed), vi); } catch (e) { console.error(t.id, e); it = null; }
  return { it, vi, seed };
}
const isSet = mode => mode === 'err' || mode.startsWith('mix:');
/* which topic a practice mode serves next (null — nothing left) */
function nextTopicFor(mode, cur) {
  if (mode.startsWith('mix:')) {
    const ch = mode.slice(4); const ts = TOPICS.filter(t => t.ch === ch);
    const pool = ts.filter(t => !isM(t.id)); const src = pool.length && Math.random() < 0.7 ? pool : ts;
    return (src[Math.floor(Math.random() * src.length)] || {}).id;
  }
  if (mode === 'err') { const ws = TOPICS.filter(t => isWeak(t.id)); return ws.length ? ws[Math.floor(Math.random() * ws.length)].id : null; }
  return cur;
}
function viewPractice(mode) {
  const id = isSet(mode) ? nextTopicFor(mode, null) : mode;
  const t = TP(id);
  if (!t) {
    if (mode === 'err') { P = null; chrome({ title: 'Работа над ошибками', back: '#/prog', tab: 1 }); return shell('<section class="card"><h3>Ошибок нет</h3><p class="muted">Сейчас нет тем, где последние ответы были с ошибками. Отличная работа!</p><a class="btn primary" href="#/prog">К программе</a></section>'); }
    return go('#/prog');
  }
  P = { mode, id, n: 0 }; newQuestion();
}
function newQuestion(keepTopic) {
  if (!keepTopic && P.mode !== P.id) {
    const nx = nextTopicFor(P.mode, P.id);
    if (!nx) return viewPractice(P.mode);
    if (nx !== P.id) { P.switched = TP(P.id) && P.n ? P.id : null; P.id = nx; }
  }
  const { it, vi, seed } = makeItem(TP(P.id));
  startItem(it, vi, seed);
}
/* a task on screen, from zero: nothing typed, no hints, French text, a clean draft sheet */
function startItem(it, vi, seed) {
  Object.assign(P, { it, vi, seed, vals: {}, tries: 0, hint: 0, sol: false, done: false, ok: null, fb: null, rec: false, step: 0, tr: false, trc: false, tip: null, due: isDue(P.id), t0: Date.now(), away: 0, hid: 0, sec: 0, timed: false, marks: [], ev: null });
  renderPractice(true);
}
const practiceBack = t => (P.mode === 'err' ? '#/prog' : '#/ch/' + t.ch);

/* ---------- the time spent on a task: counted only while the page is on screen, shown only after the answer ---------- */
const swSec = () => (P ? Math.max(0, Math.round((Date.now() - P.t0 - P.away) / 1000)) : 0);
const SLOW = 120;            /* Partie 1 gives 20 minutes for 9 questions: about two minutes each */
function timeHtml() {
  if (!P.timed) return '';
  const slow = !P.it.calc && P.sec > SLOW;
  return '<span class="tmc' + (slow ? ' slow' : '') + '" id="swc">' + ico('timer') + mmss(P.sec) + (slow ? ' · дольше 2 минут' : '') + '</span>';
}
document.addEventListener('visibilitychange', () => { if (!P || P.done) return; if (document.visibilityState === 'hidden') P.hid = Date.now(); else if (P.hid) { P.away += Date.now() - P.hid; P.hid = 0; } });

/* ---------- the screen of a task ----------
   #tmain — the statement, the options, the hints, the solution: it scrolls. #dock — the panel at the bottom that is always on screen:
   the hints, the answer field, «Проверить», then «Дальше». #draft — the ruled sheet to write on (tablets and computers, 48-draft.js).
   From 1100 px: two columns, the draft and the dock on the right. Only #tmain and #dock are drawn again after an answer: the draft stays. */
const DOCKED = f => !['mcq', 'order', 'sheet', 'scratch'].includes(f.spec.k);   /* one typed answer — its field is in the dock, next to «Проверить» */
const WIDEQ = it => fieldsOf(it.ans).some(f => f.spec.k === 'sheet' || (f.spec.k === 'scratch' && f.spec.mode !== 'fill'));   /* the live sheet, the Scratch editor: they need the whole width */
const solN = it => Math.max(1, (it.sol || []).length);
const solLeft = () => P.sol && P.step < solN(P.it);
function renderPractice(fresh) {
  const t = TP(P.id), it = P.it, s = skOf(P.id);
  const set = P.mode === 'err' ? 'ошибки' : P.mode.startsWith('mix:') ? 'вперемешку' : '';
  chrome({ title: t.ru, sub: dotsHtml(s) + (set ? '<span class="abset">' + set + '</span>' : ''), back: practiceBack(t), tr: true, trOn: P.tr, words: true, task: true, draft: !!it && !WIDEQ(it),
    onTr: on => { P.tr = on; if (on && !P.trc) { P.trc = true; dayLog().tr++; tipOff('tr'); saveSoon(); } } });
  if (!it) { shell('<section class="card"><p>Не получилось составить задание. Попробуй ещё раз.</p><button class="btn primary" onclick="newQuestion(true)">Новое задание</button></section>'); return; }
  const fs = fieldsOf(it.ans), inDock = fs.length === 1 && DOCKED(fs[0]);
  fs.forEach((f, i) => { FIELD_VARS['f' + i] = varsFor(it); });
  const field = (f, i) => '<div class="part' + partCls(i) + '">' + fieldHtml(f, 'f' + i, P.vals['f' + i], fieldState(i)) + '</div>';
  let h = '<section class="card q" id="qcard">';
  h += '<div class="chips">' + (it.calc ? '<span class="chip">' + ico('calc') + 'с калькулятором</span>' : '<span class="chip warn">' + ico('nocalc') + 'без калькулятора</span>') +
    (P.due ? '<span class="chip ok">' + ico('redo') + 'повторение</span>' : '') + (P.switched ? '<span class="chip ok">' + ico('check') + 'следующая тема</span>' : '') + '</div>';
  /* the hint about tapping words — only where the statement is French (in «Язык бревета» the question itself may be in Russian) */
  if (it.q && typeof it.q === 'object' && it.q.fr !== it.q.ru) h += tipHtml('tr', 'Условие по-французски, как на экзамене. Незнакомое слово — нажми на него, появится перевод. Весь текст по-русски — кнопка «Перевод» вверху.');
  h += '<div class="stmt">' + qHtml(it) + '</div>';
  if (!inDock || (P.done && P.vals.f0)) h += '<div class="ansbox' + (fs.length > 1 ? ' multi' : '') + (P.done ? ' done' : '') + '">' + fs.map(field).join('') + '</div>';
  h += extraHtml(it, P, 'p');
  if (P.hint) h += '<div class="hints">' + t.hints.slice(0, P.hint).map((x, i) => '<div class="hint"><b>Подсказка ' + (i + 1) + '.</b> ' + rt(x) + '</div>').join('') + '</div>';
  if (P.sol) h += '<div class="solbox"><h3>Решение</h3>' + solSteps(it, P.step) + '</div>';
  if (P.done || P.tries) h += '<button type="button" class="linkbtn" id="bReport">Нашёл ошибку в задании? Сообщить</button>';
  h += '</section>' + nextBox(t);
  const dock = '<div id="fb">' + fbHtml() + '</div>' + dockHtml(t, inDock && !P.done ? field(fs[0], 0) : '');
  if (fresh) shell('<div id="tmain">' + h + '</div><aside class="tside">' + draftHtml() + '<div class="dock" id="dock">' + dock + '</div></aside>', 'tscreen');
  else { const y = window.scrollY; $('#tmain').innerHTML = h; $('#dock').innerHTML = dock; window.scrollTo(0, y); }
  if (fresh) { draftMount($('#draft')); dockWatch(); }
  if (!$('#app .bi')) $('#tTr').hidden = true;            /* nothing to translate on this screen */
  ON_INPUT = () => { if (P.fb && !P.done) { P.fb = null; $('#fb').innerHTML = ''; } };
  ON_ENTER = () => { if (!P.done) checkPractice(); else if (solLeft()) stepSolution(); else newQuestion(); };
  window.KB_GO = null;                                    /* «Проверить» is in the dock: the keypad does without its own */
  wireFields($('#app'), P.vals, P.done);
  if (P.sol) { figStick(); marksMount(it, P.step, $('#tmain .solbox'), $('#tmain .stmt svg.fig')); }
  if (P.done) hideKb(); else if (inDock) openField($('#f0'), fresh); else if (fresh) focusFirst();
  const on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  on('bCheck', checkPractice);
  on('bHint', () => { P.hint++; renderPractice(); toView($$('#tmain .hint').pop()); });
  on('bSol', showSolution); on('bStep', stepSolution);
  on('bAll', () => { P.step = solN(it); renderPractice(); });
  on('bNext', () => newQuestion());
  on('bTip', () => { P.tipAll = true; renderPractice(); });
  on('bKb', () => { if ($('#kb').hidden) openField($('#f0'), true, true); else { KB_OFF = true; hideKb(); } });
  wireExtra($('#qcard'), it, P, 'p', () => renderPractice());
  on('bReport', () => reportIssue('Тема ' + t.id + ' («' + t.ru + '»), тип ' + P.vi + ', номер ' + P.seed, it, Object.keys(P.vals).sort().map(k => P.vals[k])));
  P.switched = null;
}
/* the bottom panel. Before the answer: hints and the solution, the field, «Проверить»; after it: «Дальше»; in a solution: «Следующий шаг» */
function dockHtml(t, field) {
  if (P.done) {
    if (solLeft()) return '<div class="dockr"><button class="btn" id="bAll">Всё сразу</button><button class="btn primary big" id="bStep">Следующий шаг · ' + (P.step + 1) + ' из ' + solN(P.it) + '</button></div>';
    const nx = P.ev === 'new' && P.mode === t.id ? nextTopic(t.id) : null;
    return '<div class="dockr' + (nx ? ' nxt' : '') + '">' + (P.sol ? '' : '<button class="btn" id="bSol">' + ico('eye') + 'Решение</button>') +
      (nx ? '<button class="btn" id="bNext">Ещё задание</button><a class="btn primary big" href="#/t/' + nx.id + '">' + ico('play') + 'Следующая тема</a>' : '<button class="btn primary big" id="bNext">' + ico('play') + 'Дальше</button>') + '</div>';
  }
  const go = '<button class="btn primary big" id="bCheck">Проверить</button>';
  return '<div class="dockt">' + (P.hint < t.hints.length ? '<button class="tl" id="bHint">' + ico('bulb') + 'Подсказка ' + (P.hint + 1) + '/' + t.hints.length + '</button>' : '') +
    '<button class="tl" id="bSol">' + ico('eye') + 'Решение</button>' + (field && ownKb() ? '<button class="tl kbt" id="bKb" aria-label="Клавиатура: показать или скрыть">' + ico('kb') + '</button>' : '') + '</div>' +
    '<div class="dockr' + (field ? ' fld' : '') + '">' + field + go + '</div>';
}
/* the page leaves room for the dock: --dock-h follows its height */
let DOCKO = null;
function dockWatch() {
  const d = $('#dock'); if (DOCKO) { DOCKO.disconnect(); DOCKO = null; }
  const put = () => document.documentElement.style.setProperty('--dock-h', (d.isConnected ? d.offsetHeight : 0) + 'px');
  put(); if (window.ResizeObserver) { DOCKO = new ResizeObserver(put); DOCKO.observe(d); }
}
/* scroll so that the element is seen whole: above the dock and the keypad, under the bar and the figure that stays in place */
function toView(el, top) {
  if (!el) return;
  const css = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0;
  const lo = $('#appbar').offsetHeight + 10 + (($('#tmain .stick') || {}).offsetHeight || 0), hi = innerHeight - 12 - (twoCols() ? 0 : css('--dock-h') + css('--kb-h'));
  const r = el.getBoundingClientRect(); let by = 0;
  if (top || r.height > hi - lo) by = r.top - lo; else if (r.bottom > hi) by = r.bottom - hi; else if (r.top < lo) by = r.top - lo;
  if (Math.abs(by) > 2) window.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
/* progress towards mastery: MASTER_N dots, one per right answer in a row; a red first dot — the last answer was wrong */
function dotsHtml(s) {
  const n = MASTER_N, k = s.m ? n : Math.min(n, s.s || 0), miss = !s.m && /0$/.test(s.r || '');
  let h = ''; for (let i = 0; i < n; i++) h += '<i class="' + (i < k ? 'on' : i === 0 && miss ? 'x' : '') + '"></i>';
  return '<div class="dots" title="' + n + ' верных подряд — тема освоена' + (s.m ? '' : '; сейчас подряд: ' + k) + '">' + h + (s.m ? '<b>' + ico('check') + '</b>' : '') + '</div>';
}
const partCls = i => P.marks && P.marks[i] ? ' ' + P.marks[i] : '';
const fieldState = i => ({ mark: P.marks && P.marks[i], reveal: P.done && P.ok === false, lock: P.done });
function fbHtml() {
  if (!P.fb) return '';
  const f = P.fb; return '<div class="fb pop ' + f.cls + '" role="status"><b class="t">' + f.t + timeHtml() + '</b>' + (f.m ? '<span>' + f.m + '</span>' : '') + '</div>';
}
/* the first answer to a task is the one that counts: for the topic and for the day */
function recordFirst(ok) {
  if (P.rec) return; P.rec = true; P.n++; P.sec = swSec();
  const answered = ok != null;                       /* null — the solution was opened without an answer: no time is kept */
  P.timed = answered;
  P.ev = record(P.id, !!ok, answered ? { sec: P.sec } : null);
}
const revText = id => { const s = skOf(id); return s.due ? 'следующее — через ' + dn(Math.max(1, Math.round((s.due - today0().getTime()) / 864e5))) : ''; };
function checkPractice() {
  if (!P || P.done) return;
  const fs = fieldsOf(P.it.ans); let allOk = true, empty = false, msg = null, near = false, syntax = false;
  P.marks = [];
  fs.forEach((f, i) => {
    const g = gradeField(f.spec, P.vals['f' + i]);
    if (g.empty) { empty = g.msg && g.msg.ru && f.spec.k === 'order' ? g.msg.ru : empty || true; return; }
    if (g.syntax) syntax = true;
    if (!g.ok) { allOk = false; if (g.near) near = true; if (!msg && g.msg) msg = g.msg.ru; }
    P.marks[i] = g.ok ? 'ok' : 'bad';
  });
  if (empty) { P.fb = { cls: 'info', t: typeof empty === 'string' ? empty : fs.length > 1 ? 'Заполни все поля' : 'Сначала ответь', m: '' }; P.marks = []; renderPractice(); return; }
  if (syntax && !allOk) { P.fb = { cls: 'near', t: 'Не получается прочитать ответ', m: msg || '' }; renderPractice(); return; }   /* a typo is not an attempt */
  P.tries++;
  const first = P.tries === 1;
  if (first) recordFirst(allOk);
  if (allOk) {
    P.done = true; P.ok = true; vib(25);
    P.fb = { cls: 'ok', t: first ? 'Верно!' : 'Теперь верно', m: first ? (P.ev === 'kept' ? 'Повторение пройдено: ' + revText(P.id) + '.' : '') : 'Засчитывается как ошибка с первой попытки — но разобраться важнее.' };
  } else {
    vib([40, 60, 40]);
    P.fb = { cls: near ? 'near' : 'bad', t: near ? 'Почти' : 'Пока неверно', m: (msg || '') + (P.tries >= 2 ? ' Посмотри подсказку или решение — и попробуй следующее задание.' : ' Исправь ответ и проверь ещё раз.') + (first && P.ev === 'lost' ? ' Тема возвращается в работу: снова нужны ' + MASTER_N + ' верных ответов подряд.' : '') };
  }
  renderPractice();
  if (!allOk) { const c = $('#qcard'); if (c) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); } }
}
/* the solution opens one step at a time; the answer comes after the last step, the figure of the task stays in sight */
function showSolution() {
  if (!P.done) recordFirst(null);
  P.sol = true; P.step = 1; P.fb = null;
  if (!P.done) { P.done = true; P.ok = false; }
  renderPractice(); toView($('.solbox'), true);
}
function stepSolution() {
  P.step++; renderPractice();
  toView(solLeft() ? $$('.solbox .stp').pop() : $('.solbox .ansline'));
}
/* a drawing of a moderate height stays under the bar while the steps are read; a table or a script does not (it would hide them) */
function figStick() {
  const f = $('#tmain .stmt>.figw'); if (!f || !f.querySelector('svg.fig')) return;
  f.classList.add('stick'); if (f.offsetHeight > innerHeight * .42) f.classList.remove('stick');
}
/* the topic is mastered: the next topic of the chapter, or back to the list of chapters when nothing is left after it */
function nextBox(t) {
  const s = skOf(t.id);
  if (!P.done || !s.m || P.mode !== t.id) return '';
  const nx = nextTopic(t.id), all = chTopics(t.ch).every(x => isM(x.id));
  /* a review passed: the panel has just said so and when the next one is — here only the way on */
  const told = P.ev === 'kept' && P.ok;
  return '<section class="nextbox' + (told ? '' : ' hot') + '">' + (told ? '' : '<b class="t">' + ico('check') + ' Тема освоена</b><span class="muted">' + (P.ev === 'new' ? MASTER_N + ' верных ответов подряд. ' : '') + (s.due ? 'Повторение: ' + revText(t.id) + '.' : '') + '</span>') + '<div class="row">' +
    (nx ? '<a class="btn small" href="#/t/' + nx.id + '">Следующая тема: ' + esc(nx.ru) + '</a>'
      : '<a class="btn small" href="#/prog">' + (all ? 'Глава освоена — к списку глав' : 'К списку глав') + '</a>') + '</div></section>';
}
/* one-time hints: shown until the student has used the thing they describe (or has seen the hint on five tasks).
   On the task where it appeared a hint stays to the end, so nothing jumps when the student presses «Перевод» or «Проверить».
   Whole — only the first time; on the next tasks it is one line of the same text, a tap opens it (P.tipAll). */
function tipHtml(k, text) {
  if (DB.tips[k] && !(P && P.tip === k)) return '';
  if (P && P.tip !== k) { P.tip = k; P.tipAll = !DB.tips[k + 'N']; DB.tips[k + 'N'] = (DB.tips[k + 'N'] || 0) + 1; saveSoon(); if (DB.tips[k + 'N'] >= 5) DB.tips[k] = 1; }
  return P && !P.tipAll ? '<button type="button" class="newtip one" id="bTip" aria-expanded="false" data-tip="' + k + '">' + ico('bulb') + '<span>' + text + '</span></button>'
    : '<div class="newtip" data-tip="' + k + '">' + ico('bulb') + '<span>' + text + '</span></div>';
}
function tipOff(k) { if (!DB || DB.tips[k]) return; DB.tips[k] = 1; saveSoon(); }
/* on a computer the cursor goes straight into the answer field */
function focusFirst() { if (window.matchMedia && matchMedia('(pointer: coarse)').matches) return; const i = $('#app input.inp:not([readonly])'); if (i) i.focus({ preventScroll: true }); }

/* ===================== PROBLEM (Partie 2): a context and several questions ===================== */
let Q2 = null;               /* { id, seed, p, tr, st: [{ vals, tries, done, ok, fb, sol, rec }] } */
function viewProblem(id, seed) {
  const pb = PB(id); if (!pb) return go('#/prog');
  seed = seed || Math.floor(Math.random() * 1e9);
  let p; try { p = pb.gen(mkRng(seed)); } catch (e) { console.error(id, e); return shell('<section class="card"><p>Не получилось составить задачу.</p></section>'); }
  P = null;
  Q2 = { id, seed, p, tr: false, trc: false, st: p.qs.map(() => ({ vals: {}, tries: 0, done: false, ok: null, fb: null, sol: false, rec: false })) };
  renderProblem(true);
}
function renderProblem(fresh) {
  const pb = PB(Q2.id), p = Q2.p;
  chrome({ title: pb.ru, back: '#/ch/' + pb.ch, tr: true, trOn: Q2.tr, words: true, kb: true, task: true, draft: true, onTr: on => { Q2.tr = on; if (on && !Q2.trc) { Q2.trc = true; dayLog().tr++; tipOff('tr'); saveSoon(); } } });
  let h = '<section class="card pbhead"><div class="qname"><span class="frn" lang="fr">' + esc(pb.fr) + '</span></div><div class="chips"><span class="chip">' + ico('calc') + 'с калькулятором</span><span class="chip">' + pb.pts + ' ' + plural(pb.pts, 'балл', 'балла', 'баллов') + '</span><span class="chip src">по мотивам: ' + esc(pb.src) + '</span></div>';
  if (p.ctx) h += '<div class="pctx instr">' + bt(p.ctx) + '</div>';
  if (p.fig) h += '<div class="figw">' + p.fig + '</div>';
  h += '</section>';
  p.qs.forEach((q, qi) => {
    const S = Q2.st[qi]; const fs = fieldsOf(q.ans);
    fs.forEach((f, i) => { FIELD_VARS['q' + qi + 'f' + i] = varsFor(q); });
    h += '<section class="card q pq" id="pq' + qi + '">' + (q.red ? '<div class="chips"><span class="chip red">' + ico('pen') + 'рассуждение</span></div>' : '') + qHtml(q, qi + 1);
    h += '<div class="ansbox' + (fs.length > 1 ? ' multi' : '') + '">' + fs.map((f, i) => '<div class="part' + (S.marks && S.marks[i] ? ' ' + S.marks[i] : '') + '">' + fieldHtml(f, 'q' + qi + 'f' + i, S.vals['q' + qi + 'f' + i], { mark: S.marks && S.marks[i], reveal: S.done && S.ok === false, lock: S.done }) + '</div>').join('') + '</div>';
    if (S.fb) h += '<div class="fb pop ' + S.fb.cls + '"><b class="t">' + S.fb.t + '</b>' + (S.fb.m ? '<span>' + S.fb.m + '</span>' : '') + '</div>';
    h += '<div class="row">' + (S.done ? '' : '<button class="btn primary" data-chk="' + qi + '">' + ico('check') + 'Проверить</button>') + (S.sol ? '' : '<button class="btn ghost" data-sol="' + qi + '">Решение</button>') + '</div>';
    h += extraHtml(q, S, 'q' + qi);
    if (S.sol) h += '<div class="solbox">' + solSteps(q, S.step, qi) + '</div>';
    if (S.done || S.tries) h += '<button type="button" class="linkbtn" data-rep="' + qi + '">Нашёл ошибку в задании? Сообщить</button>';
    h += '</section>';
  });
  const done = Q2.st.filter(s => s.done).length;
  if (done === p.qs.length) {
    const ok = Q2.st.filter(s => s.first).length;
    h += '<section class="nextbox hot"><b class="t">Задача решена: ' + ok + ' из ' + p.qs.length + ' с первой попытки</b><div class="row"><button class="btn primary" id="bAgain">' + ico('redo') + 'Тот же сюжет, другие числа</button><a class="btn" href="#/ch/' + pb.ch + '">К главе</a></div></section>';
  }
  if (fresh) { shell('<div id="tmain">' + h + '</div><aside class="tside">' + draftHtml() + '</aside>', 'pscreen'); draftMount($('#draft')); } else { const y = window.scrollY; $('#tmain').innerHTML = h; window.scrollTo(0, y); }
  Q2.st.forEach((S, qi) => { if (S.sol) marksMount(p.qs[qi], S.step, $('#pq' + qi + ' .solbox'), $('#pq' + qi + ' svg.fig') || $('#tmain .stmt svg.fig')); });
  if (fresh) focusFirst();
  const all = {}; Q2.st.forEach(S => Object.assign(all, S.vals));
  ON_INPUT = id => { const qi = +/^q(\d+)/.exec(id)[1]; const S = Q2.st[qi]; S.vals[id] = all[id]; if (S.fb && !S.done) { S.fb = null; const c = $('#pq' + qi + ' .fb'); if (c) c.remove(); } };
  ON_ENTER = () => { const qi = ACTIVE ? +/^q(\d+)/.exec(ACTIVE.dataset.field)[1] : -1; if (qi >= 0) checkProblemQ(qi); };
  window.KB_GO = 'Проверить';
  wireFields($('#app'), all, false);
  $$('[data-chk]').forEach(b => b.onclick = () => checkProblemQ(+b.dataset.chk));
  $$('[data-sol]').forEach(b => b.onclick = () => { const S = Q2.st[+b.dataset.sol]; S.sol = true; S.step = 1; if (!S.done) { S.done = true; S.ok = false; S.first = false; } finishProblemIfDone(); renderProblem(); });
  $$('[data-stepq]').forEach(b => b.onclick = () => { const qi = +b.dataset.stepq, S = Q2.st[qi]; S.step = b.dataset.all ? 99 : S.step + 1; renderProblem(); if (!b.dataset.all) toView($$('#pq' + qi + ' .stp').pop()); });
  p.qs.forEach((q, qi) => wireExtra($('#pq' + qi), q, Q2.st[qi], 'q' + qi, () => renderProblem()));
  if ($('#bAgain')) $('#bAgain').onclick = () => viewProblem(Q2.id);
  $$('[data-rep]').forEach(b => b.onclick = () => { const qi = +b.dataset.rep, S = Q2.st[qi]; reportIssue('Задача ' + Q2.id + ' («' + pb.ru + '»), номер ' + Q2.seed + ', вопрос ' + (qi + 1), p.qs[qi], Object.keys(S.vals).sort().map(k => S.vals[k])); });
}
/* «Нашёл ошибку в задании?» — everything needed to find exactly this question again (topic, type, number) */
function reportIssue(where, it, vals) {
  const plain = x => String(x == null ? '' : x).replace(/\$\$?([^$]*)\$\$?/g, '$1');
  const key = fieldsOf(it.ans).map(f => f.spec.k === 'mcq' ? plain(f.spec.opts[f.spec.c].fr) : f.spec.k === 'order' ? 'порядок шагов' : keyInput(f.spec)).join(' | ');
  const text = 'Brevet · ошибка в задании\n' + where + '\nУсловие: ' + plain(it.q.fr) + (it.m ? ' ' + it.m : '') + '\nОтвет ученика: ' + (vals.filter(v => v !== '' && v != null).join(' | ') || '—') + '\nОтвет приложения: ' + key + '\nВерсия ' + VERSION;
  const sh = openSheet('<h3>Сообщить об ошибке</h3><p class="muted">Отправь это ' + esc(APP.tutorTo) + ' и коротко напиши, что не так. По номеру задание найдётся и исправится.</p><textarea class="inp plain code" rows="5" readonly aria-label="описание задания">' + esc(text) + '</textarea><div class="row">' + (navigator.share ? '<button class="btn primary" id="rpShare">' + ico('share') + 'Отправить</button>' : '') + '<button class="btn' + (navigator.share ? '' : ' primary') + '" id="rpCopy">Скопировать</button></div>');
  $('#rpCopy', sh).onclick = () => { copyText(text); closeSheet(); };
  if ($('#rpShare', sh)) $('#rpShare', sh).onclick = () => shareIt({ text }).then(closeSheet).catch(() => { /* closed */ });
}
function checkProblemQ(qi) {
  const S = Q2.st[qi], q = Q2.p.qs[qi]; if (S.done) return;
  const fs = fieldsOf(q.ans); let allOk = true, empty = false, msg = null, near = false, syntax = false; S.marks = [];
  fs.forEach((f, i) => { const g = gradeField(f.spec, S.vals['q' + qi + 'f' + i]); if (g.empty) { empty = f.spec.k === 'order' && g.msg ? g.msg.ru : empty || true; return; } if (g.syntax) syntax = true; if (!g.ok) { allOk = false; if (g.near) near = true; if (!msg && g.msg) msg = g.msg.ru; } S.marks[i] = g.ok ? 'ok' : 'bad'; });
  if (empty) { S.fb = { cls: 'info', t: typeof empty === 'string' ? empty : 'Сначала ответь', m: '' }; S.marks = []; return renderProblem(); }
  if (syntax && !allOk) { S.fb = { cls: 'near', t: 'Не получается прочитать ответ', m: msg || '' }; return renderProblem(); }
  S.tries++;
  if (allOk) { S.done = true; S.ok = true; S.first = S.tries === 1; S.fb = { cls: 'ok', t: S.tries === 1 ? 'Верно!' : 'Теперь верно', m: '' }; vib(25); }
  else { vib([40, 60, 40]); S.fb = { cls: near ? 'near' : 'bad', t: near ? 'Почти' : 'Пока неверно', m: (msg || '') + (S.tries >= 2 ? ' Открой решение этого вопроса.' : ' Исправь и проверь ещё раз.') }; }
  if (S.tries === 1 && !S.rec) { S.rec = true; const x = today().pb[Q2.id] = today().pb[Q2.id] || { n: 0, ok: 0, f: null }; x.n++; if (allOk) x.ok++; dayNote(allOk); }
  finishProblemIfDone();
  renderProblem();
}
function finishProblemIfDone() {
  if (!Q2.st.every(s => s.done) || Q2.saved) return;
  Q2.saved = true; const f = Q2.st.filter(s => s.first).length / Q2.st.length;
  const x = DB.pb[Q2.id] = Object.assign({ n: 0, best: 0, last: 0, t: 0 }, DB.pb[Q2.id]); x.n++; x.best = Math.max(x.best, f); x.last = f; x.t = Date.now();
  const td = today().pb[Q2.id] = today().pb[Q2.id] || { n: 0, ok: 0, f: null }; td.f = f;
  DB.rd[todayKey()] = ready().p; save();
}
