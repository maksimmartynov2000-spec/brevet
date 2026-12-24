// Checks every topic, problem, fiche and dictionary entry of the content.
// node tests/content.js                 — all content files
// node tests/content.js geo stats       — only files whose name contains one of the words
// node tests/content.js --seeds=200     — more random numbers per question type (default 40)
// node tests/content.js --show=nc.frac  — print a few generated questions of one topic or problem (for reading them)
// node tests/content.js --lex           — also: every French word of every statement has an entry in the lexicon (src/content/lex.js)
const load = require('./load');
const { frTexts, frTextsProblem } = require('./frtexts');

const args = process.argv.slice(2);
const SEEDS = +((args.find((a) => a.startsWith('--seeds=')) || '').split('=')[1] || 40);
const SHOW = (args.find((a) => a.startsWith('--show=')) || '').split('=')[1];
const LEX = args.includes('--lex');
const only = args.filter((a) => !a.startsWith('--'));
const A = load(only);
const noLex = new Map();
const lexOk = (where, texts) => { if (!LEX) return; texts.forEach((t) => A.lexUnknown(t).forEach((w) => { const k = w.toLowerCase(); if (!noLex.has(k)) noLex.set(k, where); })); };

const errs = [];
const err = (where, msg) => { errs.push(where + ': ' + msg); };
/* collège по-русски — «коллеж» */
{ const fs = require('fs'), dir = require('path').join(__dirname, '..', 'src', 'content');
  for (const f of fs.readdirSync(dir)) if (/колледж/i.test(fs.readFileSync(dir + '/' + f, 'utf8'))) err(f, '«колледж» вместо «коллеж»'); }
