// Проверка перед коммитом: вид на всех устройствах, все задания на экране, обучение, обмен кодом, домашнее задание,
// экраны репетитора, печать, самообновление и работа без интернета.
// Запуск: node tools/check.js            (нужен Playwright; скриншоты — в .work/check/)
//         node tools/check.js quick      — без прогона всех тем и задач на экране
//         node tools/check.js --html=.work/prev/x.html   — проверить другую сборку (см. tools/build.py --out=)
//         node tools/check.js --only=tb,view            — только эти части: view all login learn code tb old desktop upd offline
//
//  1. Вид: телефон 360×640, iPhone 15 (393×852), iPad mini (744×1133), iPad Pro 11 (834×1194 и 1194×834), компьютер (1440×900);
//     светлая и тёмная тема: нет прокрутки вбок, нет ошибок JS, текст заданий не мельче 15 px, остальной — не мельче 12 px.
//  2. Каждая тема и каждая задача Partie 2 на iPhone 15: страница не шире экрана, «Перевод» ничего не сдвигает.
//  3. Вход, PIN, ответ с клавиатуры, «Перевод» на одно задание, пробник с таймером и без перевода, разбор.
//  4. Обучение: тема освоена после 7 верных подряд, повторение через 3 и 10 дней, ошибка возвращает тему в работу,
//     после освоения — «Следующая тема», «Сегодня» показывает, что сделано за день, перевод слова, «Мои слова».
//  5. Код прогресса: ученик → репетитор → ученик. «Я»: две кнопки кода, ничего лишнего.
//  6. Печать: все виды листов, задания без русского текста.
//  7. Таблицы и Scratch: главы с уроками и песочницами, каждый урок до конца (задания уроков не засчитываются в темы, уроки едут
//     в коде прогресса), живой лист на iPhone (клавиатура формул, «Recopier»), SUM → SOMME, «Открыть в таблице» и «Посмотреть,
//     как выполняется» после ответа, сборка скрипта касаниями и мышью, пробники и печать — только задания «как на экзамене».
//  8. Прогресс первой версии открывается и сохраняется копией. Самообновление. Работа без интернета.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, '.work', 'check');
fs.mkdirSync(WORK, { recursive: true });
const QUICK = process.argv.includes('quick');
const HTML = (process.argv.find((a) => a.startsWith('--html=')) || '').slice(7);
/* --only=view,tb — only these parts: view all login learn code tb old desktop upd offline */
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const want = (k) => !ONLY || ONLY.split(',').includes(k);

