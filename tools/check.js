// Проверка перед коммитом: вид на всех устройствах, все задания на экране, обучение, обмен кодом, домашнее задание,
// экраны репетитора, печать, обновление в фоне, облако и работа без интернета.
// Запуск: node tools/check.js            (нужен Playwright; скриншоты — в .work/check/)
//         node tools/check.js quick      — без прогона всех тем и задач на экране
//         node tools/check.js --html=.work/prev/x.html   — проверить другую сборку (см. tools/build.py --out=)
//         node tools/check.js --only=tb,view            — только эти части: view all narrow login learn sol draft code tb old desktop splash upd offline files saves screens from5 from18 cloud stage
//  Без --only части идут параллельно, по числу ядер (каждая — своим процессом), итог общий.
//
//  1. Вид: телефон 360×640, iPhone 15 (393×852), iPad mini (744×1133), iPad Pro 11 (834×1194 и 1194×834), компьютер (1440×900);
//     светлая и тёмная тема: нет прокрутки вбок, нет ошибок JS, текст заданий не мельче 15 px, остальной — не мельче 12 px.
//  2. Каждая тема и каждая задача Partie 2 на iPhone 15 и на маленьком телефоне: страница не шире экрана, «Перевод» ничего не
//     сдвигает, «Проверить» всегда на экране (и с открытой клавиатурой), решение открывается по шагам, стрелки и подсветка — на месте.
//  3. Вход, PIN, ответ с клавиатуры, «Перевод» на одно задание, пробник с таймером и без перевода, разбор.
//  4. Обучение: тема освоена после 7 верных подряд, повторение через 3 и 10 дней, ошибка возвращает тему в работу,
//     после освоения — «Следующая тема», «Сегодня» показывает, что сделано за день, перевод слова, «Мои слова».
//  5. Код прогресса: ученик → репетитор → ученик. «Я»: две кнопки кода, ничего лишнего.
//  6. Печать: все виды листов, задания без русского текста.
//  7. Таблицы и Scratch: главы с уроками и песочницами, каждый урок до конца (задания уроков не засчитываются в темы, уроки едут
//     в коде прогресса), живой лист на iPhone (клавиатура формул, «Recopier»), SUM → SOMME, «Открыть в таблице» и «Посмотреть,
//     как выполняется» после ответа, сборка скрипта касаниями и мышью, пробники и печать — только задания «как на экзамене».
//  8. Черновик на планшете и компьютере: пишется пальцем и мышью, «Отменить», «Стереть», новое задание — чистый лист.
//  9. Заставка: 6 секунд, только при первом запуске за день, касание пропускает её сразу.
// 10. Прогресс прежних версий (tools/saves.json) открывается целиком, прежний сохраняется копией. Работа без интернета.
// 11. Обновление в фоне: ничего не показывает и не перезагружает под руками, возвращает тот же экран, ждёт занятого ученика;
//     переход с версии 5; номер версии и список файлов sw.js (tools/check-update.js).
// 12. Облако: вход именем и кодом, «Я», что изменится, ошибки, без связи, отключение (сервер — tests/fake-sync.js).
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, '.work', 'check');
fs.mkdirSync(WORK, { recursive: true });
const QUICK = process.argv.includes('quick');
const HTML = (process.argv.find((a) => a.startsWith('--html=')) || '').slice(7);
/* --only=view,tb — only these parts */
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const want = (k) => !ONLY || ONLY.split(',').includes(k);
/* --dev=0,1 — for the parts «view», «sol» and «splash»: only these sizes of the screen (by number) */
const DEVN = (process.argv.find((a) => a.startsWith('--dev=')) || '').slice(6);
const wantDev = (i) => !DEVN || DEVN.split(',').includes(String(i));

/* the whole check: the parts run side by side, each in its own process with its own copy of the site */
if (!ONLY) {
  const { spawn } = require('child_process');
  const jobs = [['all'], ['narrow'], ['tb'], ['code'], ['view', '0,1'], ['view', '2,3'], ['view', '4,5'], ['splash', '0,1,2'], ['splash', '3,4,5,6'], ['splash', 'steps'], ['splash', 'time'], ['learn,login'], ['sol', '0,1,2'], ['sol', '3,4,5'], ['draft,old,desktop'], ['upd,offline'], ['files,saves,from5'], ['from18'], ['screens'], ['cloud'], ['stage'], ['polish'], ['lines', '0'], ['lines', '1'], ['lines', '2']]
    .filter((j) => !QUICK || !['all', 'narrow', 'lines'].includes(j[0]));
  const t0 = Date.now(), bad = []; let k = 0;
  const next = () => new Promise((res) => {
    const j = jobs[k++]; if (!j) return res();
    const args = process.argv.slice(2).concat('--only=' + j[0], j[1] ? '--dev=' + j[1] : []); let out = '';
    const p = spawn(process.execPath, [__filename, ...args]); p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => { console.log('— ' + j.join(' ') + '\n' + out.replace(/^Содержимое:.*\n|^\nВсё прошло.*\n?/gm, '').trimEnd()); if (code) bad.push(j.join(' ')); res(next()); });
  });
  Promise.all(Array.from({ length: Math.max(2, Math.min(4, require('os').cpus().length)) }, next)).then(() => {
    console.log((bad.length ? '\nНе прошло: ' + bad.join('; ') : '\nВсё прошло. Скриншоты — в .work/check/') + ' (' + Math.round((Date.now() - t0) / 1000) + ' с)');
    process.exit(bad.length ? 1 : 0);
  });
  return;
}

const SITE = path.join(ROOT, '.work', 'site-' + process.pid);
process.on('exit', () => fs.rmSync(SITE, { recursive: true, force: true }));
fs.mkdirSync(SITE, { recursive: true });
const SRC = fs.readFileSync(HTML ? path.resolve(HTML) : path.join(ROOT, 'index.html'), 'utf8');
for (const f of ['sw.js', 'manifest.webmanifest', 'icon-192-v2.png', 'icon-512-v2.png', 'icon-maskable-512-v2.png', 'apple-touch-icon-v2.png', 'html2canvas.js']) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
/* the mark of the build is one and the same in both files, as after tools/stamp.py */
const put = (build) => { fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build)); fs.writeFileSync(path.join(SITE, 'sw.js'), fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').replace(/^(const BUILD = ')[^']*/m, '$1' + build)); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(p));
});

let fails = 0;
const ok = (cond, what) => { console.log((cond ? '  ✓ ' : '  ✗ ') + what); if (!cond) fails++; };
/* name, width, height, touch screen */
const DEV = [['phone360', 360, 640, true], ['iphone15', 393, 852, true], ['ipadmini', 744, 1133, true], ['ipadpro11', 834, 1194, true], ['ipadpro11-land', 1194, 834, true], ['desktop', 1440, 900, false]];
const PHONE = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' };

