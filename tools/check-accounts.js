// Облако, три аккаунта, вход и «Я» — глазами ученика (раздел cloud) и переход с настоящей версии 18 (раздел from18).
// Запускает tools/check.js; отдельно — node tools/check.js --only=cloud,from18. Вместо сервера — tests/fake-sync.js, коды вымышленные.
const path = require('path');
const { fakeSync } = require('../tests/fake-sync');
const V18 = '20580b4';                     /* последняя версия без аккаунтов (PR 18) */
const CODE = 'ABCD2345', CODE2 = 'EFGH6789';

module.exports = ({ newSite, till, check, setVis, controlled, watch, git, V }) => {
  /* одно «облако» и сколько угодно устройств. N.net: ok | cut (нет связи) | код ошибки, который отвечает сервер; N.sent — всё, что ушло */
  const world = (browser, T, errs) => {
    const N = { S: fakeSync([CODE, CODE2]), net: 'ok', sent: [], hold: null, ctxs: [] };
    N.context = async (o) => {
      const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block', reducedMotion: 'reduce', viewport: { width: 393, height: 852 }, hasTouch: true }, o)); N.ctxs.push(ctx);
      await ctx.route(/workers\.dev/, async (route) => {
        if (N.hold) await N.hold; if (N.net === 'cut') return route.abort();
        const text = route.request().postData(), H = { 'Access-Control-Allow-Origin': '*' }; N.sent.push(text);
        const r = N.net !== 'ok' ? (N.net === 'html' ? null : { status: 429, json: { ok: 0, error: N.net } }) : N.S.handle(text, /accounts$/.test(route.request().url()));
        await route.fulfill(r ? { status: r.status, headers: H, contentType: 'application/json', body: JSON.stringify(r.json) } : { status: 502, headers: H, contentType: 'text/html', body: '<h1>Bad gateway</h1>' }).catch(() => {});
      });
      return ctx;
    };
    N.open = async (ctx, h) => { const p = await ctx.newPage(); watch(p, errs); await p.goto(T.origin + '/' + (h || '')); await p.waitForTimeout(250); return p; };
    N.device = async (o) => N.open(await N.context(o));
    N.close = async () => { for (const c of N.ctxs) await c.close(); };
    return N;
  };
  const n = (p) => p.evaluate(() => (DB ? totalTasks() : -1)), acc = (p) => p.evaluate(() => (DB ? accOf(DB.id) : -1)), count = (p) => p.evaluate(() => profiles().length);
  const solve = (p, i, k) => p.evaluate(([i, k]) => { window.__brevet.quiet(); for (let j = 0; j < k; j++) record(TOPICS[i].id, true, { sec: 20 }); }, [i, k]);
  const saved = (p) => p.waitForFunction(() => { const c = DB && cloudOf(DB.id); return c && c.at && !c.dirty && !c.err; }, null, { timeout: 9000 }).then(() => true, () => false);
  const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 7000 }).then(() => true, () => false);
  const text = (p, q) => p.evaluate((x) => { const e = document.querySelector(x); return e ? e.textContent : ''; }, q);
  const phone = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 }, pad = { viewport: { width: 834, height: 1194 }, colorScheme: 'dark' };

  async function cloud({ ok, browser, PAGE, WORK, textSizes }) {
    console.log('Облако, аккаунты, вход:');
    const T = await newSite(PAGE), errs = [], N = world(browser, T, errs), S = N.S;
    const nav = async (p, h) => { await p.goto(T.origin + '/' + h); await p.waitForTimeout(200); };
    const look = async (p, name) => {
      await p.waitForTimeout(150);
      const w = await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('#app button, #app .btn, #app .inp, #sheet button')].filter((b) => b.offsetParent && b.offsetHeight < 43.5).map((b) => b.id || b.textContent),
        [...document.querySelectorAll('#app .btn, #sheet .btn, #app .card')].filter((b) => b.offsetParent && b.scrollWidth > b.clientWidth + 1).map((b) => b.id || b.textContent.slice(0, 30))]), small = await textSizes(p);
      ok(w[0] && !w[1].length && !w[2].length && !small.length, 'вид: ' + name + (w[0] ? '' : ' — шире экрана') + (w[1].length ? ' — низкие: ' + w[1].join(', ') : '') + (w[2].length ? ' — не помещается: ' + w[2].join(', ') : '') + (small.length ? ' — мелко: ' + small.join(', ') : ''));
      await p.screenshot({ path: path.join(WORK, 'acc-' + name.replace(/\s+/g, '-') + '.png'), fullPage: true });
    };
    const code = async (p, c) => { await p.fill('#inLogin', c); await p.press('#inLogin', 'Enter'); await until(p, () => !entryWait); await p.waitForTimeout(100); };
    const enter = async (p, name) => { await p.fill('#inName', name); await p.click('#enStart'); await until(p, () => !!DB && !entryMaking); await p.evaluate(() => window.__brevet.quiet()); };
    const swap = async (p, a) => { await nav(p, '#/'); await nav(p, '#/me'); await p.click('#accRows [data-acc="' + a + '"]'); const done = await until(p, (x) => !!DB && accOf(DB.id) === x && !LINKING, a); await p.waitForTimeout(150); return done; };

    /* ---- вход: без кода и все ошибки сервера ---- */
    const a = await N.device(phone); await look(a, '320 вход');
    ok(await text(a, '.enc h3') === 'Введи личный код' && await text(a, '#enGo') === 'Войти' && await text(a, '#enNo') === 'У меня нет кода' && !await a.$('input[inputmode=numeric]'), 'первый запуск: личный код, «Войти», «У меня нет кода»; PIN не предлагают');
    await code(a, 'ABC'); ok(/8 букв и цифр/.test(await text(a, '#enErr')), 'короткий код — понятная ошибка');
    const says = {}; for (const e of ['off', 'code', 'net', 'often', 'devices', 'busy', 'html']) { N.net = e === 'net' ? 'cut' : e; await code(a, CODE); says[e] = await text(a, '#enErr'); if (!says[e] || !await a.isVisible('#enNo') || !await a.isEnabled('#enNo') || await a.inputValue('#inLogin') !== CODE) says[e] = ''; }
    N.net = 'ok'; ok(Object.values(says).every(Boolean) && new Set(Object.values(says)).size >= 6, 'любая ошибка сервера: сказано словами, код на месте, «У меня нет кода» доступно'); await look(a, '320 вход ошибка');
    const vy = await a.evaluate(() => { const t = []; for (const o of [ACC_T, ENTRY_T, ME_T, SET_T, CLOUD_ERR]) for (const k in o) t.push(typeof o[k] === 'function' ? o[k](1, 1, 2) : o[k]); return t.concat(CODE_BAD, cloudErr('?'), linkErr('net'), linkErr('?')).filter((x) => /(?<![а-яё])(вы|вас|вам|вами|ваш[а-яё]*|[а-яё]+(йте|ите|ьте))(?![а-яё])/i.test(x)); });
    ok(!vy.length, 'все фразы про код и аккаунты — на «ты» ' + vy.join('; '));
    let free; N.hold = new Promise((r) => { free = r; }); await a.fill('#inLogin', CODE); await a.click('#enGo'); await a.waitForTimeout(100); await a.click('#enNo'); free(); N.hold = null; await a.waitForTimeout(300);
    ok(await a.isVisible('#inName') && await a.evaluate(() => !ENTRY.code), 'сервер думает — можно войти без кода, поздний ответ ничего не меняет'); await look(a, '320 имя без кода');
    await a.reload(); await a.waitForTimeout(250); ok(await a.isVisible('#inName'), 'закрыли посреди входа — тот же шаг');
    const quiet = N.sent.length; await enter(a, 'Аня'); await solve(a, 0, 6); await solve(a, 1, 4); ok(await n(a) === 10 && N.sent.length === quiet && await a.evaluate(() => LS.get('entry', null) === null), 'вход без кода; на сервер ничего не уходит');
    await nav(a, '#/me'); await look(a, '320 Я без кода'); ok(await a.isVisible('#inCloud') && !await a.$('#bCode') && !await a.$('#accRows'), '«Я» без кода: поле «Личный код», остального нет');

    /* ---- подключение профиля, в котором уже есть прогресс ---- */
    N.net = 'cut'; await a.fill('#inCloud', CODE); await a.click('#clGo'); await until(a, () => !!document.querySelector('#clErr')); ok(/Код не сохранён/.test(await text(a, '#clErr')) && await acc(a) === 0, 'нет связи — код не сохранён'); N.net = 'ok';
    await a.fill('#inCloud', ' abcd-2345 '); await a.click('#clGo'); await until(a, () => !!document.querySelector('#accSheet [data-acc]')); await look(a, '320 выбор аккаунта');
    await a.click('#accSheet [data-acc="2"]'); await until(a, () => !!document.querySelector('[data-go=join]')); ok(/10 заданий/.test(await text(a, '#accSheet')) && await acc(a) === 0, 'прогресс есть — сначала сказано, что будет'); await look(a, '320 подключить');
    await a.click('[data-go=join]'); ok(await saved(a) && await n(a) === 10 && await acc(a) === 2 && await count(a) === 1 && S.users.get(CODE).more[2].rev === 1 && !S.users.get(CODE).data, 'тот же профиль стал аккаунтом «Домашка», прогресс ушёл только туда');
    await nav(a, '#/me'); await until(a, () => /Пока пусто/.test(document.querySelector('#accRows').textContent)); await look(a, '320 Я аккаунты'); ok(await text(a, '#cloudLine') === await a.evaluate(() => ME_T.saved), 'одна строка об облаке: «Сохранено…»');
    await nav(a, '#/'); ok(await text(a, '.hello .pill') === 'Домашка' && !await a.$('#bCode') && !await a.$('#codeHint'), 'аккаунт виден на «Сегодня» рядом с именем; напоминаний нет');
    ok(await a.evaluate(() => /Домашка/.test(codeText()) && accInText(codeText()) === 2 && !accInText(progressCode())), 'и в сообщении с кодом для репетитора');

    /* ---- второе устройство: вход кодом ---- */
    const b = await N.device(pad); await code(b, CODE); ok(await b.isVisible('.accb[data-acc="2"]') && /Пока пусто/.test(await text(b, '.accb[data-acc="1"]')) && /Сегодня|сегодня/.test(await text(b, '.accb[data-acc="2"]')), 'код принят — выбор из трёх аккаунтов'); await look(b, 'iPad тёмная выбор');
    await b.reload(); await b.waitForTimeout(300); ok(await b.isVisible('.accb[data-acc="2"]'), 'закрыли на выборе аккаунта — выбор на месте');
    await b.click('.accb[data-acc="2"]'); await b.fill('#inName', 'Ан'); await look(b, 'iPad тёмная имя'); await b.reload(); await b.waitForTimeout(300); ok(await b.inputValue('#inName') === 'Ан', 'закрыли на имени — введённое на месте');
    await enter(b, 'Аня'); ok(await until(b, () => totalTasks() === 10) && await acc(b) === 2 && await saved(b), 'вошли — прогресс «Домашки» загружен');
    await solve(b, 0, 1); ok(await b.evaluate(() => DB.sk[TOPICS[0].id].m === 1), 'серия продолжилась: 6 + 1 — тема освоена'); await setVis(b, 'hidden'); await saved(b); await setVis(b, 'visible');
    await nav(a, '#/me'); ok(await until(a, () => totalTasks() === 11), 'на первом устройстве — 11');

    /* ---- переключение ---- */
    ok(await swap(a, 1) && await n(a) === 0 && await count(a) === 2, 'одно касание — «На уроке», пусто, отдельный профиль'); await solve(a, 3, 5); await a.evaluate(() => cloudSync(DB.id, 'force')); await saved(a);
    ok(await swap(a, 2) && await n(a) === 11, 'обратно — «Домашка», 11'); ok(await swap(a, 1) && await n(a) === 5 && await count(a) === 2, 'и снова «На уроке», 5');
    N.net = 'cut'; await nav(a, '#/me'); await a.click('#accRows [data-acc="3"]'); await until(a, () => !!document.querySelector('#accErr')); ok(await count(a) === 2 && await acc(a) === 1 && !!await text(a, '#accErr'), 'нет связи, аккаунта на устройстве ещё нет — сказано, ничего не создано'); await look(a, '320 Я нет связи');
    ok(await swap(a, 2) && await n(a) === 11, 'а те, что на устройстве, переключаются и без связи'); await solve(a, 4, 2); N.net = 'ok'; await a.evaluate(() => window.dispatchEvent(new Event('online'))); ok(await saved(a), 'связь появилась — отправилось само');
    ok(await swap(b, 1) && await until(b, () => totalTasks() === 5) && await swap(b, 2) && await until(b, () => totalTasks() === 13), 'на втором устройстве — 5 и 13'); await nav(b, '#/me'); await look(b, 'iPad тёмная Я');

    /* ---- задание на экране ответ сервера не трогает; пробник ---- */
    await nav(a, '#/t/' + await a.evaluate(() => TOPICS[2].id)); const q = await a.evaluate(() => document.getElementById('app').innerHTML); await solve(b, 5, 2); await b.evaluate(() => cloudSync(DB.id, 'force')); await saved(b);
    await a.evaluate(() => window.dispatchEvent(new Event('online'))); ok(await until(a, () => totalTasks() === 15) && await a.evaluate(() => document.getElementById('app').innerHTML) === q, 'задание на экране не меняется, когда приходит ответ сервера');
    await a.evaluate(() => { newExam('p1'); }); await nav(a, '#/exam/run'); await a.reload(); await a.waitForTimeout(300); const cur = await a.evaluate(() => JSON.stringify(DB.cur)); ok(await swap(a, 1) && await a.evaluate(() => !DB.cur) && await swap(a, 2) && await a.evaluate((x) => JSON.stringify(DB.cur) === x, cur), 'закрыли посреди пробника, сходили в другой аккаунт — пробник ждёт в своём'); await a.evaluate(() => { DB.cur = null; save(); });

    /* ---- отключили, порешали, на другом тоже, вернулись ---- */
    await nav(a, '#/settings/code'); await look(a, '320 личный код'); await a.click('#mcShow'); ok(await text(a, '#myCode') === 'ABCD-2345', 'код можно посмотреть'); await a.click('#mcOff'); await look(a, '320 отключить'); await a.click('#mcOffYes'); await a.waitForTimeout(150);
    const k0 = N.sent.length; await solve(a, 6, 5); await a.evaluate(() => cloudAll('force')); await a.waitForTimeout(200); ok(await a.evaluate((c) => profiles().every((p) => !cloudOf(p.id)) && !JSON.stringify(localStorage).includes(c), CODE) && N.sent.length === k0 && await n(a) === 20, 'отключили: прогресс на месте, код стёрт, ничего не уходит');
    await solve(b, 6, 5); await b.evaluate(() => cloudSync(DB.id, 'force')); await saved(b);
    await nav(a, '#/me'); await look(a, '320 Я отключено'); await a.fill('#inCloud', CODE); await a.click('#clGo'); await until(a, () => !!document.querySelector('#accSheet [data-acc]')); await a.click('#accSheet [data-acc="2"]'); await saved(a);
    ok(await until(a, () => totalTasks() === 25) && await count(a) === 2, 'подключили снова: 15 + 5 здесь + 5 там = 25, ничего не пропало и не удвоилось'); await a.evaluate(() => closeSheet());
    ok(await swap(a, 1) && await n(a) === 5 && await count(a) === 2, '«На уроке» вернулся тем же профилем'); await swap(a, 2);
    /* прогресс одного аккаунта в другой не вливается */
    await nav(a, '#/settings/code'); await a.click('#mcOther'); await a.fill('#inCloud', CODE2); await a.click('#clGo'); await until(a, () => !!document.querySelector('#accSheet [data-acc]')); await a.click('#accSheet [data-acc="1"]'); await until(a, () => !!document.querySelector('[data-go=apart]')); ok(!await a.$('[data-go=join]'), 'другой аккаунт — только отдельным профилем'); await look(a, '320 отдельно'); await a.click('[data-go=apart]'); await until(a, (c) => !!DB && !!cloudOf(DB.id) && cloudOf(DB.id).code === c && !LINKING, CODE2);
    ok(await n(a) === 0 && await count(a) === 3, 'другой код — новый профиль, прежние целы'); await nav(a, '#/me'); await look(a, '320 Я и другие'); await a.click('[data-other]'); await a.waitForTimeout(300); ok(await n(a) === 25, 'касание — и снова прежний ученик');

    /* ---- код прогресса знает аккаунт ---- */
    const msg = await b.evaluate(() => { record(TOPICS[8].id, true); return codeText(); }); await swap(a, 1); await a.evaluate((m) => loadCode(m), msg); await a.waitForTimeout(250); const y = await a.$('#shYes'); if (y) await y.click(); await a.waitForTimeout(250); await a.click('#rsGo'); await a.waitForTimeout(250);
    ok(await acc(a) === 2 && await n(a) >= 25 && await a.evaluate(() => DB.sk[TOPICS[8].id].a === 1 && dbTasks(LS.get('db:' + cloudTwin('ABCD2345', 1).id, {}))) === 5, 'код «Домашки» открыл «Домашку», «На уроке» не тронут');
    await b.evaluate(() => cloudSync(DB.id, 'force')); await saved(b); await a.evaluate(() => cloudSync(DB.id, 'force')); await saved(a); await b.evaluate(() => cloudSync(DB.id, 'force')); await b.waitForTimeout(300); ok(await n(a) === 26 && await n(b) === 26, 'ответ из кода и из облака засчитан один раз');

    /* ---- все сразу; вход без связи; прежний сервер ---- */
    const c = await N.device({ viewport: { width: 1194, height: 834 } }); await code(c, CODE); await look(c, 'iPad альбом выбор'); await c.click('#enAll'); await enter(c, 'Аня'); ok(await until(c, () => totalTasks() === 5) && await count(c) === 2 && await swap(c, 2) && await n(c) === 26, '«Открыть все»: оба аккаунта на устройстве'); await nav(c, '#/me'); await look(c, 'iPad альбом Я');
    const d = await N.device({}); await code(d, CODE); N.net = 'cut'; await d.click('.accb[data-acc="2"]'); await enter(d, 'Аня'); ok(await n(d) === 0 && await acc(d) === 2, 'связь пропала после выбора — войти можно'); await solve(d, 9, 3); N.net = 'ok'; await d.evaluate(() => window.dispatchEvent(new Event('online'))); ok(await until(d, () => totalTasks() === 29), 'прогресс пришёл позже, решённое прибавилось: 26 + 3');
    S.old = true; const e = await N.device({}); await code(e, CODE2); ok(await e.isVisible('#inName') && /Самостоятельно/.test(await text(e, '.enc')), 'прежний сервер: без выбора, «Самостоятельно»'); await enter(e, 'Мира'); await solve(e, 1, 2); await e.evaluate(() => cloudSync(DB.id, 'force')); await saved(e);
    await nav(e, '#/me'); await e.click('#accRows [data-acc="1"]'); await until(e, () => !!document.querySelector('#accErr')); ok(await count(e) === 1, 'другие аккаунты прежний сервер не откроет — сказано, ничего не создано'); S.old = false;
    /* ошибки сервера у подключённого */
    const bad = []; for (const x of ['code', 'off', 'devices', 'often', 'busy', 'data', 'size', 'html']) { N.net = x; await solve(e, 1, 1); await e.evaluate(() => cloudSync(DB.id, 'force')); await nav(e, '#/me'); await e.waitForTimeout(150); if (!await text(e, '#cloudLine') || await text(e, '#cloudLine') === await e.evaluate(() => ME_T.saved)) bad.push(x); }
    N.net = 'ok'; ok(!bad.length && await n(e) === 10, 'каждая ошибка сервера названа, прогресс на месте ' + bad.join(', ')); await look(e, 'Я ошибка'); await e.evaluate(() => cloudSync(DB.id, 'force')); ok(await saved(e), 'сервер ожил — сохранено');

    /* ---- «Дополнительно», новый ученик ---- */
    for (const h of ['', '/move', '/copies', '/add']) { await nav(a, '#/settings' + h); await look(a, '320 настройки' + h.replace('/', ' ')); }
    ok(!/PIN/.test(await text(a, '#app')), 'PIN нигде не предлагают'); await a.fill('#inNew', 'аня'); await a.click('#addOk'); ok(await count(a) === 3, 'имя, которое уже есть, — нельзя'); await a.fill('#inNew', 'Ваня'); await a.press('#inNew', 'Enter'); await until(a, () => DB && DB.name === 'Ваня'); ok(await count(a) === 4 && await n(a) === 0 && !await a.$('#codeHint'), 'новый ученик — одно имя');
    ok(N.sent.every((t) => { const o = JSON.parse(t); return Object.keys(o).every((x) => ['code', 'app', 'device', 'rev', 'acc', 'data'].includes(x)) && !/Аня|Ваня|Мира/.test(t); }), 'в запросах только код, приложение, устройство, аккаунт, номер записи и BRV3');
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; ')); await N.close(); T.close();
  }

  /* у учеников стоит версия 18: с облаком и без, с PIN и без */
  async function from18({ ok, browser, PAGE }) {
    console.log('Переход с версии 18:');
    const page18 = git('show', V18 + ':index.html'), sw18 = git('show', V18 + ':sw.js'); if (!page18 || !sw18) return ok(false, 'в истории нет коммита ' + V18 + ': нужна полная история, git fetch --unshallow');
    for (const [cloudOn, pin] of [[true, false], [true, true], [false, false], [false, true]]) {
      const what = (cloudOn ? 'с облаком' : 'без облака') + (pin ? ', с PIN' : ', без PIN') + ': ', T = await newSite(PAGE), errs = [], N = world(browser, T, errs);
      T.files.set('/', page18); T.files.set('/sw.js', sw18);
      const ctx = await N.context({ serviceWorkers: 'allow' }), p = await N.open(ctx);
      await p.fill('#npName', 'Аня'); if (pin) await p.fill('#npPin', '1357'); if (cloudOn) await p.fill('#npCode', CODE); await p.click('#npGo'); await until(p, () => !!DB); await solve(p, 0, 8); await solve(p, 1, 3);
      if (cloudOn) { await p.evaluate(() => cloudSync(DB.id, 'force')); await saved(p); N.net = 'cut'; } await solve(p, 2, 4); if (cloudOn) await p.evaluate(() => cloudSync(DB.id, 'force'));
      await p.evaluate(() => { if (profOf(DB.id).pin) DB.pinAsk = true; save(); });
      const was = await p.evaluate(() => { const o = {}; for (const k in localStorage) if (/^brevet:(db|cloud|profiles)/.test(k)) o[k] = JSON.parse(localStorage.getItem(k)); return o; }), code18 = await p.evaluate(() => codeText());
      await controlled(p); T.put('/', 2); await check(p); await till(p, 'found', V(2)); await setVis(p, 'hidden'); const up = await till(p, 'build', V(2)); await p.waitForTimeout(300);
      ok(up && await p.evaluate(() => APP && !document.querySelector('.entry') && !document.querySelector('#sheet:not([hidden]) #accSheet')), what + 'обновилось само, вопросов нет');
      await p.close(); const r = await N.open(ctx);
      const byPin = async () => { await r.click('[data-prof]'); await r.waitForTimeout(150); for (const k of '1357') { if (await r.$('#sheet input')) { await r.fill('#sheet input', '1357'); break; } await r.click('#sheet [data-pk="' + k + '"]'); } await until(r, () => !!DB); await r.waitForTimeout(200); };
      if (pin) { const shut = await r.evaluate(() => !DB && profiles().length === 1); await byPin(); ok(shut && await r.evaluate(() => !!DB), what + 'PIN спрашивается и подходит, как раньше'); }
      const same = await r.evaluate((w) => { const id = profiles()[0].id, a = w['brevet:db:' + id], c = w['brevet:cloud:' + id], y = cloudOf(id); return profiles().length === 1 && DB.id === id && DB.name === a.name && Object.keys(a.sk).every((t) => ['a', 'c', 's', 'm', 't'].every((k) => a.sk[t][k] === DB.sk[t][k])) && JSON.stringify(a.days) === JSON.stringify(DB.days) && JSON.stringify(profOf(id).pin) === JSON.stringify(w['brevet:profiles'][0].pin) && (c ? y.code === c.code && y.dev === c.dev && y.acc === 3 : !y); }, was);
      ok(same && await n(r) === 15, what + 'тот же профиль и те же данные'); ok(!!await r.$('#codeHint') === !cloudOn, what + (cloudOn ? 'подсказки «Есть личный код?» нет' : 'одна подсказка «Есть личный код?»'));
      if (cloudOn) {
        ok(await acc(r) === 3 && await text(r, '.hello .pill') === 'Самостоятельно', what + 'аккаунт «Самостоятельно»'); N.net = 'ok'; await r.evaluate(() => window.dispatchEvent(new Event('online'))); ok(await saved(r) && N.S.users.get(CODE).rev > 1 && !N.S.users.get(CODE).more[1].data, what + 'неотправленное ушло в ту же запись');
        /* рядом ещё работает устройство с версией 18 */
        T.files.set('/old/', page18); const o = await (await N.context({})).newPage(); watch(o, errs); await o.goto(T.origin + '/old/'); await o.waitForTimeout(200); await o.fill('#npName', 'Аня'); await o.fill('#npCode', CODE); await o.click('#npGo'); await until(o, () => !!DB); await saved(o); ok(await n(o) === 15, what + 'версия 18 на другом устройстве читает запись версии 19');
        await solve(o, 5, 2); await o.evaluate(() => cloudSync(DB.id, 'force')); await saved(o); await r.evaluate(() => cloudSync(DB.id, 'force')); await saved(r); await solve(r, 6, 3); await r.evaluate(() => cloudSync(DB.id, 'force')); await saved(r); await o.evaluate(() => cloudSync(DB.id, 'force')); await o.waitForTimeout(200); ok(await n(r) === 20 && await n(o) === 20, what + 'и они продолжают меняться прогрессом: 20 и 20');
      } else { await r.click('#hintOff'); await r.reload(); await r.waitForTimeout(250); ok(!await r.$('#codeHint') && !N.sent.length, what + 'подсказку закрыли — больше не появляется; на сервер ничего не ушло'); }
      if (pin) { await r.evaluate(() => go('#/settings')); await r.waitForTimeout(150); await r.click('#stPinOff'); await r.waitForTimeout(150); const y = await r.$('#shYes'); if (y) await y.click(); await r.waitForTimeout(200); ok(await r.evaluate(() => !profOf(DB.id).pin && !document.querySelector('#stPin')), what + 'PIN снимается в «Настройках», поставить новый негде'); }
      const other = await N.device({}); await other.click('#enNo'); await other.evaluate((m) => loadCode(m), code18); await other.waitForTimeout(200); await other.click('#shYes'); await other.waitForTimeout(300); ok(await n(other) === 15 && await other.evaluate(() => DB.name === 'Аня'), what + 'сообщение с кодом от версии 18 читается');
      ok(!errs.length, what + 'без ошибок JS ' + errs.slice(0, 3).join('; ')); await N.close(); T.close();
    }
  }
  return { cloud, from18 };
};