const SITE = path.join(ROOT, '.work', 'site');
fs.mkdirSync(SITE, { recursive: true });
const SRC = fs.readFileSync(HTML ? path.resolve(HTML) : path.join(ROOT, 'index.html'), 'utf8');
for (const f of ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'html2canvas.js']) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
const put = (build) => fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build));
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

  if (want('view')) console.log('Вид:');
  if (want('view')) for (const [name, w, h, touch] of DEV) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: touch, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url); await page.waitForTimeout(400);
      const screens = [['login', null], ['today', '#/'], ['prog', '#/prog'], ['chapter', '#/ch/' + info.ch[0]], ['practice', '#/t/' + firstT], ['problem', '#/pb/' + firstP], ['fiche', '#/fiche/' + info.ch[0]], ['exams', '#/exam'],
        ['me', '#/me'], ['mots', '#/mots'], ['motsrev', '#/mots/rev'], ['print', '#/pr'], ['sheet', '#/pr/f:' + firstT + ',0,1;' + firstT + ',1,2' + (firstP ? ';' + firstP + ',3' : '')],
        ['data', '#/data'], ['settings', '#/settings']].concat(info.autos ? [['officiel', '#/officiel']] : [],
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
    const wide = [], jumps = [], small = [];
    const sig = () => page.evaluate(() => [...document.querySelectorAll('#app *')].slice(0, 400).map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top) + ':' + Math.round(r.height); }).join(','));
    await page.evaluate(() => document.fonts.ready);
    for (const [id] of info.t) {
      for (let k = 0; k < 3; k++) {
        if (k === 0) await nav(page, '#/t/' + id, 80); else { await page.evaluate(() => newQuestion(true)); await page.waitForTimeout(30); }
        const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 393) wide.push(id + ' ' + sw);
        if (k === 0) { const a = await sig(); await page.evaluate(() => setTr(true)); const b = await sig(); await page.evaluate(() => setTr(false)); if (a !== b) jumps.push(id); small.push(...(await textSizes(page)).map((x) => id + ': ' + x)); }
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
    ok(!errs.length, `без ошибок JS ${errs.slice(0, 3).join('; ')}`);
    await ctx.close();
  }

  /* a small phone (360 px): no question is wider than the screen; a table that does not fit whole scrolls inside its frame
     and has the hint under it (a cut exactly at a column border looks complete) */
  if (!QUICK && want('narrow')) {
    console.log('Все темы на маленьком телефоне (360 px):');
    const [ctx, page, errs] = await open(Object.assign({}, PHONE, { viewport: { width: 360, height: 640 } })); await signIn(page, 'Тест');
    const wide = [], noHint = []; let cut = 0;
    for (const [id] of info.t) {
      for (let k = 0; k < 6; k++) {
        if (k === 0) await nav(page, '#/t/' + id, 80); else { await page.evaluate(() => newQuestion(true)); await page.waitForTimeout(40); }
        const r = await page.evaluate(() => { const t = [...document.querySelectorAll('#app .xls, #app .figw table.pblk')], hint = (e) => !!(e.nextElementSibling && e.nextElementSibling.classList.contains('cuth')), c = (e) => e.scrollWidth > e.clientWidth + 1;
          return { sw: document.documentElement.scrollWidth, cut: t.filter(c).length, bad: t.filter((e) => c(e) !== hint(e)).length }; });
        if (r.sw > 360) wide.push(id + ' ' + r.sw); if (r.bad) noHint.push(id); cut += r.cut;
      }
    }
    for (const id of info.p) { await nav(page, '#/pb/' + id, 120); const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 360) wide.push(id + ' ' + sw); }
    ok(!wide.length, `темы и задачи не шире экрана (${info.t.length} тем × 6, ${info.p.length} задач) ${wide.slice(0, 6).join('; ')}`);
    ok(!noHint.length, `таблица не помещается целиком — под ней подсказка «сдвиньте влево» (таких было ${cut}) ${[...new Set(noHint)].slice(0, 6).join(', ')}`);
    ok(!errs.length, `без ошибок JS ${errs.slice(0, 3).join('; ')}`);
    await ctx.close();
  }

  if (want('login')) {
    console.log('Вход, ответы, пробник:');
    const [ctx, page, errs] = await open();
    await page.fill('#npName', 'Лея'); await page.fill('#npPin', '2468'); await page.click('#npGo'); await page.waitForTimeout(300);
    await page.evaluate(() => window.__brevet.quiet());
    ok(await page.isVisible('.hello'), 'новый ученик с PIN — открылся экран «Сегодня»');
    await nav(page, '#/t/' + firstT);
    const key = await page.evaluate(() => { const it = P.it; return it.ans.k === 'multi' || it.ans.k === 'mcq' || it.ans.k === 'order' ? null : window.__brevet.keyInput(it.ans); });
    if (key != null) {
      await page.click('#f0'); await page.waitForTimeout(100);
      ok(await page.isVisible('#kb'), 'математическая клавиатура открылась');
      await page.fill('#f0', key.replace(/\./g, ',')); await page.dispatchEvent('#f0', 'input');
      await page.click('#kb [data-k="ENTER"]'); await page.waitForTimeout(200);
      ok(/Верно/.test(await page.textContent('#fb')), 'верный ответ (с десятичной запятой) засчитан: ' + key);
      ok(await page.evaluate(() => Object.values(DB.days)[0] === 1 && DB.rd[todayKey()] != null), 'ответ записан в прогресс, готовность дня тоже');
    }
    await page.evaluate(() => { sessionStorage.clear(); }); await page.reload(); await page.waitForTimeout(300);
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

  if (want('learn')) {
    console.log('Обучение: освоение, повторения, следующая тема, «Сегодня», слова:');
    const [ctx, page, errs] = await open(); await signIn(page, 'Мила');
    const tid = await page.evaluate(() => TOPICS.find((t) => !t.calc && t.ch !== 'lg').id);
    await nav(page, '#/t/' + tid);
    ok(await page.isVisible('#swc') && await page.isVisible('.newtip'), 'в задании тихий секундомер и подсказка про перевод слова');
    const openTopic = async (id) => { await page.evaluate((x) => viewPractice(x), id); await page.waitForTimeout(120); };
    const N = await page.evaluate(() => MASTER_N);
    let r, mid; for (let i = 0; i < N; i++) { if (i === N - 1) await page.waitForTimeout(1200); r = await answerRight(page); if (i === N - 2) mid = await page.evaluate((id) => DB.sk[id].m, tid); if (i < N - 1) { await page.evaluate(() => newQuestion()); await page.waitForTimeout(60); } }
    const s1 = await page.evaluate((id) => DB.sk[id], tid);
    ok(N === 7 && mid === 0 && r.ev === 'new' && s1.m === 1 && Math.round((s1.due - Date.now()) / 864e5) >= 2 && Math.round((s1.due - Date.now()) / 864e5) <= 3, 'тема освоена только после 7 верных подряд (после 6 — ещё нет), повторение через 3 дня');
    const nb = await page.evaluate((id) => ({ txt: ($('.nextbox') || {}).textContent || '', href: ($('.nextbox a.btn') || {}).getAttribute ? $('.nextbox a.btn').getAttribute('href') : '', next: (nextTopic(id) || {}).id }), tid);
    ok(/Тема освоена/.test(nb.txt) && (nb.next ? nb.href === '#/t/' + nb.next && /Следующая тема/.test(nb.txt) : nb.href === '#/prog'), 'после освоения — «Следующая тема» по порядку главы (в конце главы — к списку глав)');
    await page.screenshot({ path: path.join(WORK, 'mastered.png'), fullPage: true });
    ok(s1.tm > 0, 'время на задание запоминается');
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
    /* words */
    await openTopic(tid);
    const w = await page.$('.instr .w');
    if (w) {
      const before = await page.evaluate(() => Object.keys(DB.vc).length);
      await w.tap(); await page.waitForTimeout(120);
      ok(await page.isVisible('#wpop') && await page.evaluate((b) => Object.keys(DB.vc).length >= b && dayLog().w >= 1, before), 'нажатие на слово в условии показывает перевод и считает слово');
      await page.screenshot({ path: path.join(WORK, 'word.png') });
      await page.tap('.qname'); await page.waitForTimeout(80);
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
    await st.click('#bCode'); await st.waitForTimeout(300);
    const msg1 = await st.inputValue('#sheet textarea');
    ok(/BRV3\.[A-Za-z0-9_-]+$/.test(msg1) && msg1.length < 4096, 'код готов, сообщение ' + msg1.length + ' знаков');
    await st.click('#cCopy'); await st.waitForTimeout(100);
    ok(await st.evaluate(() => DB.bk.at > 0), 'после копирования напоминание сбрасывается');
    const [ct, tu] = await mk(); await signIn(tu, 'Тимур');
    await nav(tu, '#/me');
    const me = await tu.evaluate(() => ({ code: !!$('#bCode') && !!$('#bPaste'), rows: [...document.querySelectorAll('#app .lrow b')].map((b) => b.textContent) }));
    ok(me.code && !me.rows.some((t) => /План|Значки|Репетитору|Домашн/.test(t)) && me.rows.includes('Печать и PDF'), '«Я»: «Отправить код» и «Вставить код», «Печать и PDF»; плана, значков, «Репетитору» и домашних заданий нет');
    await tu.click('#bPaste'); await tu.fill('#mvCode', 'Вот мой код:\n' + msg1); await tu.click('#mvGo'); await tu.waitForTimeout(300);
    await tu.click('#shYes'); await tu.waitForTimeout(400);
    ok(await tu.evaluate(() => DB.name === 'Мила' && totalTasks() === 12 && profiles().length === 2), 'у репетитора появилась Мила с её прогрессом, Тимур остался');
    await tu.evaluate(() => { window.__brevet.quiet(); for (let i = 0; i < 5; i++) record(TOPICS[5].id, true); });
    const msg2 = await tu.evaluate(() => codeText());
    await nav(st, '#/me'); await st.click('#bPaste'); await st.fill('#mvCode', msg2); await st.click('#mvGo'); await st.waitForTimeout(300);
    ok(await st.isVisible('#rsGo'), 'у ученика код от репетитора узнаётся как его собственный, перед загрузкой — «сейчас / в коде»');
    await st.click('#rsGo'); await st.waitForTimeout(300);
    ok(await st.evaluate(() => totalTasks() === 17 && skOf(TOPICS[5].id).s === 5 && !skOf(TOPICS[5].id).m && profOf(DB.id).pin), 'урок у репетитора добавился (12 + 5; пять верных подряд — ещё не освоено), PIN ученика на месте');
    ok(await st.evaluate(() => snaps(DB.id).length >= 1), 'перед загрузкой сохранилась копия прежнего состояния');
    await tu.evaluate(() => { signOut(); go('#/login'); }); await tu.waitForTimeout(250);
    ok(!(await tu.$('a[href="#/eleves"]')), 'на экране входа нет «Ученики: обзор»');
    await tu.evaluate(() => { openProfile(profiles().find((p) => p.name === 'Мила').id); enterApp(); go('#/'); }); await tu.waitForTimeout(250);
    await nav(st, '#/t/' + firstT);
    await st.evaluate(() => showSolution()); await st.waitForTimeout(150);
    ok(await st.isVisible('#bReport'), 'в разборе есть «Нашёл ошибку в задании? Сообщить»');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));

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
      await nav(tu, '#/me'); await tu.click('#bPaste'); await tu.fill('#mvCode', code); await tu.click('#mvGo'); await tu.waitForTimeout(300); await tu.click('#shYes'); await tu.waitForTimeout(400);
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
    await page.click('[data-sp="run"]'); await page.waitForTimeout(2500);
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
    ok(d.rail === '216px' && d.kbBtn, 'разделы — в боковой колонке, кнопки экранной клавиатуры нет');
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
    for (const scheme of ['light', 'dark']) {
      for (const [w, h] of SIZES) {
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
    /* a new scene each time, never the same twice in a row */
    {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await ctx.newPage(); const seen = [];
      for (let k = 0; k < 14; k++) { await page.goto(url); await page.waitForTimeout(150); seen.push(await page.evaluate(() => document.getElementById('spEx').dataset.scene)); }
      ok(seen.every((s, i) => s && (!i || s !== seen[i - 1])), 'сцена каждый раз другая (не та же, что в прошлый раз): ' + seen.join(' '));
      ok(new Set(seen).size >= 4, 'за 14 запусков — разные сцены (' + new Set(seen).size + ' из 6)');
      await ctx.close();
    }
    /* every sign of a scene appears by its own step (none is there from the start); each arrow brings its terms
       exactly when it lands; arrows one after another; rows top to bottom. Frames of each scene — splash-steps-N-T.png */
    {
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
    /* «Коснитесь, чтобы начать»: not before the 5th second; before — a touch does nothing; after — opens the app at once */
    {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url + '?scene=5'); await page.waitForTimeout(3000);
      const hint = () => page.evaluate(() => { const s = document.getElementById('splash'); return s ? +getComputedStyle(document.getElementById('spTap')).opacity : -1; });
      ok(await hint() === 0, '3 с — надписи «Коснитесь, чтобы начать» нет');
      await page.tap('#splash', { position: { x: 196, y: 600 } }); await page.waitForTimeout(400);
      ok(await page.evaluate(() => !!document.getElementById('splash') && !window.__upd.splashGone()), 'касание до 5-й секунды ничего не делает');
      await page.waitForFunction(() => document.getElementById('splash') && document.getElementById('splash').classList.contains('tap'), null, { timeout: 4000 }).catch(() => {});
      const tAt = await page.evaluate(() => performance.now());
      await page.waitForTimeout(700);
      ok(tAt >= 5000 && await hint() > 0.9, 'надпись появилась на ' + (tAt / 1000).toFixed(1) + ' с (не раньше 5-й)');
      await page.screenshot({ path: path.join(WORK, 'splash-tap.png') });
      const before = await page.evaluate(() => location.hash);
      await page.tap('#splash', { position: { x: 196, y: 600 } });
      await page.waitForTimeout(150);
      ok(await page.evaluate(() => window.__upd.splashGone() && document.getElementById('splash').classList.contains('done')), 'касание — заставка сразу уходит');
      await page.waitForTimeout(700);
      ok(await page.evaluate(() => !document.getElementById('splash')) && await page.evaluate(() => location.hash) === before, 'приложение открыто, касание не нажало ничего под заставкой');
      ok(await page.evaluate(() => performance.now()) < 9000, 'и раньше 10 секунд');
      ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
      await ctx.close();
    }
    /* with motion: steps by time, 10 seconds, then the app */
    {
      const ctx = await browser.newContext({ splash: true, viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(url + '?scene=1');
      await page.waitForTimeout(1500);
      const early = await page.evaluate(() => ({ anims: document.getAnimations().length, title: +getComputedStyle(document.getElementById('spTitle')).opacity }));
      ok(early.anims > 5 && early.title < 0.5, 'анимация идёт, название ещё не показано');
      await page.screenshot({ path: path.join(WORK, 'splash-anim-1.5s.png') });
      await page.waitForTimeout(7300);
      ok(await page.evaluate(() => !!document.getElementById('splash') && !window.__upd.splashGone()), '8,8 с — заставка ещё на экране');
      ok(await page.evaluate(() => +getComputedStyle(document.getElementById('spTitle')).opacity > 0.9), 'к концу — название приложения на экране');
      await page.screenshot({ path: path.join(WORK, 'splash-anim-8.8s.png') });
      await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 7000 }).catch(() => {});
      const t = await page.evaluate(() => performance.now());
      ok(await page.evaluate(() => !document.getElementById('splash') && window.__upd.splashGone()), 'заставка ушла (' + (t / 1000).toFixed(1) + ' с)');
      ok(t >= 10000 && t < 13000, 'держится 10 секунд, не дольше нужного');
      ok(await page.evaluate(() => document.querySelector('#app').children.length > 0), 'под ней загрузился первый экран');
      ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
      await ctx.close();
    }
  }

  if (want('upd')) {
    console.log('Самообновление:');
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    put('2026-01-01·aaaaaaaa');
    await page.goto(url); await page.waitForTimeout(300); await signIn(page, 'Ника');
    await page.goto(url + '#/t/' + firstT); await page.waitForTimeout(2200);
    ok(await page.evaluate(() => window.__upd.on && window.__upd.found === null), 'та же сборка — ничего не происходит');
    put('2026-01-02·bbbbbbbb');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.evaluate(() => window.__upd.check());
    await page.waitForFunction(() => window.__upd && window.__upd.build === '2026-01-02·bbbbbbbb', null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-02·bbbbbbbb', 'новая сборка, ученик свободен — обновилось само');
    ok(!/[?&]v=/.test(page.url()), 'адрес после обновления чистый');
    ok(await page.evaluate(() => !!(DB && DB.name === 'Ника')), 'после обновления ученик на месте');
    await page.goto(url + '#/t/' + firstT); await page.waitForTimeout(300);
    const inp = await page.$('#f0');
    if (inp) { await page.click('#f0'); await page.fill('#f0', '7'); }
    put('2026-01-03·cccccccc');
    await page.evaluate(() => window.__upd.check()); await page.waitForTimeout(600);
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-02·bbbbbbbb', 'ученик отвечает — не перезагрузилось');
    ok(await page.isVisible('#updbar'), 'показана плашка «Обновить»');
    await page.screenshot({ path: path.join(WORK, 'updbar.png') });
    await page.click('#updbar [data-upd="go"]');
    await page.waitForFunction(() => window.__upd && window.__upd.build === '2026-01-03·cccccccc', null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-03·cccccccc', 'кнопка «Обновить» — обновилось');
    await page.evaluate(() => { window.__brevet.newExam('p1'); window.__brevet.go('#/exam/run'); }); await page.waitForTimeout(300);
    put('2026-01-04·dddddddd');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.evaluate(() => window.__upd.check()); await page.waitForTimeout(600);
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-03·cccccccc' && await page.isVisible('#updbar'), 'идёт пробник — не перезагрузилось, плашка');
    await ctx.close();
  }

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
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(fails ? `\nНе прошло: ${fails}` : '\nВсё прошло. Скриншоты — в .work/check/');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
