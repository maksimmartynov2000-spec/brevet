// Разделы проверки, которые запускает tools/check.js: файлы и номер версии, старые сохранения, обновление в фоне,
// возврат на тот же экран, переход с версии 5, облако. Отдельно: node tools/check.js --only=files,saves,upd,screens,from5,cloud
// К настоящему серверу облака не обращаемся: вместо него tests/fake-sync.js, коды вымышленные.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { fakeSync } = require('../tests/fake-sync');

const ROOT = path.resolve(__dirname, '..');
const V5 = '2addb0e';                      /* последняя версия с прежним самообновлением (PR 15) */
const NOT_SITE = [/^(src|tests|tools|docs|\.claude|\.github)\//, /^\./, /\.md$/, /^sw\.js$/, /^LICENSE/];      /* не файлы сайта */
const RX_META = /(<meta name="app-build" content=")([^"]*)/, RX_BUILD = /^(const BUILD = ')([^']*)/m, RX_FILES = /^const FILES = \[([\s\S]*?)\];$/m, RX_VER = /<meta name="app-version" content="([^"]*)">/;
const SW = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const FILES = [...((SW.match(RX_FILES) || [])[1] || '').matchAll(/(['"])(.+?)\1/g)].map((m) => m[2]);
const SAVES = JSON.parse(fs.readFileSync(path.join(__dirname, 'saves.json'), 'utf8'));
const TYPES = { js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
const V = (n) => '2026-01-' + String(n).padStart(2, '0') + '·' + String(n).padStart(8, '0');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const git = (...a) => { try { return execFileSync('git', ['-c', 'core.quotePath=false', ...a], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).trimEnd(); } catch (e) { return null; } };

/* сайт в памяти: приложения — в папках, как на github.io; браузеру разрешено держать файл 10 минут, как у GitHub Pages */
async function newSite(PAGE) {
  const files = new Map(), T = { files, down: false, slow: 0, fresh: '' };      /* slow — на сколько мс задерживать то, что качает sw.js; fresh — папка, которую браузеру хранить нельзя */
  T.putPage = (app, n) => files.set(app, PAGE.replace(RX_META, (_, a) => a + V(n)));
  T.putSw = (app, n, more = []) => files.set(app + 'sw.js', SW.replace(RX_BUILD, (_, a) => a + V(n)).replace(RX_FILES, () => 'const FILES = ' + JSON.stringify([...FILES, ...more]) + ';'));
  T.put = (app, n, more) => { for (const f of FILES) if (f !== './') files.set(app + f, fs.readFileSync(path.join(ROOT, f))); T.putPage(app, n); T.putSw(app, n, more); };
  const server = http.createServer(async (req, res) => {
    if (T.slow && req.url.includes('?v=')) await new Promise((r) => setTimeout(r, T.slow));
    if (T.down) return void req.socket.destroy();
    const p = decodeURIComponent(req.url.split('?')[0]).replace(/\/index\.html$/, '/');
    if (!files.has(p)) { res.writeHead(404); return void res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] || 'text/html; charset=utf-8', 'Cache-Control': T.fresh && p.startsWith(T.fresh) ? 'no-store' : 'max-age=600' }); res.end(files.get(p));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  T.origin = 'http://127.0.0.1:' + server.address().port;
  T.close = () => { server.closeAllConnections(); server.close(); };
  T.put('/', 1); return T;
}
const till = (page, k, v) => page.waitForFunction(([a, b]) => window.__upd && window.__upd[a] === b, [k, v], { timeout: 12000 }).then(() => true, () => false);
const check = (page) => page.evaluate(() => window.__upd.check()).catch(() => {});
const build = (page) => page.evaluate(() => window.__upd.build);
const same = (page) => page.evaluate(() => window.__same === true);
const caches_ = (page) => page.evaluate(async () => (await caches.keys()).sort());
const setVis = (page, state) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { get: () => s, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, state).catch(() => {});      /* страница могла уже уйти на новую версию */
const vis = async (page, state) => { await setVis(page, state); await page.waitForTimeout(700); };
const controlled = async (page) => { await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(200); await page.evaluate(() => { window.__same = true; }); };
/* установка новой версии кончилась (удачно или нет) */
const rested = async (page) => { await page.waitForTimeout(500); await page.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !r.installing && !r.waiting; }, null, { timeout: 15000, polling: 200 }).catch(() => {}); await page.waitForTimeout(300); };
const PHONE = { viewport: { width: 393, height: 852 }, hasTouch: true, reducedMotion: 'reduce' };
const watch = (page, errs) => page.on('pageerror', (e) => errs.push(String(e)));
const signIn = (page, name, pin) => page.evaluate(async ([n, p]) => { await createProfile(n, p); document.documentElement.classList.remove('nologin'); window.__brevet.quiet(); }, [name, pin || null]);
/* верный ответ на задание экрана */
const fill = () => fieldsOf(P.it.ans).forEach((f, i) => { const sp = f.spec; P.vals['f' + i] = sp.k === 'mcq' ? String(sp.c) : sp.k === 'order' ? sp.items.map((_, k) => k).join(',') : window.__brevet.keyInput(sp); });

async function files({ ok, PAGE }) {
  console.log('Файлы и версия:');
  const repo = (git('ls-files', '-co', '--exclude-standard', '-z') || '').split('\0').filter((f) => f && fs.existsSync(path.join(ROOT, f)) && !NOT_SITE.some((rx) => rx.test(f)));
  const lost = repo.filter((f) => !FILES.includes(f === 'index.html' ? './' : f)), extra = FILES.filter((f) => f !== './' && !repo.includes(f));
  ok(!lost.length && !extra.length, 'список FILES в sw.js — ровно файлы сайта' + (lost.length ? '; нет: ' + lost.join(', ') : '') + (extra.length ? '; лишние: ' + extra.join(', ') : ''));
  const mark = (PAGE.match(RX_META) || [])[2], raw = (PAGE.match(RX_VER) || [])[1], ver = Number(raw) || 0;
  ok(mark && mark === (SW.match(RX_BUILD) || [])[2], 'метка в index.html и sw.js одна и та же (' + mark + ')');
  ok(PAGE.slice(0, 4096).includes('name="app-build"'), 'метка — в первых 4 КБ страницы (так её ищут версии до 16-й)');
  ok(/^[1-9]\d*$/.test(raw || ''), 'номер версии — целое число (' + raw + ')');
  const base = git('merge-base', 'origin/main', 'HEAD'); if (!base) return console.log('  – версия: сравнить с main не с чем (нет origin/main)');
  const verOf = (h) => Number(((h || '').match(RX_VER) || [])[1]) || 0;
  const bare = (t) => (t || '').replace(RX_META, '$1').replace(RX_BUILD, '$1').replace(/<meta name="app-version"[^>]*>\n?/, '').trimEnd();
  const now = (f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '');
  const names = (git('diff', '--name-only', base) || '').split('\n').concat(repo.filter((f) => git('cat-file', '-e', base + ':' + f) === null));
  const changed = names.some((f) => (f === 'index.html' || f === 'sw.js' ? bare(git('show', base + ':' + f)) !== bare(now(f)) : f && !NOT_SITE.some((rx) => rx.test(f))));
  const main = verOf(git('show', 'origin/main:index.html')), was = verOf(git('show', base + ':index.html'));
  if (!main) ok(ver === 16, 'в main номера ещё нет — первый номер 16');
  else if (!changed) ok(ver === was, 'приложение не менялось — номер прежний (' + was + ')');
  else ok(ver === main + 1, 'приложение изменилось — номер на 1 больше, чем в main (' + main + ' → ' + (main + 1) + ')');
}

/* прогресс, записанный прежними версиями (tools/saves.json), открывается целиком */
async function saves({ ok, browser, PAGE }) {
  console.log('Старые сохранения:');
  const T = await newSite(PAGE);
  await Promise.all(SAVES.map(async (s) => {
    const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, PHONE)), bad = [];
    await ctx.route(/workers\.dev/, (r) => r.abort());
    /* ключи — как в приложении: поменяются они там — прогресс у людей пропадёт, и проверка это покажет */
    await ctx.addInitScript((d) => { if (!localStorage.length) for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, s['данные']);
    const page = await ctx.newPage(); watch(page, bad);
    await page.goto(T.origin + '/'); await page.waitForTimeout(300);
    const diff = await page.evaluate(async (was) => {
      const out = [], sort = (o) => JSON.stringify(o, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
      for (const p of was['brevet:profiles']) {
        const a = was['brevet:db:' + p.id]; if (!DB || DB.id !== p.id) openProfile(p.id);
        if (!DB || DB.id !== p.id) { out.push(p.name + ' не открылся'); continue; }
        save(); const b = JSON.parse(localStorage.getItem('brevet:db:' + p.id));
        if (sort(JSON.parse(localStorage.getItem('brevet:profiles')).find((x) => x.id === p.id).pin) !== sort(p.pin)) out.push('PIN');
        for (const k of ['name', 'created', 'pb', 'days', 'log', 'exams', 'cur', 'ls', 'vc', 'pinAsk']) if (k in a && sort(a[k]) !== sort(b[k])) out.push(p.name + '.' + k);
        for (const t in a.sk) { const x = a.sk[t], y = b.sk[t] || {}; if (['a', 'c', 's', 't', 'r'].some((k) => x[k] !== y[k]) || (a.v === 3 ? x.m !== y.m : y.m !== (x.s >= 7 ? 1 : 0))) out.push(p.name + '.' + t); }
        if (a.v < 3 && snaps(p.id).filter((x) => x.db.v === a.v && /^перед обновлением/.test(x.why)).length !== 1) out.push('нет копии прежнего прогресса');
      }
      for (const k in was) if (/^brevet:lab:/.test(k) && sort(was[k]) !== sort(JSON.parse(localStorage.getItem(k)))) out.push('песочница');
      const cl = Object.keys(was).find((k) => /^brevet:cloud:/.test(k)); if (cl) { const c = cloudOf(cl.slice(13)); if (!c || c.code !== was[cl].code || c.dev !== was[cl].dev || !c.dirty) out.push('подключение к облаку'); }
      return out;
    }, s['данные']).catch((e) => [String(e)]);
    bad.push(...diff); ok(!bad.length, s['что'] + (bad.length ? ' — ' + bad.join('; ') : ''));
    await ctx.close();
  }));
  T.close();
}

/* само обновление: занятость и экран подменяем */
async function upd({ ok, browser, PAGE }) {
  console.log('Обновление в фоне:');
  const T = await newSite(PAGE), ctx = await browser.newContext(PHONE), errs = [];
  await ctx.addInitScript(() => {
    window.__busy = false; window.__screen = { tab: 1 }; window.__restored = null;
    const fix = (k, v) => Object.defineProperty(window, k, { get: () => v, set() {} });
    fix('appBusy', () => window.__busy); fix('appScreen', { save: () => window.__screen, restore: (s) => { window.__restored = s; } });
    new MutationObserver((_, o) => { if (!document.body) return; window.__early = window.appUpdated; document.body.style.minHeight = '4000px'; o.disconnect(); }).observe(document, { childList: true, subtree: true });
  });
  const open = async (addr) => { const page = await ctx.newPage(); watch(page, errs); await page.goto(T.origin + addr); await controlled(page); return page; };
  const updated = async (page, v) => eq(await page.evaluate(() => [window.__early, window.appUpdated]), [v, v]);      /* и до первого экрана, и потом */
  T.put('/one/', 1); let page = await open('/one/?class=3#/me');
  ok(eq([await page.evaluate(() => window.__upd.on), await page.evaluate(() => window.__upd.found), await caches_(page)], [true, '', ['app:/one/:' + V(1)]]) && await updated(page, false), 'первый запуск: копия на устройстве, обычный запуск');
  await vis(page, 'hidden'); await vis(page, 'visible'); ok(await same(page), 'та же версия — свернули и вернулись, ничего не происходит');
  await page.evaluate(() => { window.scrollTo(0, 777); window.__screen = { tab: 3 }; });
  T.put('/one/', 2); await check(page); ok(await till(page, 'found', V(2)), 'новая версия скачалась');
  await page.waitForTimeout(400); ok(await same(page) && !(await page.$('#updbar')) && await page.evaluate(() => !document.querySelector('#toast.on, #toast.show')), 'на экране ничего: ни плашки, ни перезагрузки');
  await vis(page, 'hidden');
  ok(await till(page, 'build', V(2)), 'свернули — включилась'); await page.waitForTimeout(300);
  ok(eq(await page.evaluate(() => [Math.round(scrollY), window.__restored]), [777, { tab: 3 }]), 'прокрутка и свой экран вернулись');
  ok(await updated(page, true) && page.url() === T.origin + '/one/?class=3#/me' && eq(await caches_(page), ['app:/one/:' + V(2)]), 'признак обновления готов до первого экрана, адрес прежний, старая копия удалена');
  await page.reload(); await page.waitForTimeout(200); ok(await updated(page, false), 'перезагрузили — обычный запуск');
  await page.evaluate(() => { window.__same = true; const t = document.createElement('textarea'); document.body.prepend(t); t.focus(); });
  T.put('/one/', 3); await check(page); await till(page, 'found', V(3)); await vis(page, 'hidden'); ok(await same(page), 'курсор в поле ввода — ждёт');
  await vis(page, 'visible'); await page.evaluate(() => { document.activeElement.blur(); window.__busy = true; }); await vis(page, 'hidden'); ok(await same(page), 'ученик занят — ждёт');
  await vis(page, 'visible'); await page.evaluate(() => { window.__busy = false; }); await page.waitForTimeout(300); ok(await same(page), 'освободился, но приложение на экране — не перезагружается');
  await vis(page, 'hidden'); ok(await till(page, 'build', V(3)), 'свернули свободным — обновилось');
  T.put('/one/', 4); await check(page); await till(page, 'found', V(4)); await page.close(); page = await open('/one/');
  ok(await till(page, 'build', V(4)) && await updated(page, false), 'закрыли и открыли заново — сразу новая версия');
  T.putSw('/one/', 5); await check(page); await rested(page);
  ok(eq([await page.evaluate(() => window.__upd.found), await caches_(page)], ['', ['app:/one/:' + V(4)]]), 'метки файлов не совпали — работает прежняя');
  T.put('/one/', 5, ['img/проба 1.txt']); await check(page); await rested(page); ok(eq(await caches_(page), ['app:/one/:' + V(4)]), 'один файл не скачался — работает прежняя');
  T.files.set('/one/img/проба 1.txt', 'x'); await check(page); ok(await till(page, 'found', V(5)), 'всё на месте — принята'); await vis(page, 'hidden'); ok(await till(page, 'build', V(5)), 'и включилась');
  /* соседнее приложение на том же адресе */
  T.put('/one-2/', 1); const two = await open('/one-2/'); await page.evaluate(() => Promise.all([caches.open('чужая'), caches.open('neg-v1')]));
  T.put('/one/', 6); await check(page); await till(page, 'found', V(6)); await vis(page, 'hidden'); await till(page, 'build', V(6));
  ok(eq(await caches_(page), ['app:/one-2/:' + V(1), 'app:/one/:' + V(6), 'neg-v1', 'чужая'].sort()) && await same(two), 'копии других приложений целы');
  /* копию на устройстве стёрли (repair в sw.js, из pages-template) */
  T.fresh = '/fix/'; T.put('/fix/', 1); let fix = await open('/fix/');
  const FIX = 'app:/fix/:' + V(1), all = FILES.map((f) => '/fix/' + f.replace('./', '')).sort(), lose = FILES.find((f) => f !== './');
  const inCopy = (p) => p.evaluate(async (n) => (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname).sort(), FIX);
  const filled = async (p) => { for (let i = 0; i < 40; i++) { if (eq(await inCopy(p), all)) return true; await p.waitForTimeout(200); } return false; };
  const reopen = async () => { await fix.close(); fix = await open('/fix/'); };
  const foreign = async () => (await caches_(fix)).filter((k) => !k.startsWith('app:/fix/')), before = await foreign(), net = async (on) => { T.down = !on; await ctx.setOffline(!on); };
  await fix.evaluate((n) => caches.delete(n), FIX); T.slow = 1500; await reopen();
  ok(await build(fix) === V(1) && eq(await inCopy(fix), []), 'копию стёрли, открыли с интернетом — приложение на экране раньше, чем докачалась копия');
  ok(await filled(fix) && await same(fix) && eq(await foreign(), before), 'копия докачалась сама, без перезагрузки; чужие целы'); T.slow = 0;
  await fix.close(); await net(false); fix = await ctx.newPage(); ok(await fix.goto(T.origin + '/fix/').then(() => true, () => false) && await build(fix) === V(1), 'и снова открывается без интернета');
  await net(true); await reopen(); await fix.evaluate(async ([n, f]) => (await caches.open(n)).delete(f), [FIX, lose]); await reopen(); ok(await filled(fix), 'пропал один файл — вернулся');
  await fix.evaluate(async ([n, f]) => (await caches.open(n)).delete(f), [FIX, lose]); T.putPage('/fix/', 2); await reopen(); await fix.waitForTimeout(1000);
  ok(await build(fix) === V(1) && eq(await inCopy(fix), all.filter((f) => f !== '/fix/' + lose)), 'на сайте уже другая версия — её файлы в копию не попадают');
  T.put('/fix/', 2); await check(fix); await till(fix, 'found', V(2)); await vis(fix, 'hidden'); ok(await till(fix, 'build', V(2)), 'выкладка закончилась — обновилось как обычно'); await fix.close();
  await page.close(); await two.close(); T.down = true; await ctx.setOffline(true);
  for (const a of ['/one/', '/one/index.html', '/one-2/?class=7']) { const p = await ctx.newPage(); watch(p, errs); await p.goto(T.origin + a).catch(() => {}); ok(await till(p, 'build', a.startsWith('/one-2') ? V(1) : V(6)), 'без интернета открывается: ' + a); await p.close(); }
  ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; ')); await ctx.close(); T.close();
}

/* в самом приложении: каждый экран возвращается таким же, занятого ученика не трогаем */
async function screens({ ok, browser, PAGE }) {
  console.log('Обновление: тот же экран:');
  const T = await newSite(PAGE), errs = []; let n = 1;
  const ctx = await browser.newContext(PHONE), page = await ctx.newPage(); watch(page, errs);
  await page.goto(T.origin + '/'); await controlled(page); await signIn(page, 'Ника');
  const ids = await page.evaluate(() => {
    const now = Date.now(), t = TOPICS.filter((x) => !x.inter.length);
    t.slice(0, 5).forEach((x, i) => { DB.sk[x.id] = { a: 9, c: 8, s: 7, m: 1, t: now - 5 * 864e5, r: '11111111', md: now - 5 * 864e5, rv: 0, due: now - 1000 * i }; });
    LEXI.filter((e) => e.k === 0).slice(0, 5).forEach((e) => { DB.vc[lexLemma(e)] = { n: 1, t: now, s: 0, due: now - 1000 }; });
    save();
    const num = TOPICS.find((x) => { try { return x.gen(mkRng(3), 0).ans.k === 'num'; } catch (e) { return false; } }) || t[0];
    const tb = TOPICS.find((x) => x.ch === 'tb'), g = TOPICS.find((x) => x.ch === 'ge');
    return { num: num.id, tb: tb.id, ge: g.id, pb: PROBLEMS[0].id, ch: CHAPTERS[0].id, lc: LECONS[0].id };
  });
  const go = async (h) => { await page.goto(T.origin + '/' + h); await page.waitForTimeout(250); };
  const look = () => page.evaluate(() => { const c = document.getElementById('app').cloneNode(true); c.querySelectorAll('input').forEach((i) => i.removeAttribute('value')); return [document.documentElement.classList.contains('tr'), document.getElementById('appbar').textContent, c.innerHTML, [...document.querySelectorAll('#app input')].map((i) => i.value).join('|')]; });
  const next = async (what, more) => {
    const a = await look(), y = await page.evaluate(() => Math.round(scrollY));
    T.put('/', ++n); await check(page); await till(page, 'found', V(n)); await setVis(page, 'hidden');
    const done = await till(page, 'build', V(n)); await page.waitForTimeout(500);
    const b = await look(), y2 = await page.evaluate(() => Math.round(scrollY)), quiet = await page.evaluate(() => !document.getElementById('splash') && window.__upd.splashGone());
    const diff = a.findIndex((x, i) => x !== b[i]);
    ok(done && diff < 0 && Math.abs(y - y2) < 2 && quiet, what + (y ? ', прокрутка ' + y : '') + (done ? '' : ' — не обновилось') + (diff < 0 ? '' : ' — экран другой (' + diff + ')') + (Math.abs(y - y2) < 2 ? '' : ' — прокрутка ' + y2));
    if (done && diff >= 0 && process.env.DIFF) { let i = 0; while (a[diff][i] === b[diff][i]) i++; console.log(String(a[diff]).slice(i - 80, i + 120), '\n→', String(b[diff]).slice(i - 80, i + 120)); }
    await page.evaluate(() => { window.__same = true; window.__brevet.quiet(); }); if (more) await more();
  };
  const waits = async (what, free, timer) => {
    T.put('/', ++n); await check(page); await till(page, 'found', V(n)); const a = await look();
    await vis(page, 'hidden'); const w = await same(page) && (timer || eq(await look(), a)); await vis(page, 'visible');
    if (free) await free(); await setVis(page, 'hidden'); const d = await till(page, 'build', V(n)); await page.waitForTimeout(300);
    ok(w && d, what + ' — ждёт, потом обновляется' + (w ? '' : ' (не дождалось)') + (d ? '' : ' (потом не обновилось)')); await page.evaluate(() => { window.__same = true; window.__brevet.quiet(); });
  };
  await go('#/'); await next('«Сегодня»');
  await go('#/prog'); await page.evaluate(() => scrollTo(0, 300)); await next('«Программа»');
  await page.fill('#pq', 'thal'); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(100); await next('поиск в «Программе»');
  await go('#/ch/' + ids.ch); await page.evaluate(() => scrollTo(0, 200)); await next('глава');
  await go('#/t/' + ids.num);
  await next('задание без ответа', async () => { await page.evaluate(fill); await page.evaluate(() => { P.__n = DB.sk[P.id] ? DB.sk[P.id].a : 0; checkPractice(); }); await page.waitForTimeout(200); ok(await page.evaluate(() => P.ok && DB.sk[P.id].a === P.__n + 1), 'на то же задание можно ответить'); });
  await next('задание с ответом', async () => ok(await page.evaluate(() => P.done && DB.sk[P.id].a === P.__n + 1 || (P.done && P.__n === undefined)), 'ответ не засчитан дважды'));
  await go('#/t/' + ids.ge); await page.evaluate(() => { setTr(true); }); await next('геометрия с «Переводом»');
  await go('#/me'); await go('#/t/' + ids.ge); const sb = await page.$('#bSol'); if (sb) { await sb.click(); await page.waitForTimeout(200); } ok(!!sb, 'кнопка «Решение» на месте'); await next('решение по шагам');
  await go('#/t/' + ids.tb); await page.evaluate((id) => { const t = TP(id), vi = [...Array(t.variants).keys()].find((v) => !t.inter.includes(v)); P = { mode: id, id, n: 0 }; startItem(t.gen(mkRng(5), vi), vi, 5); }, ids.tb); await page.waitForTimeout(200); await next('таблица');
  await go('#/pb/' + ids.pb); await page.evaluate(() => scrollTo(0, 250)); await next('задача Partie 2');
  await go('#/me'); await page.click('#bReady'); await next('«Я» с готовностью');
  await go('#/settings'); await page.evaluate(() => scrollTo(0, 200));
  ok(new RegExp('Версия 1[6-9]|Версия [2-9]\\d').test(await page.textContent('#app')) && !/·[0-9a-f]{8}/.test(await page.textContent('#app')), 'в «Настройках» — «Версия» целым числом'); await next('«Настройки»');
  for (const [h, w] of [['#/mots', '«Мои слова»'], ['#/mots/rev', 'повторение слов'], ['#/officiel', '«Автоматизмы»'], ['#/exam', '«Пробники»'], ['#/pr', 'печать'], ['#/fiche/' + ids.num, 'шпаргалка']]) { await go(h); if (h === '#/officiel') await page.evaluate(() => { if (VIEW.tr) setTr(true); }); await next(w); }
  /* занят */
  await go('#/t/' + ids.num); await page.evaluate(() => { P.vals.f0 = '7'; const i = document.getElementById('f0'); if (i) { i.value = '7'; i.blur(); } });
  await waits('начатый ответ', () => page.evaluate(() => { P.vals = {}; const i = document.getElementById('f0'); if (i) i.value = ''; }));
  await go('#/settings'); await page.click('#stPin'); await waits('открытое окно', () => page.evaluate(() => closeSheet()));
  await go('#/me'); await page.click('#clEdit'); await page.fill('#clCode', 'ABCD'); await page.evaluate(() => document.activeElement.blur());
  await waits('ввод личного кода', () => page.click('#clNo'));
  await page.evaluate(() => { newExam('p1'); }); await go('#/exam/run'); await page.evaluate(() => document.activeElement.blur());
  await waits('пробник', () => page.goto(T.origin + '/#/'), true);
  ok(await page.evaluate(() => !!DB.cur), 'пробник после обновления можно продолжить'); await page.evaluate(() => { DB.cur = null; save(); });
  await go('#/lc/' + ids.lc); if (await page.evaluate(() => /lc|lecon/.test(location.hash) && !!window.appBusy())) await waits('урок', () => page.goto(T.origin + '/#/')); else ok(false, 'урок открыт и занимает ученика (' + await page.evaluate(() => location.hash) + ')');
  /* экран, которого новая версия не знает */
  await go('#/t/' + ids.num);
  const odd = await page.evaluate(() => { const out = [], who = DB.id, hash = location.hash; for (const s of [null, 5, {}, { who, hash, p: 5 }, { who, hash, p: { id: 'нет', seed: 1, vi: 0, vals: {}, mode: P.mode } }, { who, hash, p: { id: P.id, seed: 1, vi: 99, vals: {}, mode: P.mode } }, { who, hash, q: { id: 'нет', st: [] }, rev: {}, prb: {}, open: 7 }, { who: 'другой', hash }]) { try { window.appScreen.restore(s); if (!P.it || !document.querySelector('#app').children.length) out.push('пусто'); } catch (e) { out.push(String(e)); } } return out; });
  ok(!odd.length, 'незнакомый экран пропускается ' + odd.join('; '));
  /* настоящая заставка: обновление ждёт её и после него её нет */
  await page.close(); const c2 = await browser.newContext({ splash: true, viewport: PHONE.viewport }), p2 = await c2.newPage(); watch(p2, errs);
  T.put('/', ++n); await p2.goto(T.origin + '/'); await controlled(p2); T.put('/', ++n); await check(p2); await till(p2, 'found', V(n)); await vis(p2, 'hidden');
  ok(await p2.evaluate(() => window.__same && window.__upd.busy()), 'идёт заставка — ждёт'); await vis(p2, 'visible');
  await p2.waitForFunction(() => window.__upd.splashGone(), null, { timeout: 9000 }); await p2.evaluate(() => localStorage.removeItem('brevet:splashday')); await setVis(p2, 'hidden');
  ok(await till(p2, 'build', V(n)) && await p2.evaluate(() => !document.getElementById('splash') || getComputedStyle(document.getElementById('splash')).display === 'none'), 'после обновления заставки нет');
  ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; ')); await c2.close(); await ctx.close(); T.close();
}

/* у учеников стоит версия 5 с прежним самообновлением */
async function from5({ ok, browser, PAGE }) {
  console.log('Переход с версии 5:');
  const page5 = git('show', V5 + ':index.html'), sw5 = git('show', V5 + ':sw.js'); if (!page5 || !sw5) return ok(false, 'в истории нет коммита ' + V5 + ': нужна полная история, git fetch --unshallow');
  const T = await newSite(PAGE), errs = [], D = SAVES[2]['данные']; T.files.set('/', page5); T.files.set('/sw.js', sw5);
  const ctx = await browser.newContext(PHONE); await ctx.addInitScript((d) => { if (!localStorage.getItem('brevet:profiles')) for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, D);
  let page = await ctx.newPage(); watch(page, errs);
  await page.goto(T.origin + '/'); await page.evaluate(() => navigator.serviceWorker.register('sw.js')); await controlled(page); await page.reload(); await page.waitForTimeout(400);
  const old = (await caches_(page)).filter((k) => /^brevet-v/.test(k)); ok(old.length === 1, 'стоит версия 5, её копия: ' + old);
  T.put('/', 2); await page.evaluate(() => window.__upd.check(true)).catch(() => {});
  ok(await till(page, 'build', V(2)), 'версия 5 сама перешла на новую'); await controlled(page);
  for (let i = 0; i < 40 && (await caches_(page)).some((k) => /^brevet-v/.test(k)); i++) await page.waitForTimeout(400);
  ok(eq(await caches_(page), ['app:/:' + V(2)]) && !/[?&]v=/.test(page.url()), 'прежняя копия убрана, адрес чистый');
  ok(await page.evaluate((d) => d['brevet:profiles'].every((p) => { const a = d['brevet:db:' + p.id], b = JSON.parse(localStorage.getItem('brevet:db:' + p.id)); return Object.keys(a.sk).every((t) => b.sk[t].a === a.sk[t].a && b.sk[t].s === a.sk[t].s) && JSON.stringify(a.cur) === JSON.stringify(b.cur); }), D), 'прогресс обоих учеников и начатый пробник целы');
  T.put('/', 3); await check(page); await till(page, 'found', V(3)); await setVis(page, 'hidden'); ok(await till(page, 'build', V(3)), 'дальше обновляется уже в фоне');
  await page.close(); T.down = true; await ctx.setOffline(true); page = await ctx.newPage(); await page.goto(T.origin + '/').catch(() => {});
  ok(await till(page, 'build', V(3)) && await page.evaluate(() => DB && DB.name === 'Аня'), 'без интернета открывается, ученик на месте'); ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
  await ctx.close(); T.close();
}

/* облако глазами ученика: два устройства */
async function cloud({ ok, browser, PAGE, WORK, textSizes }) {
  console.log('Облако:');
  const CODE = 'ABCD2345', CODE2 = 'EFGH6789', S = fakeSync([CODE, CODE2]), T = await newSite(PAGE), sent = [], errs = []; let net = true;
  const device = async (o) => {
    const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block', reducedMotion: 'reduce' }, o));
    await ctx.route(/workers\.dev/, async (route) => { if (!net) return route.abort(); const text = route.request().postData(); sent.push(text); const r = S.handle(text); await route.fulfill({ status: r.status, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', body: JSON.stringify(r.json) }).catch(() => {}); });
    const p = await ctx.newPage(); watch(p, errs); await p.goto(T.origin + '/'); await p.waitForTimeout(250); return p;
  };
  const nav = async (p, h) => { await p.goto(T.origin + '/' + h); await p.waitForTimeout(200); };
  const solve = (p, i, k) => p.evaluate(([i, k]) => { window.__brevet.quiet(); for (let j = 0; j < k; j++) record(TOPICS[i].id, true, { sec: 20 }); }, [i, k]);
  const n = (p) => p.evaluate(() => totalTasks()), saved = (p) => p.waitForFunction(() => { const c = cloudOf(DB.id); return c && c.at && !c.dirty && !c.err; }, null, { timeout: 9000 }).then(() => true, () => false);
  const look = async (p, name, sel) => {
    if (sel) await p.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(150);
    const w = await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('#app button, #app .btn, #sheet button')].filter((b) => b.offsetParent && b.offsetHeight < 43.5).map((b) => b.id || b.textContent)]), small = await textSizes(p);
    ok(w[0] && !w[1].length && !small.length, 'вид: ' + name + (w[0] ? '' : ' — шире экрана') + (w[1].length ? ' — низкие кнопки: ' + w[1].join(', ') : '') + (small.length ? ' — мелко: ' + small.join(', ') : '')); await p.screenshot({ path: path.join(WORK, 'cloud-' + name.replace(/\s+/g, '-') + '.png') });
  };
  const link = async (p, code) => { if (!await p.$('#clCode')) await p.click('#clEdit'); await p.fill('#clCode', code); await p.press('#clCode', 'Enter'); await p.waitForFunction(() => !CLOUD_UI.busy); await p.waitForTimeout(200); };
  const err = (p) => p.textContent('#clErr').catch(() => '');
  const cards = (p) => p.evaluate(() => { const o = [...document.querySelectorAll('#codes, #cloud, #bSwitch')].map((e) => e.id); return o.join() + ' ' + document.querySelector('#codes h3').textContent; });

  const a = await device({ viewport: { width: 393, height: 852 }, hasTouch: true, deviceScaleFactor: 2 });
  await look(a, 'вход', '#npCode');
  await a.fill('#npName', 'Аня'); await a.click('#npGo'); await a.waitForTimeout(400); ok(await a.evaluate(() => DB && DB.name === 'Аня' && !cloudOf(DB.id)), 'вход без кода — как раньше');
  await solve(a, 0, 6); await solve(a, 1, 40);
  ok(!sent.length, 'без личного кода на сервер ничего не уходит');
  await nav(a, '#/me'); await nav(a, '#/'); ok(!!await a.$('#bCode'), 'без облака на «Сегодня» есть напоминание отправить код');
  await nav(a, '#/me'); ok(await cards(a) === 'codes,cloud,bSwitch Код прогресса', 'без облака «Отправить код» и «Вставить код» на прежнем месте'); await look(a, 'не подключено', '#cloud');
  await link(a, 'ABC'); ok(/8 букв и цифр/.test(await err(a)), 'короткий код — понятная ошибка');
  await link(a, 'ZZZZ9999'); ok(/Такого личного кода нет/.test(await err(a)) && await a.inputValue('#clCode') === 'ZZZZ9999', 'неизвестный код — понятная ошибка, введённое на месте'); await look(a, 'ошибка', '#cloud');
  net = false; await link(a, CODE); ok(/Нет связи/.test(await err(a)) && await a.evaluate(() => !cloudOf(DB.id)), 'нет связи — код не сохранён'); net = true;
  await link(a, ' abcd-2345 '); ok(await saved(a) && await n(a) === 46 && S.users.get(CODE).rev === 1, 'код принят, прогресс ушёл и на месте');
  ok(await cards(a) === 'cloud,bSwitch,codes Запасной код', 'с облаком: внизу «Я» — «Запасной код»'); await a.click('#clShow'); ok(await a.textContent('#clMine') === 'ABCD-2345', 'код можно посмотреть'); await look(a, 'подключено', '#cloud'); await look(a, 'запасной код', '#codes');
  ok(!!await a.$('#codes #bCode') && !!await a.$('#codes #bPaste'), 'там обе кнопки'); await nav(a, '#/'); ok(!await a.$('#bCode'), 'на «Сегодня» напоминания нет');

  const b = await device({ viewport: { width: 834, height: 1194 }, hasTouch: true, colorScheme: 'dark' });
  await b.fill('#npName', 'Аня'); await b.fill('#npPin', '1357'); await b.fill('#npCode', 'ZZZZ9999'); await b.click('#npGo'); await b.waitForTimeout(400);
  ok(await b.isVisible('#npErr') && await b.evaluate(() => !DB && !profiles().length), 'вход с неверным кодом: ошибка, профиль не создан'); await look(b, 'вход ошибка', '#npErr');
  await b.fill('#npCode', CODE); await b.click('#npGo'); await b.waitForFunction(() => !!DB, null, { timeout: 5000 }).catch(() => {}); ok(await saved(b) && await n(b) === 46 && await b.evaluate(() => !!profOf(DB.id).pin && DB.name === 'Аня'), 'вход именем и кодом — прогресс сразу загружен, PIN свой');
  await solve(b, 0, 1); ok(await b.evaluate(() => DB.sk[TOPICS[0].id].m === 1), 'серия продолжилась: 6 + 1 — тема освоена'); await setVis(b, 'hidden'); ok(await saved(b), 'свернули — прогресс отправлен'); await setVis(b, 'visible');
  await nav(b, '#/me'); await look(b, 'планшет тёмная', '#cloud');
  await nav(a, '#/me'); await setVis(a, 'hidden'); await setVis(a, 'visible'); await a.waitForFunction(() => /47/.test(document.querySelector('.pstats b').textContent), null, { timeout: 6000 }).catch(() => {}); ok(await a.textContent('.pstats b') === '47', 'вернулись на первое — «Я» уже показывает новое');
  /* задание на экране ответ сервера не трогает */
  await nav(a, '#/t/' + await a.evaluate(() => TOPICS[2].id)); const q = await a.evaluate(() => document.getElementById('app').innerHTML); await solve(b, 3, 2); await setVis(b, 'hidden'); await saved(b); await setVis(b, 'visible');
  await a.evaluate(() => window.dispatchEvent(new Event('online'))); await a.waitForFunction(() => totalTasks() === 49, null, { timeout: 6000 }).catch(() => {}); ok(await n(a) === 49 && await a.evaluate(() => document.getElementById('app').innerHTML) === q, 'задание на экране не меняется, когда приходит ответ сервера');
  /* без связи */
  net = false; await solve(a, 4, 3); await nav(a, '#/me'); await a.click('#clNow'); await a.waitForFunction(() => !!cloudOf(DB.id).err, null, { timeout: 8000 }).catch(() => {}); ok(/отправится сам/.test(await err(a)) && await n(a) === 52, 'без связи: прогресс на устройстве, об этом сказано'); await look(a, 'без связи', '#cloud');
  await a.reload(); await a.waitForTimeout(300); ok(await n(a) === 52, 'перезагрузка без связи — прогресс на месте'); net = true; await a.evaluate(() => window.dispatchEvent(new Event('online'))); ok(await saved(a) && await n(a) === 52, 'связь появилась — отправилось само');
  /* прогресс и здесь, и на сервере — сначала показать */
  const c = await device({ viewport: { width: 360, height: 640 }, hasTouch: true, deviceScaleFactor: 2 }); await c.fill('#npName', 'Аня'); await c.click('#npGo'); await c.waitForTimeout(300); await solve(c, 6, 5); await nav(c, '#/me'); await look(c, 'маленький телефон', '#cloud');
  await link(c, CODE); const sh = await c.textContent('#sheet').catch(() => ''); ok(/Сейчас/.test(sh) && /В облаке/.test(sh) && /52/.test(sh) && await n(c) === 5 && await c.evaluate(() => !cloudOf(DB.id)), 'прогресс есть и там и там — сначала показано, что изменится, ничего не тронуто'); await look(c, 'что изменится');
  await c.click('#rsNo'); await c.waitForTimeout(200); ok(await n(c) === 5 && await c.evaluate(() => !cloudOf(DB.id)), '«Отмена» — всё как было');
  await link(c, CODE); await c.click('#rsGo'); ok(await saved(c) && await c.evaluate(() => DB.sk[TOPICS[6].id].s === 5 && DB.sk[TOPICS[0].id].m === 1 && snaps(DB.id).some((s) => /облака/.test(s.why))), '«Объединить» — темы обоих на месте, прежний прогресс сохранён копией'); await nav(c, '#/me'); await look(c, 'маленький телефон подключено', '#cloud');
  await c.click('#clEdit'); await look(c, 'маленький телефон ввод', '#cloud');
  /* второй ученик на том же устройстве, отключение */
  await a.evaluate(async () => { await createProfile('Ваня', null); }); await nav(a, '#/me'); await link(a, CODE); ok(/уже у ученика «Аня»/.test(await err(a)), 'тот же код второму ученику нельзя'); await link(a, CODE2); ok(await saved(a) && await n(a) === 0, 'у второго свой код и свой прогресс');
  await nav(a, '#/me'); await a.click('#clOff'); await a.waitForTimeout(100); await a.click('#sheet .btn:not(.ghost)'); await a.waitForTimeout(200); const k = sent.length; await solve(a, 7, 2); await setVis(a, 'hidden'); await a.waitForTimeout(300); await setVis(a, 'visible');
  ok(await a.evaluate(() => !cloudOf(DB.id)) && await n(a) === 2 && !sent.slice(k).some((t) => t.includes(CODE2)), 'отключили — прогресс остался, больше ничего не уходит');
  ok(sent.every((t) => { const o = JSON.parse(t); return Object.keys(o).every((x) => ['code', 'app', 'device', 'rev', 'data'].includes(x)) && !/Аня|Ваня|1357/.test(t); }), 'в запросах только код, приложение, устройство, номер записи и BRV3');
  ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; ')); for (const p of [a, b, c]) await p.context().close(); T.close();
}
module.exports = { files, saves, upd, screens, from5, cloud };