const BAD = /\b(undefined|NaN|Infinity)\b|\[object |\bnull\b/;
const CYR = /[А-Яа-яЁё]/;
const KINDS = new Set(['num', 'expr', 'sol', 'mcq', 'multi', 'list', 'ratio', 'dur', 'time', 'order', 'subj', 'formula', 'sheet', 'scratch']);

function katexOk(where, t) {
  try { A.katex.renderToString(t, { throwOnError: true, strict: false }); } catch (e) { err(where, 'KaTeX: ' + e.message.slice(0, 140) + ' in «' + t.slice(0, 80) + '»'); }
}
function textOk(where, s, lang) {
  if (typeof s !== 'string' || !s.trim()) { err(where, 'empty text'); return; }
  if (BAD.test(s.replace(/<svg[\s\S]*?<\/svg>/g, ''))) err(where, 'bad word in «' + s.slice(0, 90) + '»');
  if ((s.split('$').length - 1) % 2) err(where, 'odd number of $ in «' + s.slice(0, 90) + '»');
  let tx = [];
  try { tx = A.texOfText(s); } catch (e) { err(where, e.message); }
  tx.forEach((t) => katexOk(where, t));
  if (lang === 'fr' && CYR.test(s.replace(/\$[^$]*\$/g, ''))) err(where, 'Cyrillic letters in the French text «' + s.slice(0, 90) + '»');
  if (lang === 'ru' && !CYR.test(s) && /[a-zA-Z]{4,}/.test(s.replace(/\$[^$]*\$/g, '').replace(/«[^»]*»/g, ''))) err(where, 'the Russian text looks untranslated «' + s.slice(0, 90) + '»');
}
function biOk(where, o, needRu) {
  if (!o || typeof o !== 'object') { err(where, 'not a text object'); return; }
  textOk(where + '.fr', o.fr, needRu ? 'fr' : null);
  textOk(where + '.ru', o.ru, needRu ? 'ru' : null);
}
function formulaOk(where, m) {
  try { katexOk(where, A.mi(m, true)); } catch (e) { err(where, e.message); }
}
function figOk(where, f) {
  if (typeof f !== 'string' || f[0] !== '<') { err(where, 'figure must be an html/svg string'); return; }
  if (/<script|on\w+=/i.test(f)) err(where, 'no scripts or handlers in figures');
  const o = (f.match(/<svg\b/g) || []).length, c = (f.match(/<\/svg>/g) || []).length;
  if (o !== c) err(where, 'unbalanced <svg>');
  if (BAD.test(f.replace(/<[^>]+>/g, ' '))) err(where, 'bad word in the figure');
  if (/<svg\b/.test(f) && !/viewBox=/.test(f)) err(where, 'svg without viewBox');
}
function specOk(where, sp) {
  if (!sp || !KINDS.has(sp.k)) { err(where, 'unknown answer kind ' + (sp && sp.k)); return; }
  if (sp.k === 'multi') { sp.parts.forEach((p, i) => { if (p.lab) biOk(where + '.lab' + i, p.lab, false); specOk(where + '.part' + i, p.spec); }); return; }
  if (sp.k === 'mcq') {
    if (!Array.isArray(sp.opts) || sp.opts.length < 2) err(where, 'mcq needs ≥ 2 options');
    if (!(sp.c >= 0 && sp.c < sp.opts.length)) err(where, 'mcq: bad index of the right option');
    const seen = new Set(); sp.opts.forEach((o, i) => { biOk(where + '.opt' + i, o, false); const k = o.fr.replace(/\s+/g, ''); if (seen.has(k)) err(where, 'two equal options «' + o.fr + '»'); seen.add(k); });
  }
  if (sp.k === 'order') { if (!Array.isArray(sp.items) || sp.items.length < 3) err(where, 'order needs ≥ 3 steps'); sp.items.forEach((o, i) => biOk(where + '.step' + i, o, true)); }
  if (sp.k === 'formula') { if (!sp.sh || !sp.at || typeof sp.key !== 'string' || sp.key[0] !== '=') err(where, 'formula: needs sh, at and a key that starts with «=»'); else { try { A.tabParse(A.tabNorm(sp.key)); } catch (e) { err(where, 'formula: the key does not parse: ' + sp.key); } } }
  else if (sp.k === 'sheet') { if (!sp.sh || !sp.key || !Array.isArray(sp.tg)) err(where, 'sheet: needs sh, key and tg'); else [].concat(...sp.tg.map(A.tabCells)).forEach((a) => { if (sp.key[a] == null) err(where, 'sheet: no key for ' + a); }); }
  else if (sp.k === 'scratch') {
    if (!sp.ref || !Array.isArray(sp.ref.s)) err(where, 'scratch: needs ref (the right program)');
    else { const S = A.scrRunAll(sp.ref, Object.assign({}, sp.start || {}, (sp.tests || [{}])[0])); if (S.err) err(where, 'scratch: the right program does not end: ' + S.err); }
    if (sp.mode === 'fill' && (!sp.key || A.scrBlanks(sp.prog).some((b) => sp.key[b.q] == null))) err(where, 'scratch fill: a key for every blank');
    if (sp.mode !== 'fill' && !(sp.prog && Array.isArray(sp.prog.s))) err(where, 'scratch: needs prog (what the editor starts with)');
  }
  else if (sp.k !== 'mcq' && sp.k !== 'order') {
    if (sp.key == null || BAD.test(String(sp.key))) err(where, 'bad key ' + sp.key);
  }
  let g;
  try { g = A.grade(sp, A.keyInput(sp)); } catch (e) { err(where, 'checker crashed on the key: ' + e.message); return; }
  if (!g.ok) err(where, 'the key is not accepted: ' + A.keyInput(sp) + ' → ' + JSON.stringify(g.msg));
  if (sp.help && !sp.help.ru) err(where, 'help must be GM(\'\', \'…\') or {ru}');
  if (sp.unit && typeof sp.unit !== 'string') err(where, 'unit must be a string');
}
const TAB_TRAP = /(?:=|\()\s*-\s*\$?[A-Z]{1,2}\$?\d+\s*\^/;
function itemOk(where, it, needSol = true, lang = false) {
  /* the spreadsheet trap «=-B1^2»: a real spreadsheet computes (−B1)², not −B1² — in a key, a sheet or a picture it is a mistake
     (only a wrong option of a choice may show it) */
  if (TAB_TRAP.test(JSON.stringify(it || {}, (k, v) => (k === 'opts' ? undefined : v)))) err(where, '«=-B1^2» in a spreadsheet is (−B1)², not −B1²: write =3-B1^2 or =-(B1^2)');
  /* in «Язык бревета» the question is about French itself: it may be written in Russian with French words inside */
  if (lang) { textOk(where + '.q', it.q.fr, null); if (it.q.ru !== it.q.fr) textOk(where + '.q.ru', it.q.ru, null); } else biOk(where + '.q', it.q, true);
  if (it.m != null) formulaOk(where + '.m', it.m);
  if (it.tex != null) katexOk(where + '.tex', it.tex);
  if (it.fig != null) figOk(where + '.fig', it.fig);
  specOk(where + '.ans', it.ans);
  if (needSol && (!Array.isArray(it.sol) || !it.sol.length)) err(where, 'no solution steps');
  /* marks of the solution on screen: the figure has the points they name, the arrows' formulas are right */
  const pn = new Set(((/data-pn="([^"]*)"/.exec(it.fig || '') || [])[1] || '').split(' ').map((x) => x[0]));
  [it.hl].concat((it.sol || []).map((s) => s.hl)).forEach((h) => { if (!h) return; try { A.hlParse(h).forEach((p) => [...p.n].forEach((c) => { if (!pn.has(c)) err(where, 'hl «' + h + '»: no point ' + c + ' in the figure'); })); } catch (e) { err(where, e.message); } });
  (it.sol || []).forEach((s, i) => { const d = s.dd || {}; [].concat((s.bal || []).slice(0, 2), s.fork || [], (s.same || []).slice(0, 4), d.pre || [], d.a || [], d.b || [], d.out || [], d.end || [], (s.row || []).map((x) => (Array.isArray(x) ? x[0] : x))).forEach((x) => formulaOk(where + '.sol' + i + ' marks', String(x).replace(/^\+/, ''))); });
  (it.sol || []).forEach((s, i) => { try { const h = A.stepRich(s, A.hlNames(it)); if (/katex-error|undefined|NaN/.test(h)) err(where + '.sol' + i, 'marks: ' + h.replace(/<[^>]*>/g, ' ').slice(0, 160)); } catch (e) { err(where + '.sol' + i, 'marks: ' + e.message); } });
  (it.sol || []).forEach((s, i) => {
    if (s.ru != null && s.ru !== '') textOk(where + '.sol' + i, s.ru, null); else if (!s.m && !s.tex && !s.svg) err(where + '.sol' + i, 'empty step');
    if (s.ru && /[a-zA-Z]{5,}/.test(s.ru.replace(/\$[^$]*\$/g, '').replace(/«[^»]*»/g, '')) && !CYR.test(s.ru)) err(where + '.sol' + i, 'steps are written in Russian');
    if (s.m) formulaOk(where + '.sol' + i + '.m', s.m);
    if (s.tex) katexOk(where + '.sol' + i + '.tex', s.tex);
    if (s.svg) figOk(where + '.sol' + i + '.svg', s.svg);
  });
}
const sig = (it) => JSON.stringify([it.q && it.q.fr, it.m, it.tex, it.ans && (it.ans.key || it.ans.opts && it.ans.opts.map((o) => o.fr))]);

global.__scrText = (p) => A.scrFig(p);
const ids = new Set();
const t0 = Date.now();
let nItems = 0;
A.CHAPTERS.forEach((c, i) => { if (!c.id || !c.ru || !c.fr) err('chapter ' + c.id, 'needs id, ru, fr'); if (A.CHAPTERS.findIndex((x) => x.id === c.id) !== i) err('chapter ' + c.id, 'declared twice (chapters live in 00-base.js only)'); });
const chIds = new Set(A.CHAPTERS.map((c) => c.id));
/* answers solved in the live sheet or the Scratch editor: never in mocks, the start test or print */
const interKind = (sp) => !!sp && (sp.k === 'multi' ? sp.parts.some((p) => interKind(p.spec)) : sp.k === 'sheet' || (sp.k === 'scratch' && sp.mode !== 'fill'));
/* pp.tableau: в русской проверке граммы — «г», а не «g» */
{ const tp = A.TOPICS.find((t) => t.id === 'pp.tableau');
  if (tp) for (let vi = 0; vi < tp.variants; vi++) for (let s = 1; s <= 200; s++) if (/ g на единицу/.test(JSON.stringify(tp.gen(A.mkRng(s), vi)))) { err('pp.tableau v' + vi + ' seed ' + s, 'латинская «g» в русском тексте'); break; } }
for (const tp of A.TOPICS) {
  const W = 'topic ' + tp.id;
  if (tp.inter.some((v) => !(v >= 0 && v < tp.variants))) err(W, 'inter lists a type that does not exist: ' + tp.inter.join(','));
  if (!tp.paper.length) err(W, 'every type is in inter: a topic needs at least one type «as on the exam» (mocks, print)');
  if (ids.has(tp.id)) err(W, 'duplicate id'); ids.add(tp.id);
  if (!chIds.has(tp.ch)) err(W, 'unknown chapter ' + tp.ch);
  if (!tp.ru || !tp.fr) err(W, 'needs ru and fr names');
  if (![1, 2].includes(tp.lvl)) err(W, 'lvl must be 1 (база) or 2 (бревет): nothing harder than the exam is in the app');
  if (!(tp.variants >= 1)) err(W, 'variants ≥ 1');
  if (!tp.hints.length || tp.hints.length > 3) err(W, '1–3 hints');
  tp.hints.forEach((h, i) => textOk(W + '.hint' + i, h, 'ru'));
  for (let vi = 0; vi < tp.variants; vi++) {
    const seen = new Set(); let slow = 0;
    for (let s = 1; s <= SEEDS; s++) {
      let it; const tt = Date.now();
      try { it = tp.gen(A.mkRng(s * 7919 + vi), vi); } catch (e) { err(W + ' v' + vi + ' seed ' + s, 'generator crashed: ' + e.message); break; }
      slow = Math.max(slow, Date.now() - tt);
      itemOk(W + ' v' + vi + ' s' + s, it, true, tp.ch === 'lg'); seen.add(sig(it)); nItems++;
      if (interKind(it.ans) !== tp.inter.includes(vi)) { err(W + ' v' + vi, interKind(it.ans) ? 'SHEET / SCRB / SCRX answers must be listed in inter' : 'inter lists a type with an answer «as on the exam» (inter is only for SHEET / SCRB / SCRX)'); break; }
      if (s <= 12) lexOk(tp.id, frTexts(it));
    }
    if (SEEDS >= 20 && seen.size < Math.min(6, SEEDS / 4)) err(W + ' v' + vi, 'too few different questions: ' + seen.size);
    if (slow > 50) err(W + ' v' + vi, 'generator is slow: ' + slow + ' ms');
  }
}
for (const pb of A.PROBLEMS) {
  const W = 'probleme ' + pb.id;
  if (ids.has(pb.id)) err(W, 'duplicate id'); ids.add(pb.id);
  if (!chIds.has(pb.ch)) err(W, 'unknown chapter ' + pb.ch);
  if (!pb.ru || !pb.fr || !pb.src) err(W, 'needs ru, fr and src');
  const seen = new Set();
  for (let s = 1; s <= Math.max(10, SEEDS / 2); s++) {
    let p;
    try { p = pb.gen(A.mkRng(s * 104729)); } catch (e) { err(W + ' seed ' + s, 'generator crashed: ' + e.message); break; }
    if (p.ctx) biOk(W + '.ctx', p.ctx, true);
    if (p.fig != null) figOk(W + '.fig', p.fig);
    if (!Array.isArray(p.qs) || p.qs.length < 2) err(W, 'a problem needs ≥ 2 questions');
    p.qs.forEach((q, i) => {
      const Wq = W + ' s' + s + ' q' + (i + 1);
      itemOk(Wq, q); nItems++;
      if (interKind(q.ans)) err(Wq, 'problems go to mocks and print: no SHEET / SCRB / SCRX (use FX, SCRF, MQF…)');
      /* how to write it on the exam, in French */
      if (!Array.isArray(q.redac) || !q.redac.length) err(W + ' q' + (i + 1), 'no redac (the model write-up in French)');
      else q.redac.forEach((l, j) => { textOk(Wq + '.redac' + j, l, 'fr'); if (typeof l === 'string' && l.length > 400) err(Wq + '.redac' + j, 'one line of the write-up is too long: split it'); });
    });
    lexOk(pb.id, frTextsProblem(p));
    seen.add(JSON.stringify(p.qs.map(sig)));
  }
  if (seen.size < 3) err(W, 'numbers do not change between variants');
}
/* lessons «с нуля»: steps in order, easy tasks with solutions */
for (const lc of A.LECONS) {
  const W = 'lecon ' + lc.id;
  if (ids.has(lc.id)) err(W, 'duplicate id'); ids.add(lc.id);
  if (!/^lc\./.test(lc.id)) err(W, 'a lesson id starts with «lc.»');
  if (!chIds.has(lc.ch)) err(W, 'unknown chapter ' + lc.ch);
  if (!lc.ru || !lc.fr) err(W, 'needs ru and fr names');
  if (!Array.isArray(lc.steps) || lc.steps.length < 3) err(W, 'a lesson needs ≥ 3 steps');
  let tasks = 0;
  (lc.steps || []).forEach((st, i) => {
    const Ws = W + ' step' + (i + 1);
    if (st.t != null) [].concat(st.t).forEach((p, k) => textOk(Ws + '.t' + (Array.isArray(st.t) ? k : ''), p, 'ru'));   /* one paragraph or several */
    if (st.fig != null) figOk(Ws + '.fig', st.fig);
    if (st.sheet) { if (!st.sheet.sh && !st.sheet.free) err(Ws, 'sheet: needs sh or free'); else lexOk(lc.id, Object.values(st.sheet.sh || {}).filter((v) => typeof v === 'string' && v.trim()[0] !== '=')); }
    if (st.scr) { const S = A.scrRunAll(st.scr, st.start || {}); if (S.err) err(Ws, 'the script does not end: ' + S.err); lexOk(lc.id, [A.scrFig(st.scr)]); }
    if (st.ed && !(st.ed.prog && Array.isArray(st.ed.prog.s))) err(Ws, 'ed: needs prog');
    if (st.task) {
      tasks++;
      for (let s = 1; s <= 8; s++) { let it; try { it = st.task(A.mkRng(s * 31 + i)); } catch (e) { err(Ws, 'task crashed: ' + e.message); break; } itemOk(Ws + ' s' + s, A.ctx.fixQ ? A.ctx.fixQ(it) : it); lexOk(lc.id, frTexts(it)); }
    }
    if (st.t == null && !st.task) err(Ws, 'a step needs a text t (or is a task)');
  });
  if (tasks < 2 || tasks > 4) err(W, '2–4 easy tasks in a lesson (now ' + tasks + ')');
}
A.FICHES.forEach((f, i) => {
  const W = 'fiche ' + (f.id || i);
  if (!chIds.has(f.ch)) err(W, 'unknown chapter ' + f.ch);
  if (!f.ru || !f.fr) err(W, 'needs ru and fr titles');
  (f.body || []).forEach((b, j) => textOk(W + '.body' + j, b, null));
  (f.ex || []).forEach((e, j) => { textOk(W + '.ex' + j, e[0], null); if (e[1]) formulaOk(W + '.ex' + j + '.m', e[1]); });
  (f.frs || []).forEach((t, j) => textOk(W + '.frs' + j, t, 'fr'));
  lexOk(W, f.frs || []);
});
/* the lexicon: every form belongs to one entry; translations are Russian and short */
const lexForms = new Map();
A.LEXI.forEach((e, i) => {
  const forms = String(e.f || '').split('|').map((x) => x.trim()).filter(Boolean);
  const W = 'lex «' + (forms[0] || '?') + '»';
  if (!forms.length) err('lex #' + i, 'no forms');
  if (CYR.test(e.f)) err(W, 'Cyrillic letters among the French forms');
  if (e.k !== 2) { if (!e.ru || !CYR.test(e.ru)) err(W, 'needs a Russian translation'); else if (e.ru.length > 90) err(W, 'translation too long (' + e.ru.length + '): keep it under 90 characters'); }
  forms.forEach((f) => {
    const key = A.lexTokens(f).map((t) => t.w).join(' ');
    const k2 = key.includes(' ') ? key.toLowerCase() : key;
    if (!key) { err(W, 'empty form'); return; }
    if (lexForms.has(k2) && lexForms.get(k2) !== i) err(W, 'the form «' + f + '» is already in the entry «' + String(A.LEXI[lexForms.get(k2)].f).split('|')[0] + '»');
    lexForms.set(k2, i);
  });
});
/* French texts outside the tasks that can be tapped too: names, the French lines of the fiches, the official list */
A.TOPICS.forEach((t) => lexOk(t.id + ' (название)', [t.fr]));
A.PROBLEMS.forEach((p) => lexOk(p.id + ' (название)', [p.fr]));
A.FICHES.forEach((f) => lexOk('fiche ' + (f.id || f.ch), f.frs || []));
A.CHAPTERS.forEach((c) => lexOk('chapter ' + c.id, [c.fr]));
A.AUTOS.forEach((a) => lexOk('automatisme ' + a.n, [a.fr]));
/* the ministry's list of automatismes: every item is linked to topics that exist */
const autoN = new Set();
A.AUTOS.forEach((a) => {
  const W = 'automatisme ' + a.n;
  if (autoN.has(a.n)) err(W, 'duplicate number'); autoN.add(a.n);
  if (!a.fr || !a.ru || !chIds.has(a.dom)) err(W, 'needs fr, ru and a chapter in dom');
  if (CYR.test(a.fr || '')) err(W, 'fr has Cyrillic');
  if (!Array.isArray(a.topics) || !a.topics.length) err(W, 'no topics: every item of the list must be trained by a topic');
  (a.topics || []).forEach((id) => { if (!A.TOPICS.some((t) => t.id === id)) err(W, 'unknown topic ' + id); });
});

if (SHOW) {
  const tp = A.TOPICS.find((t) => t.id === SHOW), pb = A.PROBLEMS.find((t) => t.id === SHOW);
  const strip = (o) => JSON.stringify(o, (k, v) => (typeof v === 'string' && v.startsWith('<svg') ? '<svg…>' : v), 1);
  if (tp) for (let vi = 0; vi < tp.variants; vi++) console.log('--- v' + vi + '\n' + strip(tp.gen(A.mkRng(vi + 3), vi)));
  if (pb) console.log(strip(pb.gen(A.mkRng(5))));
}

const byCh = {};
A.TOPICS.forEach((t) => { byCh[t.ch] = byCh[t.ch] || [0, 0]; byCh[t.ch][0]++; });
A.PROBLEMS.forEach((t) => { byCh[t.ch] = byCh[t.ch] || [0, 0]; byCh[t.ch][1]++; });
console.log('Файлы: ' + A.files.join(', '));
console.log('Тем: ' + A.TOPICS.length + ', типов заданий: ' + A.TOPICS.reduce((s, t) => s + t.variants, 0) + ', задач Partie 2: ' + A.PROBLEMS.length + ', шпаргалок: ' + A.FICHES.length + ', уроков: ' + A.LECONS.length);
console.log('По главам (темы/задачи): ' + Object.entries(byCh).map(([k, v]) => k + ' ' + v[0] + '/' + v[1]).join(' · '));
console.log('Проверено вопросов: ' + nItems + ' за ' + ((Date.now() - t0) / 1000).toFixed(1) + ' с');
console.log('Словарь: ' + A.LEXI.length + ' статей' + (LEX ? ', слов без перевода: ' + noLex.size : ' (покрытие не проверялось: --lex)') + ' · пунктов официального списка: ' + A.AUTOS.length);
if (LEX && noLex.size) { err('lexicon', noLex.size + ' French words have no entry, e.g. ' + [...noLex.entries()].slice(0, 12).map(([w, where]) => w + ' (' + where + ')').join(', ') + ' — run node tests/words.js'); }
if (errs.length) {
  const uniq = [...new Set(errs)];
  console.log('\nОШИБКИ (' + uniq.length + '):'); uniq.slice(0, 60).forEach((e) => console.log('  ✗ ' + e));
  if (uniq.length > 60) console.log('  … и ещё ' + (uniq.length - 60));
  process.exit(1);
}
console.log('Ошибок нет ✓');