async function signIn(page, name, pin) {
  await page.evaluate(async ([n, p]) => { await createProfile(n, p); document.documentElement.classList.remove('nologin'); window.__brevet.quiet(); }, [name, pin || null]);
}
/* the right answer to the practice task on screen, typed into the state and checked */
const answerRight = (page) => page.evaluate(() => {
  fieldsOf(P.it.ans).forEach((f, i) => { const sp = f.spec; P.vals['f' + i] = sp.k === 'mcq' ? String(sp.c) : sp.k === 'order' ? sp.items.map((_, k) => k).join(',') : window.__brevet.keyInput(sp); });
  checkPractice(); return { ok: P.ok, ev: P.ev, fb: P.fb ? P.fb.t + ' ' + P.fb.m : '' };
});
const answerWrong = (page) => page.evaluate(() => {
  fieldsOf(P.it.ans).forEach((f, i) => { const sp = f.spec; P.vals['f' + i] = sp.k === 'mcq' ? String((sp.c + 1) % sp.opts.length) : sp.k === 'order' ? sp.items.map((_, k) => k).reverse().join(',') : '987654'; });
  checkPractice(); return { ok: P.ok, ev: P.ev, fb: P.fb ? P.fb.t + ' ' + P.fb.m : '' };
});
/* a student who has worked for a while: mastered topics, reviews due, mistakes, words, a homework, a mock exam */
const seed = (page) => page.evaluate(() => {
  const now = Date.now(), ts = TOPICS.filter((t) => !t.calc && t.ch !== 'lg');
  ts.slice(0, 6).forEach((t, i) => { DB.sk[t.id] = { a: 5, c: 4, s: 3, m: 1, t: now - (6 + i) * 864e5, d: 0, r: '01111', md: now - (6 + i) * 864e5, rv: i % 2, due: now - (i + 1) * 3600e3, tm: 35 + 40 * i }; });
  ts.slice(6, 9).forEach((t) => { DB.sk[t.id] = { a: 7, c: 3, s: 0, m: 0, t: now - 864e5, d: 0, r: '0110100', md: 0, rv: 0, due: 0, tm: 150 }; });
  for (let i = 1; i < 9; i++) { const k = addDaysKey(todayKey(), -i); DB.days[k] = 12 + i; DB.log[k] = { n: 12 + i, ok: 9 + i, tr: 3, w: 4 }; DB.rd[k] = 20 - i; }
  LEXI.filter((e) => e.k === 0).slice(0, 6).forEach((e, i) => { DB.vc[lexLemma(e)] = { n: 1 + i, t: now - i * 864e5, s: i % 4, due: i % 4 === 3 ? 0 : now - 1000 }; });
  DB.exams.push({ mode: 'p1', t0: now - 3 * 864e5, t1: now - 3 * 864e5 + 12e5, p1: 4, p2: 0, note: 4, max: 6, n: 9, ok: 6, weak: ts.slice(6, 8).map((t) => t.id) });
  const td = today(); td.tp[ts[0].id] = { n: 3, ok: 3, ev: 'kept' }; td.tp[ts[6].id] = { n: 4, ok: 2, ev: null }; dayLog().sec = 900;
  save();
});
/* sizes of visible text; task text must be ≥ 15 px, the rest ≥ 12 px */
const textSizes = (page) => page.evaluate(() => {
  const bad = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    if (el.closest('.katex, svg, #splash, .k, [hidden], .exnum, .opt .l, .ordit .l')) return;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(el).fontSize); const task = !!el.closest('.instr, .opt, .sol, .hint, .fb, .pctx, .ordit, .prtx, .propt');
    if (fs < (task ? 15 : 12)) bad.push((task ? 'задание ' : '') + el.tagName.toLowerCase() + '.' + el.className + ' ' + fs + 'px «' + el.textContent.trim().slice(0, 20) + '»');
  });
  return bad.slice(0, 5);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  /* the splash (src/js/93-splash.js) is skipped in the checks; the «splash» section opens it on purpose ({ splash: true }) */
  const newCtx = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const { splash, ...rest } = o || {}; const c = await newCtx(rest); if (!splash) await c.addInitScript(() => { window.__noSplash = true; }); return c; };
  put('2026-01-01·aaaaaaaa');
  const open = async (opts) => { const c = await browser.newContext(opts || PHONE); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); await p.goto(url); await p.waitForTimeout(300); return [c, p, errs]; };
  const nav = async (page, hash, ms) => { await page.goto(url + hash); await page.waitForTimeout(ms || 220); };

  const info = await (async () => {
    const [c, p] = await open();
    const r = await p.evaluate(() => {
      /* a question of a given kind: [topic, type, seed] (the live sheet; a script to build or to fix) */
      const find = (test) => { for (const t of TOPICS) for (const vi of t.inter) for (let s = 1; s < 30; s++) { let it; try { it = t.gen(mkRng(s), vi); } catch (e) { continue; } if (test(fieldsOf(it.ans), it)) return [t.id, vi, s]; } return null; };
      return { t: TOPICS.map((t) => [t.id, t.ch]), p: PROBLEMS.map((x) => x.id), ch: CHAPTERS.map((c) => c.id), autos: AUTOS.length, lvl3: TOPICS.filter((t) => t.lvl !== 1 && t.lvl !== 2).length,
        idx: TOPICS.map((t) => t.id).concat(PROBLEMS.map((x) => x.id), LECONS.map((l) => l.id)).filter((id) => !IDX.includes(id)), lc: LECONS.map((l) => [l.id, l.ch]),
        sheetQ: find((fs) => fs.length === 1 && fs[0].spec.k === 'sheet'), scrQ: find((fs) => fs.length === 1 && fs[0].spec.k === 'scratch' && fs[0].spec.mode !== 'fill') };
    });
    await c.close(); return r;
  })();
  const firstT = info.t[0] && info.t[0][0], firstP = info.p[0], firstLc = info.lc[0] && info.lc[0][0];
  console.log('Содержимое: ' + info.t.length + ' тем, ' + info.p.length + ' задач Partie 2, ' + info.lc.length + ' уроков');
  ok(!info.lvl3, 'у всех тем уровень «база» или «бревет»');
  ok(!info.idx.length, 'у каждой темы, задачи и урока есть постоянный номер для кода прогресса ' + info.idx.slice(0, 5).join(', '));
  /* the lesson on the screen with every step open: tasks answered, solutions shown */
  const lcAll = (page) => page.evaluate(() => {
    for (let g = 0; g < 40 && LC; g++) {
      const i = LC.k - 1, T = LC.st[i];
      if (T && !T.done) { T.done = true; T.ok = true; T.sol = true; lcTaskRender(i); lcNavRender(); }
      const b = $('#lcNext'); if (!b) break; b.click();
    }
  });
  /* a question shown in the practice screen: [topic, type, seed] */
  const showQ = async (page, q) => { await nav(page, '#/t/' + q[0], 150); await page.evaluate((a) => window.__brevet.show(a[0], a[1], a[2]), q); await page.waitForTimeout(150); };

  /* «Проверить» is on the screen, whole, also with the keypad open; the field too; the tab bar does not cover them */
  const dockBad = (page) => page.evaluate(() => {
    const out = [], H = window.visualViewport ? visualViewport.height : innerHeight;
    const see = (el) => { const r = el.getBoundingClientRect(); if (r.height < 40 || r.top < 0 || r.bottom > H + 1 || r.left < 0 || r.right > innerWidth + 1) return false; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === el || el.contains(e) || e.contains(el)); };
    const chk = (w) => { const b = $('#bCheck'); if (!b || !see(b)) out.push('«Проверить» ' + w); const f = $('#dock #f0'); if (f && !see(f)) out.push('поле ' + w); };
    const f = $('#dock #f0');
    if (f && !$('#kb').hidden) { chk('под клавиатурой'); hideKb(); }
    chk('вне экрана');
    if (f) { openField(f, true, true); chk('под клавиатурой'); hideKb(); }
    return out;
  });
  /* the solution step by step to the end: one step at a time, nothing wider than the screen, every arrow inside its box, every coloured part of the figure drawn */
  const solBad = (page, w) => page.evaluate(async (w) => {
    const out = [], n = Math.max(1, (P.it.sol || []).length);
    showSolution();
    for (let k = 1; k <= n; k++) {
      if (k > 1) stepSolution();
      const got = document.querySelectorAll('.solbox .stp').length; if ((P.it.sol || []).length && got !== k) out.push('шаг ' + k + ': на экране ' + got);
      if (document.documentElement.scrollWidth > w) out.push('шаг ' + k + ': шире экрана ' + document.documentElement.scrollWidth);
      if (document.querySelector('.solbox .katex-error')) out.push('шаг ' + k + ': ошибка формулы');
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.querySelectorAll('.solbox .arb').forEach((b) => {
      const R = b.getBoundingClientRect(), ps = [...b.querySelectorAll('svg.arrows path')]; if (!ps.length) return out.push('нет стрелок: ' + b.className);
      ps.concat([...b.querySelectorAll('svg.arrows text')]).forEach((p) => { const r = p.getBoundingClientRect(); if (r.left < R.left - 3 || r.right > R.right + 3 || r.top < R.top - 3 || r.bottom > R.bottom + 3) out.push('стрелка вышла за рамку: ' + b.className + ' ' + Math.round(R.left - r.left) + ' ' + Math.round(r.right - R.right) + ' ' + Math.round(R.top - r.top) + ' ' + Math.round(r.bottom - R.bottom)); });
      if (b.scrollWidth > b.clientWidth + 2) out.push('формула со стрелками не помещается: ' + b.className);
    });
    if (hlAt(P.it, n) && !document.querySelector('.stmt svg.fig .fhs, .stmt svg.fig .fha')) out.push('нет подсветки на рисунке');
    if (!document.querySelector('#bNext')) out.push('после последнего шага нет «Дальше»');
    return { out: [...new Set(out)], marks: document.querySelectorAll('.solbox .arb').length + (hlAt(P.it, n) ? 1 : 0) };
  }, w);

  if (want('view')) console.log('Вид:');
  if (want('view')) for (const [name, w, h, touch] of DEV.filter((_, i) => wantDev(i))) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: touch, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url); await page.waitForTimeout(400);
      const screens = [['login', null], ['today', '#/'], ['prog', '#/prog'], ['chapter', '#/ch/' + info.ch[0]], ['practice', '#/t/' + firstT], ['problem', '#/pb/' + firstP], ['fiche', '#/fiche/' + info.ch[0]], ['exams', '#/exam'],
        ['me', '#/me'], ['mots', '#/mots'], ['motsrev', '#/mots/rev'], ['print', '#/pr'], ['sheet', '#/pr/f:' + firstT + ',0,1;' + firstT + ',1,2' + (firstP ? ';' + firstP + ',3' : '')],
        ['settings', '#/settings'], ['copies', '#/settings/copies'], ['move', '#/settings/move']].concat(info.autos ? [['officiel', '#/officiel']] : [],
        [['chaptb', '#/ch/tb'], ['chapal', '#/ch/al'], ['labtb', '#/lab/tb'], ['labal', '#/lab/al']], firstLc ? [['lesson', '#/lc/' + firstLc]] : [],
        info.sheetQ ? [['sheetq', null]] : [], info.scrQ ? [['scrq', null]] : []);
      let badW = [], small = [];
      for (const [nm, hash] of screens) {
        if (nm === 'today') { await signIn(page, 'Тест'); await seed(page); }
        if (hash) await nav(page, hash);
        if (nm === 'practice') { const wd = await page.$('.instr .w'); if (wd) { await wd.click(); await page.waitForTimeout(80); } }
        if (nm === 'lesson') { await lcAll(page); await page.waitForTimeout(150); }
        if (nm === 'sheetq') await showQ(page, info.sheetQ);
        if (nm === 'scrq') await showQ(page, info.scrQ);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        if (sw > w) badW.push(nm + ' ' + sw);
        small = small.concat((await textSizes(page)).map((x) => nm + ': ' + x));
        if (name === 'iphone15' || name === 'desktop' || ['today', 'practice', 'problem', 'sheet', 'lesson', 'labtb', 'labal', 'sheetq', 'scrq'].includes(nm)) await page.screenshot({ path: path.join(WORK, `${name}-${scheme}-${nm}.png`), fullPage: !['practice', 'sheetq', 'scrq'].includes(nm) });
      }
      ok(!badW.length, `${name} ${scheme}: нет прокрутки вбок (${screens.length} экранов) ${badW.join(', ')}`);
      ok(!small.length, `${name} ${scheme}: текст не мелкий ${small.slice(0, 3).join('; ')}`);
      ok(errs.length === 0, `${name} ${scheme}: без ошибок JS ${errs.slice(0, 3).join('; ')}`);
      await ctx.close();
    }
  }

  if (!QUICK && want('all')) {
    console.log('Все темы и задачи на iPhone 15:');
    const [ctx, page, errs] = await open(); await signIn(page, 'Тест');
    const wide = [], jumps = [], small = [], dock = [], sol = [], marked = new Set();
    const sig = () => page.evaluate(() => [...document.querySelectorAll('#app *')].slice(0, 400).map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top) + ':' + Math.round(r.height); }).join(','));
    await page.evaluate(() => document.fonts.ready);
    for (const [id] of info.t) {
      for (let k = 0; k < 3; k++) {
        if (k === 0) await nav(page, '#/t/' + id, 80); else { await page.evaluate(() => newQuestion(true)); await page.waitForTimeout(30); }
        const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 393) wide.push(id + ' ' + sw);
        if (k === 0) { const a = await sig(); await page.evaluate(() => setTr(true)); const b = await sig(); await page.evaluate(() => setTr(false)); if (a !== b) jumps.push(id); small.push(...(await textSizes(page)).map((x) => id + ': ' + x)); }
        dock.push(...(await dockBad(page)).map((x) => id + ' ' + x));
        const r = await solBad(page, 393); sol.push(...r.out.map((x) => id + ': ' + x)); if (r.marks) marked.add(id);
      }
    }
    for (const id of info.p) {
      await nav(page, '#/pb/' + id, 120);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 393) wide.push(id + ' ' + sw);
      const a = await sig(); await page.evaluate(() => setTr(true)); const b = await sig(); await page.evaluate(() => setTr(false)); if (a !== b) jumps.push(id);
    }
    ok(!wide.length, `темы и задачи не шире экрана (${info.t.length} тем × 3, ${info.p.length} задач) ${wide.slice(0, 6).join('; ')}`);
    ok(!jumps.length, `«Перевод» ничего не сдвигает ${jumps.slice(0, 6).join(', ')}`);
    ok(!small.length, `текст заданий не мельче 15 px ${small.slice(0, 3).join('; ')}`);
    ok(!dock.length, `«Проверить» и поле ответа всегда на экране, и с клавиатурой ${[...new Set(dock)].slice(0, 6).join('; ')}`);
    ok(!sol.length, `решение по шагам: один шаг за раз, стрелки в рамке, подсветка на рисунке, в конце «Дальше» ${[...new Set(sol)].slice(0, 6).join('; ')}`);
    ok(marked.size >= 15, `подсветка и стрелки — в ${marked.size} темах`);
    ok(!errs.length, `без ошибок JS ${errs.slice(0, 3).join('; ')}`);
    await ctx.close();
  }

  /* a small phone (360 px): no question is wider than the screen; a table that does not fit whole scrolls inside its frame
     and has the hint under it (a cut exactly at a column border looks complete) */
  if (!QUICK && want('narrow')) {
    console.log('Все темы на маленьком телефоне (360 px):');
    const [ctx, page, errs] = await open(Object.assign({}, PHONE, { viewport: { width: 360, height: 640 } })); await signIn(page, 'Тест');
    const wide = [], noHint = [], dock = [], sol = []; let cut = 0;
    for (const [id] of info.t) {
      for (let k = 0; k < 6; k++) {
        if (k === 0) await nav(page, '#/t/' + id, 80); else { await page.evaluate(() => newQuestion(true)); await page.waitForTimeout(40); }
        const r = await page.evaluate(() => { const t = [...document.querySelectorAll('#app .xls, #app .figw table.pblk')], hint = (e) => !!(e.nextElementSibling && e.nextElementSibling.classList.contains('cuth')), c = (e) => e.scrollWidth > e.clientWidth + 1;
          return { sw: document.documentElement.scrollWidth, cut: t.filter(c).length, bad: t.filter((e) => c(e) !== hint(e)).length }; });
        if (r.sw > 360) wide.push(id + ' ' + r.sw); if (r.bad) noHint.push(id); cut += r.cut;
        dock.push(...(await dockBad(page)).map((x) => id + ' ' + x)); if (k < 3) sol.push(...(await solBad(page, 360)).out.map((x) => id + ': ' + x));
      }
    }
    /* the longest formulas found so far, always the same numbers: topic, type, seed (add here whatever turns out to be too wide) */
    const WIDE = [['cl.reduire', 2, 167], ['cl.reduire', 2, 23], ['pp.pourcent-appliquer', 0, 504], ['pp.pourcent-appliquer', 1, 545]], long = [];
    for (const w of [360, 375]) {
      await page.setViewportSize({ width: w, height: 640 });
      for (const [id, vi, seed] of WIDE) {
        await nav(page, '#/t/' + id, 80); await page.evaluate((a) => window.__brevet.show(...a), [id, vi, seed]);
        long.push(...(await solBad(page, w)).out.concat((await textSizes(page)).map((x) => 'мелко: ' + x), await page.evaluate(() => [...document.querySelectorAll('.solbox .jv span')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).map(() => 'мелкая подпись'))).map((x) => [w, id, vi, seed].join(' ') + ': ' + x));
        await page.evaluate(() => document.querySelector('.solbox').scrollIntoView()); await page.screenshot({ path: path.join(WORK, ['wide', w, id, vi, seed].join('-') + '.png') });
      }
    }
    await page.setViewportSize({ width: 360, height: 640 });
    ok(!long.length, `самые длинные формулы (${WIDE.length} заданий с постоянными числами) помещаются на 360 и 375 px ${[...new Set(long)].slice(0, 6).join('; ')}`);
    for (const id of info.p) { await nav(page, '#/pb/' + id, 120); const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 360) wide.push(id + ' ' + sw); }
    ok(!wide.length, `темы и задачи не шире экрана (${info.t.length} тем × 6, ${info.p.length} задач) ${wide.slice(0, 6).join('; ')}`);
    ok(!noHint.length, `таблица не помещается целиком — под ней подсказка «сдвиньте влево» (таких было ${cut}) ${[...new Set(noHint)].slice(0, 6).join(', ')}`);
    ok(!dock.length, `«Проверить» и поле ответа всегда на экране, и с клавиатурой ${[...new Set(dock)].slice(0, 6).join('; ')}`);
    ok(!sol.length, `решение по шагам помещается, стрелки в рамке ${[...new Set(sol)].slice(0, 6).join('; ')}`);
    ok(!errs.length, `без ошибок JS ${errs.slice(0, 3).join('; ')}`);
    await ctx.close();
  }

  if (want('login')) {
    console.log('Вход, ответы, пробник:');
    const [ctx, page, errs] = await open();
    await page.click('#enNo'); await page.fill('#inName', 'Лея'); await page.click('#enStart'); await page.waitForTimeout(300);
    await page.evaluate(() => window.__brevet.quiet());
    ok(await page.isVisible('.hello'), 'новый ученик без кода — открылся экран «Сегодня»');
    await nav(page, '#/t/' + firstT);
    const key = await page.evaluate(() => { const it = P.it; return it.ans.k === 'multi' || it.ans.k === 'mcq' || it.ans.k === 'order' ? null : window.__brevet.keyInput(it.ans); });
    if (key != null) {
      await page.click('#f0'); await page.waitForTimeout(100);
      ok(await page.isVisible('#kb'), 'математическая клавиатура открылась');
      await page.fill('#f0', key.replace(/\./g, ',')); await page.dispatchEvent('#f0', 'input');
      ok(!(await page.$('#kb [data-k="ENTER"]')), 'на клавиатуре ответа нет второй кнопки «Проверить»: она в нижней панели');
      await page.click('#bCheck'); await page.waitForTimeout(200);
      ok(/Верно/.test(await page.textContent('#fb')), 'верный ответ (с десятичной запятой) засчитан: ' + key);
      ok(await page.evaluate(() => Object.values(DB.days)[0] === 1 && DB.rd[todayKey()] != null), 'ответ записан в прогресс, готовность дня тоже');
    }
    await page.evaluate(async () => { await setPin('2468'); sessionStorage.clear(); }); await page.reload(); await page.waitForTimeout(300);
    ok(await page.isVisible('[data-prof]'), 'после перезапуска с PIN — экран входа');
    await page.click('[data-prof]'); await page.waitForTimeout(150);
    for (const d of '1111') await page.click('[data-pk="' + d + '"]');
    await page.waitForTimeout(300); ok(await page.isVisible('#sheet'), 'неверный PIN — не пускает');
    for (const d of '2468') await page.click('[data-pk="' + d + '"]');
    await page.waitForTimeout(300); ok(await page.evaluate((t) => !!DB && location.hash === '#/t/' + t && !!$('#app .q'), firstT), 'верный PIN — вход, открывается то, что было открыто');
    await page.evaluate(() => window.__brevet.quiet());
    /* «Перевод» lives for one task */
    await nav(page, '#/t/' + firstT); await page.click('#tTr'); await page.waitForTimeout(80);
    const trOn = await page.evaluate(() => document.documentElement.classList.contains('tr') && dayLog().tr === 1);
    await page.evaluate(() => showSolution()); await page.waitForTimeout(80);
    const trKept = await page.evaluate(() => document.documentElement.classList.contains('tr'));
    await page.evaluate(() => newQuestion()); await page.waitForTimeout(120);
    ok(trOn && trKept && await page.evaluate(() => !document.documentElement.classList.contains('tr') && $('#tTr').getAttribute('aria-pressed') === 'false'), '«Перевод» действует на одно задание (и считается), следующее снова по-французски');
    await page.evaluate(() => { window.__brevet.newExam('blanc'); window.__brevet.go('#/exam/run'); }); await page.waitForTimeout(300);
    ok(/^(19|20):\d\d$/.test(await page.textContent('#tmr')), 'brevet blanc: таймер 20 минут на Partie 1');
    ok(await page.evaluate(() => $('#tTr').hidden && !document.documentElement.classList.contains('tr') && !document.documentElement.classList.contains('words') && !document.querySelector('.w')), 'в пробнике нет ни «Перевода», ни перевода слов — только французский');
    await page.evaluate(() => { DB.cur.parts[0].end = Date.now() + 1500; save(); }); await page.waitForTimeout(2600);
    ok(await page.evaluate(() => DB.cur && DB.cur.part === 1), 'время вышло — Partie 1 собрана, началась Partie 2');
    await page.screenshot({ path: path.join(WORK, 'exam-p2.png') });
    await page.click('#bHand'); await page.waitForTimeout(150); await page.click('#shYes'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => location.hash === '#/exam/res' && DB.exams.length === 1 && DB.exams[0].max === 18), 'пробник завершён, есть результат и разбор');
    ok(await page.evaluate(() => !$('#tTr').hidden && !!document.querySelector('.w')), 'в разборе после пробника перевод и слова снова доступны');
    await page.screenshot({ path: path.join(WORK, 'exam-result.png'), fullPage: true });
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }

  if (want('login')) {
    /* the keyboard of the phone itself (the setting «Обычная»): the page only sees that its visible part became smaller */
    const ctx = await browser.newContext(PHONE);
    await ctx.addInitScript(() => { const v = new EventTarget(); Object.assign(v, { width: 393, height: 852, offsetTop: 0, offsetLeft: 0, scale: 1 }); Object.defineProperty(window, 'visualViewport', { value: v }); });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(250); await signIn(page, 'Тест'); await page.evaluate(() => { DB.kbd = true; save(); });
    await showQ(page, ['ge.pythagore', 0, 4]);
    const r = await page.evaluate(async () => {
      const at = () => { const d = $('#dock').getBoundingClientRect(); return Math.round(innerHeight - d.bottom); }, vv = (h, top) => { visualViewport.height = h; visualViewport.offsetTop = top || 0; visualViewport.dispatchEvent(new Event('resize')); };
      const out = [at(), $('#kb').hidden]; $('#f0').focus(); vv(516); out.push(at()); vv(516, 336); out.push(at()); vv(852); out.push(at()); $('#f0').blur(); return out;
    });
    ok(r[1] && r.join() === '0,true,336,0,0' && !errs.length, 'обычная клавиатура телефона: панель с ответом стоит на ней, а не под ней ' + r.join() + errs.slice(0, 2).join('; '));
    await ctx.close();
  }

  if (want('learn')) {
    console.log('Обучение: освоение, повторения, следующая тема, «Сегодня», слова:');
    const [ctx, page, errs] = await open(); await signIn(page, 'Мила');
    const tid = await page.evaluate(() => TOPICS.find((t) => !t.calc && t.ch !== 'lg').id);
    await nav(page, '#/t/' + tid);
    ok(!(await page.$('#swc')) && await page.isVisible('.newtip'), 'в задании нет секундомера, есть подсказка про перевод слова');
    ok(await page.evaluate(() => getComputedStyle($('#tabbar')).display === 'none' && !/база|бревет/i.test($('#app').textContent)), 'во время задания нижнего меню и пометок «база» / «бревет» нет');
    const openTopic = async (id) => { await page.evaluate((x) => viewPractice(x), id); await page.waitForTimeout(120); };
    const N = await page.evaluate(() => MASTER_N);
    let r, mid, tm; for (let i = 0; i < N; i++) { if (i === N - 1) await page.waitForTimeout(1200); r = await answerRight(page); if (!i) tm = await page.isVisible('#swc'); if (i === N - 2) mid = await page.evaluate((id) => DB.sk[id].m, tid); if (i < N - 1) { await page.evaluate(() => newQuestion()); await page.waitForTimeout(60); } }
    const s1 = await page.evaluate((id) => DB.sk[id], tid);
    ok(N === 7 && mid === 0 && r.ev === 'new' && s1.m === 1 && Math.round((s1.due - Date.now()) / 864e5) >= 2 && Math.round((s1.due - Date.now()) / 864e5) <= 3, 'тема освоена только после 7 верных подряд (после 6 — ещё нет), повторение через 3 дня');
    const nb = await page.evaluate((id) => ({ txt: ($('.nextbox') || {}).textContent || '', href: ($('.nextbox a.btn') || {}).getAttribute ? $('.nextbox a.btn').getAttribute('href') : '', next: (nextTopic(id) || {}).id }), tid);
    ok(/Тема освоена/.test(nb.txt) && (nb.next ? nb.href === '#/t/' + nb.next && /Следующая тема/.test(nb.txt) : nb.href === '#/prog'), 'после освоения — «Следующая тема» по порядку главы (в конце главы — к списку глав)');
    await page.screenshot({ path: path.join(WORK, 'mastered.png'), fullPage: true });
    ok(s1.tm > 0 && tm, 'время показано после ответа и запоминается');
    await page.evaluate((id) => { DB.sk[id].due = Date.now() - 1000; save(); }, tid);
    await openTopic(tid); r = await answerRight(page);
    const s2 = await page.evaluate((id) => DB.sk[id], tid);
    ok(r.ev === 'kept' && s2.rv === 1 && Math.round((s2.due - Date.now()) / 864e5) >= 9 && /через 10 дней/.test(r.fb), 'повторение пройдено — следующее через 10 дней');
    await page.evaluate((id) => { DB.sk[id].due = Date.now() - 1000; save(); }, tid);
    await openTopic(tid); r = await answerWrong(page);
    const s3 = await page.evaluate((id) => DB.sk[id], tid);
    ok(r.ev === 'lost' && !s3.m && /возвращается в работу/.test(r.fb), 'ошибка в повторении — тема снова в работе');
    /* a mistake outside a review does not take the mastery away, but marks the topic «повторить» at once */
    const tid2 = await page.evaluate(() => { const t = TOPICS.filter((x) => !x.calc && x.ch !== 'lg')[1]; DB.sk[t.id] = { a: 3, c: 3, s: 3, m: 1, t: Date.now(), r: '111', md: Date.now(), rv: 1, due: plusDays(Date.now(), 10) }; save(); return t.id; });
    await openTopic(tid2); await answerWrong(page);
    ok(await page.evaluate((id) => DB.sk[id].m === 1 && isDue(id), tid2), 'ошибка в освоенной теме вне повторения: освоение остаётся, у темы пометка «повторить»');
    await nav(page, '#/');
    const tday = await page.evaluate(() => ({ txt: $('#app').textContent, n: todayN(), stale: !!document.querySelector('.focus, .count, .exrow, #bGo') }));
    ok(/За сегодня/.test(tday.txt) && tday.txt.includes(String(tday.n)) && /Темы/.test(tday.txt) && /освоена|снова в работе|повторение пройдено/.test(tday.txt) && !tday.stale, '«Сегодня»: только сделанное за день — задания, верные, темы (освоена / снова в работе)');
    await page.screenshot({ path: path.join(WORK, 'today-stats.png'), fullPage: true });
    /* «Продолжить»: the topic worked on last that is not mastered; one tap opens it */
    const go1 = await page.evaluate(() => ({ href: $('#bGoon') && $('#bGoon').getAttribute('href'), want: '#/t/' + Object.keys(DB.sk).filter((id) => !DB.sk[id].m).sort((a, b) => DB.sk[b].t - DB.sk[a].t)[0], txt: $('#bGoon') ? $('#bGoon').textContent : '', dots: document.querySelectorAll('#bGoon .dots i, #bGoon .dots span').length }));
    await page.click('#bGoon'); await page.waitForTimeout(250);
    ok(go1.href === go1.want && /Продолжить/.test(go1.txt) && /подряд/.test(go1.txt) && await page.evaluate((h) => location.hash === h && !!$('#bCheck'), go1.href), '«Сегодня»: «Продолжить» одним касанием открывает последнюю неосвоенную тему');
    /* words */
    await openTopic(tid);
    const w = await page.$('.instr .w');
    if (w) {
      const before = await page.evaluate(() => Object.keys(DB.vc).length);
      await w.tap(); await page.waitForTimeout(120);
      ok(await page.isVisible('#wpop') && await page.evaluate((b) => Object.keys(DB.vc).length >= b && dayLog().w >= 1, before), 'нажатие на слово в условии показывает перевод и считает слово');
      await page.screenshot({ path: path.join(WORK, 'word.png') });
      await page.tap('#abTitle'); await page.waitForTimeout(80);
      ok(!(await page.$('#wpop')), 'нажатие мимо закрывает перевод слова');
    }
    await seed(page);
    await nav(page, '#/mots/rev');
    ok(await page.isVisible('#wShow'), '«Мои слова»: есть что повторить');
    await page.click('#wShow'); await page.waitForTimeout(80); const lemma = await page.textContent('.wbig'); await page.click('#wYes'); await page.waitForTimeout(80);
    ok(await page.evaluate((l) => DB.vc[l].s >= 1 && (DB.vc[l].s >= 3 || DB.vc[l].due > Date.now()), lemma), '«Помню» — слово уходит на следующий срок');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }

  if (want('code')) {
    console.log('Код прогресса: ученик → репетитор → ученик:');
    const errs = [];
    const mk = async () => { const [c, p, e] = await open(); p.on('pageerror', (x) => errs.push(String(x))); return [c, p, e]; };
    const [cs, st] = await mk(); await signIn(st, 'Мила', '1357');
    await st.evaluate(() => { for (let i = 0; i < 12; i++) record(TOPICS[i % 3].id, true); });
    await nav(st, '#/');
    ok(await st.isVisible('#bCode'), 'после 10 заданий на «Сегодня» честное напоминание и кнопка «Отправить код»');
    /* one tap: the share menu of the device with the message ready; closing it without sending does not reset the reminder */
    await st.evaluate(() => { navigator.share = (d) => { window.__sh = d.text; return Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); }; });
    await st.click('#bCode'); await st.waitForTimeout(200);
    ok(await st.evaluate(() => !DB.bk.at && !!$('#bCode') && !$('#sheet')), 'меню «Поделиться» закрыто без отправки — напоминание остаётся');
    await st.evaluate(() => { navigator.share = (d) => { window.__sh = d.text; return Promise.resolve(); }; });
    await st.click('#bCode'); await st.waitForTimeout(300);
    const msg1 = await st.evaluate(() => window.__sh);
    ok(/BRV3\.[A-Za-z0-9_-]+$/.test(msg1) && msg1.length < 4096 && !(await st.$('#sheet')), 'одно касание — меню «Поделиться» с готовым сообщением (' + msg1.length + ' знаков), без лишнего окна');
    ok(await st.evaluate(() => DB.bk.at > 0 && !$('#bCode')), 'после отправки напоминание исчезает');
    /* a device that can neither share nor copy: the code is on the screen */
    await st.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); go('#/settings/move'); }); await st.waitForTimeout(250);
    await st.click('#bCode'); await st.waitForTimeout(150);
    ok(await st.evaluate(() => /BRV3\./.test($('#sheet textarea').value) && !!$('#cCopy')), 'нет ни «Поделиться», ни буфера обмена — код на экране, его можно скопировать');
    await st.evaluate(() => closeSheet());
    const [ct, tu] = await mk(); await signIn(tu, 'Тимур');
    await nav(tu, '#/me');
    const me = await tu.evaluate(() => ({ code: !$('#bCode') && !$('#bPaste') && !!$('#inCloud'), rows: [...document.querySelectorAll('#app .lrow b')].map((b) => b.textContent), how: $('#rdHow').hidden }));
    ok(me.code && !me.rows.some((t) => /План|Значки|Репетитору|Домашн|Данные/.test(t)) && me.rows.includes('Печать и PDF'), '«Я»: поле «Личный код», «Печать и PDF»; кодов прогресса, плана, значков, «Репетитору», домашних заданий и отдельной страницы «Данные» нет');
    await tu.click('#bReady'); ok(me.how && await tu.isVisible('#rdHow'), 'как считается готовность — только по нажатию на число');
    await nav(tu, '#/settings/move'); await tu.click('#bPaste'); await tu.fill('#mvCode', 'Вот мой код:\n' + msg1); await tu.click('#mvGo'); await tu.waitForTimeout(300);
    await tu.click('#shYes'); await tu.waitForTimeout(400);
    ok(await tu.evaluate(() => DB.name === 'Мила' && totalTasks() === 12 && profiles().length === 2), 'у репетитора появилась Мила с её прогрессом, Тимур остался');
    await tu.evaluate(() => { window.__brevet.quiet(); for (let i = 0; i < 5; i++) record(TOPICS[5].id, true); });
    const msg2 = await tu.evaluate(() => codeText());
    /* the message with the code has just been copied: «Вставить код» takes it from the clipboard at once */
    await nav(st, '#/settings/move'); await st.evaluate((m) => { Object.defineProperty(navigator, 'clipboard', { value: { readText: () => Promise.resolve(m) }, configurable: true }); }, msg2);
    await st.click('#bPaste'); await st.waitForTimeout(400);
    ok(await st.isVisible('#rsGo'), 'у ученика код от репетитора узнаётся как его собственный, перед загрузкой — «сейчас / в коде»');
    await st.click('#rsGo'); await st.waitForTimeout(300);
    ok(await st.evaluate(() => totalTasks() === 17 && skOf(TOPICS[5].id).s === 5 && !skOf(TOPICS[5].id).m && profOf(DB.id).pin), 'урок у репетитора добавился (12 + 5; пять верных подряд — ещё не освоено), PIN ученика на месте');
    ok(await st.evaluate(() => snaps(DB.id).length >= 1), 'перед загрузкой сохранилась копия прежнего состояния');
    await nav(st, '#/data'); const cp = await st.evaluate(() => ({ h: $('#abTitle').textContent, b: ['#dList', '#dSave', '#dFile'].every((q) => !!$(q)) }));
    const lst = await st.isVisible('[data-snap]');
    ok(cp.h === 'Вернуть копию' && cp.b && lst, 'копии — «Настройки» → «Вернуть копию»: вернуть, сохранить файлом, загрузить файл; прежний адрес #/data ведёт туда же');
    await st.click('[data-snap]'); await st.click('#shYes'); await st.waitForTimeout(250);
    ok(await st.evaluate(() => totalTasks() === 12 && snaps(DB.id).length >= 2), 'копия возвращается (снова 12 заданий), нынешнее состояние тоже сохранено копией');
    await tu.evaluate(() => { signOut(); go('#/login'); }); await tu.waitForTimeout(250);
    ok(!(await tu.$('a[href="#/eleves"]')), 'на экране входа нет «Ученики: обзор»');
    await tu.evaluate(() => { openProfile(profiles().find((p) => p.name === 'Мила').id); enterApp(); go('#/'); }); await tu.waitForTimeout(250);
    await nav(st, '#/t/' + firstT);
    await st.evaluate(() => showSolution()); await st.waitForTimeout(150);
    ok(await st.isVisible('#bReport'), 'в разборе есть «Нашёл ошибку в задании? Сообщить»');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));

    /* settings travel with the code to a new device, and never change where the student already works */
    {
      const [c1, a1] = await mk(); await signIn(a1, 'Вера', '2468');
      await a1.evaluate(() => { record(TOPICS[0].id, true); go('#/settings'); }); await a1.waitForTimeout(200);
      for (const q of ['kbd:1', 'theme:dark', 'pinAsk:0']) { await a1.click('[data-act="' + q + '"]'); await a1.waitForTimeout(80); }
      const sets = () => [DB.name, totalTasks(), DB.kbd, DB.pinAsk, DB.th, LS.get('theme', null), document.documentElement.dataset.theme || '', !!profOf(DB.id).pin].join('|');
      const codeA = await a1.evaluate(() => codeText());
      const paste = async (p, code) => { await p.fill('#mvCode', code); await p.click('#mvGo'); await p.waitForTimeout(250); };
      const [c2, n1] = await mk(); await n1.click('#enNo'); await n1.click('#enProg'); await n1.waitForTimeout(150); await paste(n1, codeA); await n1.click('#shYes'); await n1.waitForTimeout(400);
      const s2 = await n1.evaluate(sets);
      ok(s2 === 'Вера|1|true|false|dark|dark|dark|false', 'новое устройство: вместе с прогрессом приехали клавиатура, «спрашивать PIN» и тёмная тема; сам PIN — нет' + (s2 ? ' (' + s2 + ')' : ''));
      const [c3, n2] = await mk(); await signIn(n2, 'Вера'); await nav(n2, '#/settings/move'); await n2.click('#bPaste'); await paste(n2, codeA); await n2.click('#rsGo'); await n2.waitForTimeout(300);
      const s3 = await n2.evaluate(sets); ok(s3 === 'Вера|1|true|false|dark|dark|dark|false', 'имя введено заново, а код вставлен потом — настройки тоже приехали (' + s3 + ')');
      const [c4, t1] = await mk(); await signIn(t1, 'Тимур'); await t1.evaluate(() => setTheme('light')); await nav(t1, '#/settings/move'); await t1.click('#bPaste'); await paste(t1, codeA); await t1.click('#shYes'); await t1.waitForTimeout(300);
      const s4 = await t1.evaluate(sets); ok(s4 === 'Вера|1|true|false|dark|light|light|false', 'у репетитора тема его устройства не меняется (' + s4 + ')');
      const codeT = await t1.evaluate(() => { record(TOPICS[1].id, true); return codeText(); });
      await a1.click('[data-act="kbd:0"]'); await a1.click('[data-act="theme:light"]'); await nav(a1, '#/me'); await a1.evaluate(() => pasteSheet()); await paste(a1, codeT); await a1.click('#rsGo'); await a1.waitForTimeout(300);
      const s1 = await a1.evaluate(sets); ok(s1 === 'Вера|2|false|false|light|light|light|true', 'код от репетитора добавил прогресс, а настройки и PIN ученика остались свои (' + s1 + ')');
      ok(!errs.length, 'обмен настройками без ошибок JS ' + errs.slice(0, 3).join('; '));
      for (const c of [c1, c2, c3, c4]) await c.close();
    }

    console.log('Печать и PDF:');
    await tu.evaluate(() => { window.print = () => { window.__printed = document.body.className + '|' + document.title; }; });
    for (const [tab, kind] of [['f', 'f'], ['m', 'f'], ['a', 'a'], ['p', 'p'], ['b', 'b']]) {
      if (tab === 'p' && !firstP) continue;
      await tu.evaluate(() => go('#/pr')); await tu.waitForTimeout(200);
      await tu.click('[data-tab="' + tab + '"]'); await tu.waitForTimeout(100);
      if (tab === 'f') await tu.selectOption('#prTopic', firstT);
      if (tab === 'm') await tu.evaluate((ids) => { ids.forEach((id) => { PRB.mix[id] = 1; }); viewPrint(); }, info.t.slice(0, 3).map((x) => x[0]));
      if (tab === 'p') await tu.selectOption('#prPb', firstP);
      await tu.waitForTimeout(100); await tu.click('#prGo'); await tu.waitForTimeout(450);
      const res = await tu.evaluate(() => ({ hash: location.hash, items: document.querySelectorAll('.paper.tasks .pritem').length, keys: document.querySelectorAll('.paper.key .pritem').length, cyr: /[а-яё]/i.test(document.querySelector('.paper.tasks').textContent), wide: document.documentElement.scrollWidth > innerWidth }));
      ok(res.hash.startsWith('#/pr/' + kind + ':') && res.items > 0 && res.items === res.keys && !res.cyr && !res.wide, ({ f: 'лист по теме', m: 'смешанный лист', a: 'вариант Partie 1', p: 'задача Partie 2', b: 'Brevet blanc' })[tab] + ': ' + res.items + ' пунктов, ответов столько же, в заданиях нет русского текста');
      if (tab === 'f' || tab === 'b') {
        await tu.click('#prT'); const t1 = await tu.evaluate(() => window.__printed);
        await tu.emulateMedia({ media: 'print' });
        const vis = await tu.evaluate(() => ({ tasks: getComputedStyle($('.paper.tasks')).display !== 'none', key: getComputedStyle($('.paper.key')).display !== 'none', bar: getComputedStyle($('#appbar')).display !== 'none', tool: getComputedStyle($('.prtool')).display !== 'none' }));
        const pdf = await tu.pdf({ path: path.join(WORK, 'print-' + tab + '-tasks.pdf'), format: 'A4', preferCSSPageSize: true });
        await tu.emulateMedia({ media: 'screen' });
        await tu.click('[data-o="sol:1"]'); await tu.waitForTimeout(150); await tu.click('#prK'); const t2 = await tu.evaluate(() => window.__printed);
        await tu.emulateMedia({ media: 'print' });
        const vis2 = await tu.evaluate(() => ({ tasks: getComputedStyle($('.paper.tasks')).display !== 'none', key: getComputedStyle($('.paper.key')).display !== 'none', sol: !!document.querySelector('.paper.key .prsol') }));
        await tu.pdf({ path: path.join(WORK, 'print-' + tab + '-key.pdf'), format: 'A4', preferCSSPageSize: true });
        await tu.emulateMedia({ media: 'screen' });
        ok(/pr-tasks/.test(t1) && /задания/.test(t1) && vis.tasks && !vis.key && !vis.bar && !vis.tool && pdf.length > 5000, 'печать заданий: на бумаге только лист заданий');
        ok(/pr-key/.test(t2) && /ответы/.test(t2) && !vis2.tasks && vis2.key && vis2.sol, 'печать ответов: отдельный документ, с решениями по выбору');
      }
      if (tab === 'f') {
        const h1 = await tu.evaluate(() => location.hash); const txt1 = await tu.evaluate(() => $('.paper.tasks').textContent);
        await tu.reload(); await tu.waitForTimeout(400);
        ok(await tu.evaluate(([h, t]) => location.hash === h && $('.paper.tasks').textContent === t, [h1, txt1]), 'лист по ссылке открывается снова с теми же числами');
        await tu.evaluate(() => { window.print = () => { window.__printed = document.body.className + '|' + document.title; }; });
      }
    }
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await cs.close(); await ct.close();
  }

  if (want('tb')) {
    console.log('Таблицы и Scratch: уроки, живой лист, редактор, песочницы:');
    const [ctx, page, errs] = await open(); await signIn(page, 'Ева');
    for (const ch of ['tb', 'al']) {
      await nav(page, '#/ch/' + ch);
      const c = await page.evaluate((x) => ({ rows: document.querySelectorAll('.lcrow').length, n: lcOf(x).length, lab: !!$('a[href="#/lab/' + x + '"]'), lc: !!$('.lcrow') && $('.lcrow').compareDocumentPosition($('.skill:not(.lcrow)') || $('.lcrow')) !== 2 }), ch);
      ok(c.n >= 3 && c.rows === c.n && c.lab && c.lc, 'глава ' + ch + ': сначала «Уроки с нуля» (' + c.n + '), есть «Песочница»');
    }
    /* every lesson (quick: the first of each chapter) step by step; every task answered right; nothing counts for the topics */
    const lcs = QUICK ? ['tb', 'al'].map((ch) => info.lc.find((x) => x[1] === ch)).filter(Boolean) : info.lc;
    const bad = [], wide = [], jumps = [];
    for (const [id] of lcs) {
      await nav(page, '#/lc/' + id, 150);
      let end = false;
      for (let g = 0; g < 20 && !end; g++) {
        const r = await page.evaluate(() => {
          const i = LC.k - 1, T = LC.st[i];
          if (T) {
            if (!T.it) return { bad: 'шаг ' + (i + 1) + ': задание не составилось' };
            fieldsOf(T.it.ans).forEach((f, j) => { T.vals['l' + i + 'f' + j] = window.__brevet.keyInput(f.spec); });
            lcCheck(i);
            if (!T.ok) return { bad: 'шаг ' + (i + 1) + ': верный ответ не засчитан — ' + (T.fb ? T.fb.t + ' ' + T.fb.m : '') };
          }
          return { next: !!$('#lcNext'), end: !!$('.lcend'), w: document.documentElement.scrollWidth };
        });
        if (r.bad) { bad.push(id + ' ' + r.bad); break; }
        if (r.w > 393) wide.push(id + ' ' + r.w);
        if (r.next) { await page.click('#lcNext'); await page.waitForTimeout(60); } else end = r.end;
      }
      const sig = () => page.evaluate(() => [...document.querySelectorAll('#app *')].slice(0, 600).map((e) => { const q = e.getBoundingClientRect(); return Math.round(q.top) + ':' + Math.round(q.height); }).join(','));
      const a = await sig(); await page.evaluate(() => setTr(true)); const b = await sig(); await page.evaluate(() => setTr(false));
      if (a !== b) jumps.push(id);
      if (!end || !(await page.evaluate((x) => lcDone(x), id))) bad.push(id + ': урок не дошёл до конца');
    }
    ok(!bad.length, 'уроки (' + lcs.length + '): каждый шаг открывается, верные ответы засчитываются, урок отмечается пройденным ' + bad.slice(0, 3).join('; '));
    ok(!wide.length, 'уроки не шире экрана ' + wide.slice(0, 3).join(', '));
    ok(!jumps.length, 'в уроке «Перевод» ничего не сдвигает ' + jumps.slice(0, 3).join(', '));
    ok(await page.evaluate(() => !Object.keys(DB.sk).length && totalTasks() === 0), 'задания уроков не засчитываются в темы');
    await page.screenshot({ path: path.join(WORK, 'lesson-end.png') });
    /* a mistake in a lesson: an explanation, then «open the solution» */
    if (firstLc) {
      await nav(page, '#/ch/' + info.lc[0][1], 100);   /* the same hash would not open the lesson anew */
      await nav(page, '#/lc/' + firstLc, 150);
      const w = await page.evaluate(() => {
        while ($('#lcNext') && !LC.st[LC.k - 1]) $('#lcNext').click();
        const i = LC.k - 1, T = LC.st[i]; if (!T || !T.it) return null;
        const wrong = () => { fieldsOf(T.it.ans).forEach((f, j) => { const sp = f.spec; T.vals['l' + i + 'f' + j] = sp.k === 'mcq' ? String((sp.c + 1) % sp.opts.length) : sp.k === 'order' ? sp.items.map((_, k) => k).reverse().join(',') : sp.k === 'formula' ? '=1' : sp.k === 'sheet' ? '{}' : sp.k === 'scratch' && sp.mode === 'fill' ? '{}' : '987654'; }); lcCheck(i); return T.fb ? T.fb.t + ' ' + T.fb.m : ''; };
        return [wrong(), wrong(), T.done];
      });
      ok(!w || (/неверно|Почти|Сначала|Заполни|прочитать/.test(w[0]) && !w[2]), 'ошибка в уроке: объяснение, задание остаётся открытым ' + (w ? w[0].slice(0, 60) : ''));
    }
    if (lcs.length) {
      const chk = await page.evaluate(() => { go('#/ch/' + LECONS[0].ch); return new Promise((r) => setTimeout(() => r(document.querySelectorAll('.lcn.done').length), 250)); });
      ok(chk >= 1, 'на экране главы пройденные уроки отмечены ✓');
    }
    /* the progress code carries the lessons */
    const code = await page.evaluate(() => codeText());
    {
      const [c2, tu, e2] = await open(); await signIn(tu, 'Тимур');
      await nav(tu, '#/settings/move'); await tu.click('#bPaste'); await tu.fill('#mvCode', code); await tu.click('#mvGo'); await tu.waitForTimeout(300); await tu.click('#shYes'); await tu.waitForTimeout(400);
      const got = await tu.evaluate((ids) => DB.name === 'Ева' && ids.filter((x) => DB.ls && DB.ls[x]).length, lcs.map((x) => x[0]));
      ok(got === lcs.length, 'код прогресса везёт пройденные уроки: у репетитора они тоже отмечены (' + got + ' из ' + lcs.length + ')');
      ok(!e2.length, 'без ошибок JS у репетитора ' + e2.slice(0, 2).join('; '));
      await c2.close();
    }

    /* the live sheet in a topic on a touch screen: the formula keypad, the address by a tap, «Recopier», «Проверить» */
    /* the keys for a formula: «SOMME(» puts «SOMME()» with the cursor inside, so its «)» is a step to the right (→) */
    const kbSeq = (f) => {
      const out = [], open = []; let s = String(f).replace(/\s+/g, '');
      while (s) {
        const m = /^(SOMME\(|MOYENNE\(|MAX\(|MIN\(|[=A-G0-9+\-*/^():;$,%])/.exec(s); if (!m) return null;
        const k = m[1]; s = s.slice(k.length);
        if (k.endsWith('(')) open.push(k.length > 1); if (k === ')') out.push(open.pop() ? 'R' : ')'); else out.push(k);
      }
      return out;
    };
    const sq = await page.evaluate(() => {
      for (const t of TOPICS) for (const vi of t.inter) for (let s = 1; s < 30; s++) {
        let it; try { it = t.gen(mkRng(s), vi); } catch (e) { continue; }
        const f = fieldsOf(it.ans); if (f.length !== 1 || f[0].spec.k !== 'sheet' || f[0].spec.tg.length !== 1) continue;
        const sp = f[0].spec, cs = tabCells(sp.tg[0]), first = cs[0], last = cs[cs.length - 1];
        const fill = tabFill(Object.assign({}, sp.sh, { [first]: sp.key[first] }), first, last);
        if (cs.length > 1 && cs.every((a) => fill[a] === sp.key[a])) return { q: [t.id, vi, s], first, last, f: sp.key[first], dir: tabRef(first).c === tabRef(last).c ? 'down' : 'right' };
      }
      return null;
    });
    if (sq && kbSeq(sq.f)) {
      await showQ(page, sq.q);
      await page.click('td[data-a="' + sq.first + '"]'); await page.waitForTimeout(120);
      const kb = await page.isVisible('#kb [data-k="SOMME("]');
      for (const k of kbSeq(sq.f)) await page.click('#kb [data-k="' + k + '"]');
      await page.screenshot({ path: path.join(WORK, 'sheet-typing.png') });
      await page.click('#kb [data-k="ENTER"]'); await page.waitForTimeout(100);
      await page.click('td[data-a="' + sq.first + '"]'); await page.click('[data-xa="' + sq.dir + '"]'); await page.click('td[data-a="' + sq.last + '"]'); await page.waitForTimeout(120);
      const r = await page.evaluate(() => { checkPractice(); return { ok: P.ok, fb: P.fb ? P.fb.t + ' ' + P.fb.m : '', v: P.vals.f0 }; });
      ok(kb && r.ok, 'живой лист на iPhone: клавиатура формул (SOMME, MOYENNE…), формула ' + sq.f + ' в ' + sq.first + ', «Recopier» до ' + sq.last + ' — засчитано ' + (r.ok ? '' : r.fb + ' ' + r.v));
      await page.screenshot({ path: path.join(WORK, 'sheet-done.png') });
    } else ok(false, 'есть задание с живым листом, которое заполняется копированием одной формулы');
    /* a wrong formula is refused in the sheet itself, SUM is named SOMME */
    if (sq) {
      await showQ(page, sq.q);
      await page.click('td[data-a="' + sq.first + '"]'); await page.waitForTimeout(100);
      await page.fill('.xin', '=SUM(A1:A2)'); await page.click('#kb [data-k="ENTER"]'); await page.waitForTimeout(100);
      const m1 = await page.textContent('.xmsg');
      await page.fill('.xin', '=A1*'); await page.click('#kb [data-k="ENTER"]'); await page.waitForTimeout(100);
      const m2 = await page.evaluate(() => [$('.xmsg').textContent, $('.xin').value]);
      ok(/SOMME/.test(m1) && m2[1] === '=A1*' && m2[0].length > 10, 'в живом листе: SUM — «во французской таблице SOMME», ошибка в формуле — объяснение, формула остаётся в строке');
      await page.click('#kb [data-k="HIDE"]').catch(() => {});
    }
    /* after an answer: «Открыть в таблице», «Посмотреть, как выполняется» */
    const ex = await page.evaluate(() => { const o = {}; for (const t of TOPICS) for (const vi of t.paper) for (let s = 1; s < 8; s++) { let it; try { it = t.gen(mkRng(s), vi); } catch (e) { continue; } if (it.live && !o.live) o.live = [t.id, vi, s]; if (it.run && !o.run) o.run = [t.id, vi, s]; } return o; });
    if (ex.live) {
      await showQ(page, ex.live); await answerRight(page); await page.waitForTimeout(100);
      await page.click('[data-xlive]'); await page.waitForTimeout(200);
      ok(await page.evaluate(() => !!$('.xlivebox .xgrid')), 'после ответа — «Открыть в таблице»: живой лист этого задания');
    } else ok(false, 'есть задания с «Открыть в таблице»');
    if (ex.run) {
      await showQ(page, ex.run); await answerRight(page); await page.waitForTimeout(100);
      await page.click('[data-xrun]'); await page.waitForTimeout(250);
      const st = await page.evaluate(() => !!$('#sheet .stage') && !!$('#sheet .sb'));
      await page.click('#sheet [data-sp="step"]'); await page.click('#sheet [data-sp="step"]'); await page.waitForTimeout(100);
      const hl = await page.evaluate(() => !!$('#sheet .sb.run'));
      await page.screenshot({ path: path.join(WORK, 'scratch-run.png') });
      await page.click('#sxClose');
      ok(st && hl, 'после ответа — «Посмотреть, как выполняется»: сцена и скрипт, «Шаг» подсвечивает блок');
    } else ok(false, 'есть задания Scratch с «Посмотреть, как выполняется»');
    /* building a script by taps */
    if (info.scrQ) {
      await showQ(page, info.scrQ);
      const n0 = await page.evaluate(() => { const v = P.vals.f0; return v ? JSON.stringify(JSON.parse(v)).split('"o":').length : 0; });
      /* a block that is not a hat (the script already starts with the flag) */
      let pal = await page.$('#app [data-pal]:not([data-pal="flag"])');
      if (!pal) { const cats = await page.$$('#app [data-cat]:not([data-cat="events"])'); if (cats[0]) { await cats[0].click(); await page.waitForTimeout(80); } pal = await page.$('#app [data-pal]:not([data-pal="flag"])'); }
      if (pal) { await pal.click(); await page.waitForTimeout(120); }
      const n1 = await page.evaluate(() => { const v = P.vals.f0; return v ? JSON.stringify(JSON.parse(v)).split('"o":').length : 0; });
      const r = await answerRight(page);
      ok(n1 > n0 && r.ok, 'скрипт собирается касаниями (блок из палитры встаёт в скрипт), верный скрипт засчитан ' + (r.ok ? '' : r.fb));
    }
    /* the exam formats: mocks, the start test and print never take a live sheet or a script to build */
    const leak = await page.evaluate(() => {
      const out = [], n = TOPICS.filter((t) => t.inter.length).length;
      const chk = (x, w) => { const t = TP(x.tid); if (t && t.inter.includes(x.vi % t.variants)) out.push(w + ' ' + x.tid + ' v' + x.vi); };
      for (let k = 0; k < 40; k++) for (const m of ['blanc', 'quick', 'diag']) { newExam(m); DB.cur.parts.forEach((pt) => (pt.items || []).forEach((x) => chk(x, m))); }
      DB.cur = null; save();
      TOPICS.filter((t) => t.inter.length).forEach((t) => prTopicItems(t, 12).forEach((x) => chk(x, 'печать')));
      return { out: out.slice(0, 4), n };
    });
    ok(leak.n > 0 && !leak.out.length, 'пробники, стартовая проверка и печать берут только задания «как на экзамене» (' + leak.n + ' тем с живым листом или сборкой скрипта) ' + leak.out.join(', '));
    /* the sandbox: kept on the device, an example replaces it only after a question */
    await nav(page, '#/lab/tb', 250);
    await page.click('td[data-a="F10"]'); await page.waitForTimeout(100);
    for (const k of ['4', '2', 'ENTER']) await page.click('#kb [data-k="' + k + '"]');
    await page.reload(); await page.waitForTimeout(500);
    const kept = await page.evaluate(() => [location.hash, (LS.get(labKey('tb'), {}) || {}).F10, ($('td[data-a="F10"]') || {}).textContent]);
    ok(kept[0] === '#/lab/tb' && kept[1] === '42' && kept[2] === '42', 'песочница-таблица: написанное остаётся после перезапуска');
    await page.click('[data-lex="3"]'); await page.waitForTimeout(150);
    const asked = await page.isVisible('#shYes'); if (asked) { await page.click('#shYes'); await page.waitForTimeout(200); }
    ok(asked && await page.evaluate(() => !Object.keys(LS.get(labKey('tb'), {})).length), 'пример встаёт вместо листа только после вопроса «Заменить?»');
    await nav(page, '#/lab/al', 250);
    await page.click('[data-sp="run"]'); await page.waitForFunction(() => SX.lab.pl.mode === 'done', null, { timeout: 20000 }).catch(() => {});
    const lines = await page.evaluate(() => document.querySelectorAll('.stpen line').length);
    ok(lines >= 4, 'песочница-Scratch: «Запустить» рисует (квадрат: ' + lines + ' отрезка)');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }
  if (want('tb')) {
    /* the old «Tableur Brevet» sends students to #/ch/tb: after the PIN they land there, not on «Сегодня» */
    const [ctx, page, errs] = await open(); await signIn(page, 'Ада', '1357');
    await page.evaluate(() => sessionStorage.clear()); await page.goto(url + '#/ch/tb'); await page.reload(); await page.waitForTimeout(350);
    const atLogin = await page.isVisible('[data-prof]');
    await page.click('[data-prof]'); await page.waitForTimeout(150);
    for (const d of '1357') await page.click('[data-pk="' + d + '"]');
    await page.waitForTimeout(350);
    ok(atLogin && await page.evaluate(() => location.hash === '#/ch/tb' && !!DB && document.querySelector('#app').textContent.length > 0), 'ссылка из «Tableur Brevet» (#/ch/tb): после PIN открывается глава «Таблицы», а не «Сегодня»');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }
  if (want('tb')) {
    /* a computer: the keyboard in the sheet, the mouse drags a block */
    const [ctx, page, errs] = await open({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, hasTouch: false, reducedMotion: 'reduce' });
    await signIn(page, 'Ева');
    await nav(page, '#/lab/tb', 250);
    await page.click('td[data-a="G2"]'); await page.keyboard.type('=SOMME(D2:D4)'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => (LS.get(labKey('tb'), {}) || {}).G2 === '=SOMME(D2:D4)' && $('td[data-a="G2"]').textContent === '31,6'), 'компьютер: формула с клавиатуры, SOMME считает (31,6)');
    await nav(page, '#/lab/al', 250);
    await page.click('.spt [data-cat="motion"]'); await page.waitForTimeout(80);
    const src = await (await page.$('[data-pal="goto"]')).boundingBox(), tgt = await (await page.$('[data-b="s.1"]')).boundingBox();
    await page.mouse.move(src.x + 10, src.y + 10); await page.mouse.down(); await page.mouse.move(src.x + 30, src.y + 30, { steps: 4 }); await page.mouse.move(tgt.x + 20, tgt.y + 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(150);
    const ops = await page.evaluate(() => (LS.get(labKey('al'), { s: [] }).s || []).map((b) => b.o));
    ok(ops[0] === 'flag' && ops[1] === 'goto' && ops.length === 8, 'компьютер: блок перетаскивается мышью из палитры в скрипт ' + ops.join(','));
    await page.screenshot({ path: path.join(WORK, 'desktop-lab-al.png') });
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }

  if (want('old')) {
    console.log('Прогресс первой версии:');
    const [ctx, page, errs] = await open();
    await page.evaluate(([t0, t1]) => {
      const id = 'pold12345', now = Date.now();
      const db = { v: 1, id, name: 'Старый', created: now - 9e8, saved: now - 1e6, sk: {}, pb: {}, days: {}, log: {}, goal: 0, goalH: {}, exams: [], cur: null, diag: null, badges: {}, bk: { at: 0, n: 0 }, ru: true, tipTr: 1, kbd: false, vib: true, pinAsk: true };
      db.sk[t0] = { a: 4, c: 4, s: 4, m: 1, t: now - 8e8, r: '1111' }; db.sk[t1] = { a: 2, c: 1, s: 0, m: 0, t: now - 8e8, r: '10' };
      db.days['2026-11-20'] = 6; db.log['2026-11-20'] = { n: 6, ok: 5 };
      localStorage.setItem('brevet:profiles', JSON.stringify([{ id, name: 'Старый', pin: null, at: now }]));
      localStorage.setItem('brevet:db:' + id, JSON.stringify(db)); localStorage.setItem('brevet:last', JSON.stringify(id));
    }, [info.t[0][0], info.t[1][0]]);
    await page.reload(); await page.waitForTimeout(400);
    const m = await page.evaluate((t0) => ({ v: DB.v, name: DB.name, s: DB.sk[t0], tasks: totalTasks(), ru: 'ru' in DB, snaps: snaps(DB.id).map((s) => s.db.v + ':' + s.why), tr: document.documentElement.classList.contains('tr') }), info.t[0][0]);
    ok(m.v === 3 && m.name === 'Старый' && m.tasks === 6 && m.s.m === 0 && m.s.s === 4 && !m.ru && !m.tr, 'прогресс первой версии открылся в новой: всё на месте; тема, освоенная по старому правилу (4 подряд), снова в работе — серия 4 из 7 сохранена');
    ok(m.snaps.length === 1 && /^1:перед обновлением/.test(m.snaps[0]), 'прежний прогресс сохранён копией «перед обновлением приложения»');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }

  if (want('desktop')) {
    console.log('Компьютер:');
    const [ctx, page, errs] = await open({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, hasTouch: false, reducedMotion: 'reduce' });
    await signIn(page, 'Ника'); await nav(page, '#/t/' + firstT);
    const d = await page.evaluate(() => ({ rail: getComputedStyle($('#tabbar')).width, mode: ($('#f0') || {}).inputMode, focus: document.activeElement && document.activeElement.id, kbBtn: $('#tKb').hidden }));
    ok(d.rail === '84px' && d.kbBtn && !(await page.$('#bKb')), 'во время задания боковая колонка разделов узкая, кнопки экранной клавиатуры нет');
    await nav(page, '#/prog'); ok(await page.evaluate(() => getComputedStyle($('#tabbar')).width === '216px'), 'на остальных экранах разделы — в боковой колонке с подписями'); await nav(page, '#/t/' + firstT);
    const cols = await page.evaluate(() => { const a = $('#tmain').getBoundingClientRect(), b = $('.tside').getBoundingClientRect(), dr = $('#draft').getBoundingClientRect(), dk = $('#dock').getBoundingClientRect(); return { side: b.left >= a.right - 1, dr: dr.width > 300 && dr.height > 250, under: dk.top >= dr.bottom - 1 && dk.bottom <= innerHeight }; });
    ok(cols.side && cols.dr && cols.under, 'две колонки: слева условие, справа черновик, под ним ответ');
    if (d.mode != null) {
      ok(d.mode === 'text' && d.focus === 'f0', 'поле ответа обычное (клавиатура компьютера) и уже с курсором');
      const key = await page.evaluate(() => window.__brevet.keyInput(P.it.ans));
      await page.keyboard.type(String(key)); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
      ok(await page.evaluate(() => P.done && P.ok), 'ответ с клавиатуры и Enter — проверено');
      await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
      ok(await page.evaluate(() => !P.done), 'Enter ещё раз — следующее задание');
    }
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }

  /* the solutions with colours and arrows on every size of the screen, light and dark; the arrows follow a turn of the tablet */
  if (want('sol')) {
    console.log('Решения с подсветкой и стрелками:');
    const seen = [];
    for (const [name, w, h, touch] of DEV.filter((_, i) => wantDev(i))) for (const scheme of ['light', 'dark']) {
      if (scheme === 'dark' && !['iphone15', 'ipadpro11-land'].includes(name)) continue;   /* in the dark only the colours differ */
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: touch, reducedMotion: 'reduce' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url); await page.waitForTimeout(250); await signIn(page, 'Тест');
      const bad = [];
      const ids = await page.evaluate(() => TOPICS.filter((t) => { const it = t.gen(mkRng(3), 0); return it.hl || it.sol.some((s) => s.hl || s.bal || s.dd || s.cross || s.same || s.fork || s.jump); }).map((t) => [t.id, t.variants]));
      for (const [id, n] of ids) for (let vi = 0; vi < (scheme === 'dark' ? 1 : n); vi++) {
        await showQ(page, [id, vi, 5 + vi]);
        const r = await solBad(page, w); bad.push(...r.out.map((x) => id + ' v' + vi + ': ' + x));
        if (vi === 0 && ['phone360', 'iphone15', 'ipadpro11-land'].includes(name)) await page.screenshot({ path: path.join(WORK, `sol-${id}-${name}-${scheme}.png`) });
      }
      if (name === 'ipadpro11' && scheme === 'light') {
        await showQ(page, ['ge.thales', 0, 5]); await page.evaluate(() => { showSolution(); while (solLeft()) stepSolution(); }); await page.waitForTimeout(100);
        await page.setViewportSize({ width: 1194, height: 834 }); await page.waitForTimeout(300);
        const r = await page.evaluate(() => [...document.querySelectorAll('.solbox .arb')].every((b) => { const R = b.getBoundingClientRect(); return [...b.querySelectorAll('svg.arrows path')].every((p) => { const q = p.getBoundingClientRect(); return q.left >= R.left - 3 && q.right <= R.right + 3; }); }));
        ok(r, 'поворот планшета: стрелки перерисованы');
      }
      ok(!bad.length && !errs.length, `${name} ${scheme}: ${ids.length} тем, все типы ${bad.concat(errs).slice(0, 4).join('; ')}`); seen.push(ids.length);
      await ctx.close();
    }
  }
  /* the draft sheet: a finger on the iPad, the mouse on a computer */
  if (want('draft')) {
    console.log('Черновик:');
    const ink = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { const c = $('#draft canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; r(n); }))));
    for (const [name, w, h, touch] of [DEV[3], DEV[4], DEV[5]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, reducedMotion: 'reduce' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url); await page.waitForTimeout(250); await signIn(page, 'Тест');
      await showQ(page, ['ge.pythagore', 0, 4]); await page.evaluate(() => hideKb());
      const b = await (await page.$('#draft canvas')).boundingBox();
      const cdp = touch ? await ctx.newCDPSession(page) : null;
      const line = async (y) => {
        const pts = Array.from({ length: 12 }, (_, k) => [b.x + 60 + k * 14, b.y + y + (k % 2) * 8]);
        if (cdp) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] }); for (const p of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p[0], y: p[1] }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        else { await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1]); await page.mouse.up(); }
      };
      const y0 = await page.evaluate(() => scrollY), n0 = await ink(page); await line(60); const n1 = await ink(page); await line(120); const n2 = await ink(page);
      await page.screenshot({ path: path.join(WORK, 'draft-' + name + '.png') });
      await page.click('[data-dr=undo]'); const n3 = await ink(page);
      await page.evaluate(() => { P.vals.f0 = '1'; checkPractice(); }); const n4 = await ink(page);
      ok(!n0 && n1 > 100 && n2 > n1 && n3 < n2 && n3 > 100 && y0 === await page.evaluate(() => scrollY), name + ': ' + (touch ? 'пальцем' : 'мышью') + ' пишется, страница не едет, «Отменить» убирает последнюю линию');
      ok(n4 === n3, name + ': после ответа написанное остаётся');
      await page.click('[data-dr=clear]'); const n5 = await ink(page); await line(80); await page.evaluate(() => newQuestion()); await page.waitForTimeout(80);
      ok(!n5 && !(await ink(page)) && await page.evaluate(() => $('[data-dr=undo]').disabled), name + ': «Стереть» и новое задание — чистый лист');
      ok(!errs.length, name + ': без ошибок JS ' + errs.slice(0, 3).join('; '));
      await ctx.close();
    }
    const [ctx, page] = await open(); await signIn(page, 'Тест'); await nav(page, '#/t/ge.pythagore');
    ok(!(await page.isVisible('#draft')), 'на телефоне черновика нет');
    await ctx.close();
  }

  if (want('splash')) {
    console.log('Заставка:');
    const NAMES = ['pythagore', 'thales', 'pourcentages', 'developper', 'equation', 'probabilites'];
    const SIZES = QUICK ? [[393, 852], [834, 1194]] : [[393, 852], [834, 1194], [1194, 834], [744, 1133], [360, 640], [852, 393], [1440, 900]];
    const frame = () => {
      const sp = document.getElementById('splash'); if (!sp) return null;
      const r = sp.getBoundingClientRect(), g = document.querySelector('#spEx g'), svg = document.getElementById('spEx');
      const sr = svg.getBoundingClientRect(), t = document.getElementById('spTitle').getBoundingClientRect(), b = document.querySelector('#splash .sp-bar').getBoundingClientRect();
      const bg = getComputedStyle(sp).backgroundColor, tap = document.getElementById('spTap').getBoundingClientRect(), inn = sp.querySelector('.sp-in').getBoundingClientRect();
      const subEl = document.getElementById('spSub'), sub = getComputedStyle(subEl), titleEl = document.getElementById('spTitle');
      const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const l1 = lum(sub.color), l2 = lum(bg), contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      return { full: r.top <= 0 && r.left <= 0 && r.bottom >= innerHeight && r.right >= innerWidth, solid: !/rgba\(.*,\s*0(\.\d+)?\)$/.test(bg) && bg !== 'transparent',
        scene: svg.dataset.scene, rows: g ? g.querySelectorAll('text').length : 0,
        inside: sr.width > 80 && sr.left >= 0 && sr.right <= innerWidth && sr.top >= 0 && b.bottom <= innerHeight && sr.bottom <= t.top + 1 && t.bottom <= b.top && tap.bottom <= innerHeight - 8,
        centre: Math.abs((inn.top + inn.bottom) / 2 - innerHeight / 2) <= innerHeight * 0.06, share: inn.height / innerHeight, wide: sr.width / innerWidth,
        sub: parseFloat(sub.fontSize) >= 13 && contrast >= 4.5, oneLine: titleEl.getBoundingClientRect().height < parseFloat(getComputedStyle(titleEl).fontSize) * 1.6,
        anims: document.getAnimations().filter((a) => a.playState === 'running' && sp.contains(a.effect && a.effect.target)).length };
    };
    /* every scene on every size, light and dark, final frame (reduced motion) */
    if (!/steps|time/.test(DEVN)) for (const scheme of ['light', 'dark']) {
      for (const [w, h] of SIZES.filter((_, i) => wantDev(i))) {
        const ctx = await browser.newContext({ splash: true, viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
        const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
        const bad = [];
        for (let n = 1; n <= 6; n++) {
          await page.goto(url + '?scene=' + n); await page.waitForTimeout(250);
          const f = await page.evaluate(frame);
          if (!f) { bad.push(n + ': нет заставки'); continue; }
          if (f.scene !== NAMES[n - 1] || !f.rows) bad.push(n + ': сцена ' + f.scene);
          if (!f.full || !f.solid) bad.push(n + ': фон не на весь экран');
          if (!f.inside) bad.push(n + ': не помещается');
          if (f.anims) bad.push(n + ': есть анимация при уменьшении движения');
          if (!f.centre) bad.push(n + ': не по центру по вертикали');
          if (!f.sub || !f.oneLine) bad.push(n + ': подпись мелкая или бледная / название не в одну строку');
          if (h > w && h >= 800 && f.share < 0.5 && f.wide < 0.85) bad.push(n + ': сцена мелкая (' + Math.round(f.share * 100) + '% высоты)');
          if ((w === 393 || w === 834) && h > w) await page.screenshot({ path: path.join(WORK, `splash-${n}-${w}x${h}-${scheme}.png`) });
          else if (n === 1 || n === 6) await page.screenshot({ path: path.join(WORK, `splash-${n}-${w}x${h}-${scheme}.png`) });
        }
        ok(!bad.length && !errs.length, `${w}×${h} ${scheme === 'dark' ? 'тёмная' : 'светлая'}: 6 сцен на месте, на весь экран, без анимации ${bad.concat(errs).slice(0, 3).join('; ')}`);
        await ctx.close();
      }
    }
    /* a new scene each day, never the same twice in a row; the second start of the day opens the app at once */
    if (!DEVN || DEVN === 'time') {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await ctx.newPage(); const seen = [];
      let again = 0; const at = [];
      for (let k = 0; k < 14; k++) {
        await page.goto(url + '?d=' + k); await page.waitForTimeout(150); seen.push(await page.evaluate(() => document.getElementById('spEx').dataset.scene));
        await page.goto(url + '?e=' + k); const r = await page.evaluate(() => ({ sp: !!document.getElementById('splash'), gone: window.__upd.splashGone(), app: document.querySelector('#app').children.length > 0, t: performance.now() })); if (r.sp || !r.gone || !r.app) again++; at.push(r.t);
        await page.evaluate(() => localStorage.setItem('brevet:splashday', JSON.stringify('2026-1-1')));   /* the next day */
      }
      ok(!again, 'второй запуск за день — сразу приложение, без заставки (' + Math.round(at.sort((x, y) => x - y)[7]) + ' мс); на следующий день — снова заставка');
      ok(seen.every((s, i) => s && (!i || s !== seen[i - 1])), 'сцена каждый день другая (не та же, что в прошлый раз): ' + seen.join(' '));
      ok(new Set(seen).size >= 4, 'за 14 дней — разные сцены (' + new Set(seen).size + ' из 6)');
      await ctx.close();
    }
    /* every sign of a scene appears by its own step (none is there from the start); each arrow brings its terms
       exactly when it lands; arrows one after another; rows top to bottom. Frames of each scene — splash-steps-N-T.png */
    if (!DEVN || DEVN === 'steps') {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      for (let n = 1; n <= 6; n++) {
        await page.goto(url + '?scene=' + n); await page.waitForFunction(() => document.getAnimations().length > 3, null, { timeout: 3000 }).catch(() => {});
        const r = await page.evaluate((n) => {
          const sc = SCENES[n - 1], bad = [], g = document.querySelector('#spEx g');
          const still = [...g.children].filter((el) => !el.getAnimations().length);
          if (still.length) bad.push('без шага: ' + still.map((el) => el.textContent || el.tagName).join(' '));
          const ts = sc.steps.map((s) => s[3]);
          sc.arrows.forEach((a, k) => {
            const end = +(a[4] + a[5]).toFixed(3);
            if (!ts.some((t) => Math.abs(t - end) < 1e-6)) bad.push('стрелка ' + (k + 1) + ' пришла в ' + end + ', а терм — нет');
            if (k && a[4] < sc.arrows[k - 1][4] + sc.arrows[k - 1][5] - 1e-6) bad.push('стрелки ' + k + ' и ' + (k + 1) + ' рисуются одновременно');
          });
          const first = []; sc.steps.forEach(([ri, , , t]) => { first[ri] = Math.min(first[ri] === undefined ? 99 : first[ri], t); });
          first.forEach((t, ri) => { if (ri && t < first[ri - 1]) bad.push('строка ' + (ri + 1) + ' раньше строки ' + ri); });
          if (sc.steps.some((s) => s[3] >= sc.title)) bad.push('шаг после названия');
          /* geometry: arrows visible at the same time do not cross; an arrow does not go through a sign */
          const lines = [...g.querySelectorAll('path.arr')].filter((_, k) => k % 2 === 0);
          const pts = lines.map((p) => { const L = p.getTotalLength(); return Array.from({ length: 81 }, (_, k) => p.getPointAtLength(L * k / 80)); });
          const crossSeg = (a, b, c, d) => { const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
          const live = sc.arrows.map((a) => [a[4], a[6] && a[6].out !== undefined ? a[6].out : 99]);
          for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
            if (sc.cross || live[i][1] <= live[j][0] || live[j][1] <= live[i][0]) continue;
            let x = false; for (let a = 0; a < 80 && !x; a++) for (let b = 0; b < 80 && !x; b++) x = crossSeg(pts[i][a], pts[i][a + 1], pts[j][b], pts[j][b + 1]);
            if (x) bad.push('стрелки ' + (i + 1) + ' и ' + (j + 1) + ' пересекаются');
          }
          const signs = [...g.querySelectorAll('text, circle')].map((el) => { const b = el.getBBox(), m = el.tagName === 'circle' ? 1 : 0.22; return { x1: b.x + 2, x2: b.x + b.width - 2, y1: b.y + b.height * m * (el.tagName === 'circle' ? 0 : 1), y2: b.y + b.height * (1 - m * (el.tagName === 'circle' ? 0 : 1)), t: el.textContent || '●' }; });
          pts.forEach((P, i) => { const hit = new Set(); P.slice(8, 73).forEach((p) => signs.forEach((q) => { if (p.x > q.x1 && p.x < q.x2 && p.y > q.y1 && p.y < q.y2) hit.add(q.t); })); if (hit.size) bad.push('стрелка ' + (i + 1) + ' перечёркивает «' + [...hit].join(' ') + '»'); });
          return bad;
        }, n);
        ok(!r.length, `сцена ${n}: все знаки по шагам, термы — в момент прихода стрелки ${r.join('; ')}`);
        /* frames: the animations stopped at given moments of the plan */
        for (const t of [0.3, 1.0, 1.8, 2.5, 3.2, 3.9, 4.6, 6]) {
          await page.evaluate((t) => {
            const title = document.getElementById('spTitle').getAnimations()[0], TS = title.effect.getTiming().delay / (SCENES.find((s) => s.name === document.getElementById('spEx').dataset.scene).title * 1000);
            document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t * TS * 1000; });
          }, t);
          await page.locator('#splash .sp-in').screenshot({ path: path.join(WORK, `splash-steps-${n}-${String(t).replace('.', '_')}.png`) });
        }
      }
      ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
      await ctx.close();
    }
    /* a touch skips the splash at any moment, from the very start */
    if (!DEVN || DEVN === 'time') {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      for (const wait of [0, 400, 2500]) {
        await page.goto(url + '?scene=5', { waitUntil: wait ? 'load' : 'commit' }); if (wait) await page.waitForTimeout(wait); else await page.waitForSelector('#splash');
        if (wait === 2500) { ok(await page.evaluate(() => +getComputedStyle(document.getElementById('spTap')).opacity > 0.9), 'надпись «Коснитесь, чтобы пропустить» на экране'); await page.screenshot({ path: path.join(WORK, 'splash-tap.png') }); }
        const before = await page.evaluate(() => location.hash);
        await page.tap('#splash', { position: { x: 196, y: 600 } }); const t0 = Date.now();
        await page.waitForFunction(() => window.__upd && window.__upd.splashGone() && !document.getElementById('splash'), null, { timeout: 4000 }).catch(() => {});
        ok(await page.evaluate((b) => !document.getElementById('splash') && location.hash === b && document.querySelector('#app').children.length > 0, before), 'касание ' + (wait ? 'через ' + wait / 1000 + ' с' : 'во время загрузки') + ' — сразу приложение (' + (Date.now() - t0) + ' мс), под заставкой ничего не нажалось');
      }
      ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
      await ctx.close();
    }
    /* with motion: steps by time, 6 seconds, then the app */
    if (!DEVN || DEVN === 'time') {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url + '?scene=1');
      await page.waitForTimeout(1200);
      const early = await page.evaluate(() => ({ anims: document.getAnimations().length, title: +getComputedStyle(document.getElementById('spTitle')).opacity }));
      ok(early.anims > 5 && early.title < 0.5, 'анимация идёт, название ещё не показано');
      await page.screenshot({ path: path.join(WORK, 'splash-anim-1.2s.png') });
      await page.waitForFunction(() => performance.now() > 5750, null, { timeout: 7000 });
      ok(await page.evaluate(() => !!document.getElementById('splash') && !window.__upd.splashGone() && +getComputedStyle(document.getElementById('spTitle')).opacity > 0.9 && +getComputedStyle(document.getElementById('spSub')).opacity > 0.9), '5,8 с — сцена закончена, название приложения на экране');
      await page.screenshot({ path: path.join(WORK, 'splash-anim-5.8s.png') });
      await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 7000 }).catch(() => {});
      const t = await page.evaluate(() => performance.now());
      ok(t >= 6000 && t < 9000, 'держится 6 секунд, не дольше нужного (ушла на ' + (t / 1000).toFixed(1) + ' с)');
      ok(await page.evaluate(() => document.querySelector('#app').children.length > 0), 'под ней загрузился первый экран');
      ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
      await ctx.close();
    }
  }

  /* files and the number of the version, old saves, the update in the background, the cloud — tools/check-update.js */
  const more = require('./check-update');
  for (const k of ['files', 'saves', 'upd', 'screens', 'from5', 'from18', 'cloud']) if (want(k)) await more[k]({ ok, browser, PAGE: SRC, WORK, textSizes });

  if (want('stage')) await require('./check-stage').stage({ ok, browser, PAGE_URL: url, WORK });
  { const PL = require('./check-polish'); for (const k of ['polish', 'lines']) if (want(k)) await PL[k]({ ok, browser, url, wantDev }); }
  if (want('offline')) {
    console.log('Без интернета:');
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
    const page = await ctx.newPage();
    put('2026-01-05·eeeeeeee');
    await page.goto(url); await page.waitForTimeout(300);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); await page.waitForTimeout(500);
    ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'sw.js установлен');
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(600);
    ok(await page.evaluate(() => !!window.__brevet && document.querySelector('#app').children.length > 0), 'без сети приложение открывается');
    const ic = await page.evaluate(async () => {
      const man = await (await fetch('manifest.webmanifest')).json(), want = man.icons.map(i => [i.src, i.sizes]).concat([...document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]')].map(l => [l.getAttribute('href'), l.sizes.value || '180x180']));
      const bad = []; for (const [src, size] of want) { const im = new Image(); im.src = src; await im.decode().catch(() => {}); if (im.naturalWidth + 'x' + im.naturalHeight !== size) bad.push(src); }
      return { n: want.length, bad };
    });
    ok(ic.n === 5 && !ic.bad.length, 'значки из manifest и страницы на месте, нужного размера и открываются без сети' + (ic.bad.length ? ': ' + ic.bad.join(', ') : ''));
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(fails ? `\nНе прошло: ${fails}` : '\nВсё прошло. Скриншоты — в .work/check/');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
