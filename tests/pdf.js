// PDF-файл листа: кнопки «Задания: PDF» и «Ответы: PDF» на экране листа (src/js/78-print.js + html2canvas.js рядом с index.html).
// node tests/pdf.js
//   Собирает отладочную сборку (.work/prev/pdf.html, index.html сайта не трогает), поднимает локальный сервер,
//   делает PDF листа по теме и Brevet blanc (задания и ответы) в светлой и тёмной теме на экране iPhone 15
//   и проверяет файлы: это PDF 1.4, страницы A4, число страниц разумное, картинка страницы < 16 Мпикс и < 900 КБ,
//   фон светлый и в тёмной теме, ни одна страница не переполнена. Ещё: меню «Поделиться» и скачивание файла,
//   индикатор и заблокированные кнопки, повторное нажатие, понятная ошибка без html2canvas.js, слишком высокий блок,
//   PDF без интернета (sw.js). Готовые PDF — в .work/pdf/ (в git не попадают): посмотреть их глазами.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '.work', 'pdf');
const PREV = path.join(ROOT, '.work', 'prev', 'pdf.html');
fs.mkdirSync(OUT, { recursive: true });
execFileSync('python3', [path.join(ROOT, 'tools', 'build.py'), '--out=' + PREV], { stdio: 'inherit' });

const MARK = '2026-01-01·00000000';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = u === '/' || u === '/index.html' ? PREV : path.join(ROOT, path.basename(u));
  const allowed = f === PREV || ['sw.js', 'html2canvas.js', 'manifest.webmanifest', 'icon-192-v2.png', 'icon-512-v2.png', 'icon-maskable-512-v2.png', 'apple-touch-icon-v2.png'].includes(path.basename(f));
  if (!allowed || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  /* a debug build has no mark («dev») and does not install sw.js: here both files get one, as tools/stamp.py does for the site */
  if (f === PREV) return void res.end(fs.readFileSync(f, 'utf8').replace(/(name="app-build" content=")[^"]*/, '$1' + MARK));
  if (path.basename(f) === 'sw.js') return void res.end(fs.readFileSync(f, 'utf8').replace(/^(const BUILD = ')[^']*/m, '$1' + MARK));
  res.end(fs.readFileSync(f));
});

let fails = 0;
const ok = (cond, what) => { console.log((cond ? '  ✓ ' : '  ✗ ') + what); if (!cond) fails++; };
const A4 = '[0 0 595.28 841.89]';
const MP16 = 4096 * 4096;

/* what is inside a PDF made by pdfMake: checked byte by byte, as a PDF reader would */
function readPdf(buf) {
  const s = buf.toString('latin1'), r = { ok: true, why: [], pages: 0, imgs: [], title: '' };
  const bad = (w) => { r.ok = false; r.why.push(w); };
  if (!s.startsWith('%PDF-1.4\n')) bad('нет %PDF-1.4 в начале');
  if (!/%%EOF\s*$/.test(s)) bad('нет %%EOF в конце');
  const sx = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(s);
  if (!sx) { bad('нет startxref'); return r; }
  const xo = +sx[1];
  if (s.slice(xo, xo + 4) !== 'xref') bad('startxref не указывает на таблицу xref');
  const xm = /^xref\n0 (\d+)\n/.exec(s.slice(xo));
  if (!xm) { bad('таблица xref не читается'); return r; }
  const cnt = +xm[1], tab = s.slice(xo + xm[0].length, xo + xm[0].length + 20 * cnt);
  for (let i = 1; i < cnt; i++) {
    const e = tab.slice(20 * i, 20 * i + 20);
    if (!/^\d{10} 00000 n \n$/.test(e)) { bad('строка xref ' + i + ' не по формату'); break; }
    const off = +e.slice(0, 10);
    if (s.slice(off, off + String(i).length + 6) !== i + ' 0 obj') { bad('объект ' + i + ' не там, где говорит xref'); break; }
  }
  if (!/trailer\n<< \/Size \d+ \/Root 1 0 R \/Info 3 0 R >>/.test(s)) bad('нет trailer');
  const count = /\/Type \/Pages \/Count (\d+)/.exec(s);
  const pages = s.match(/\/Type \/Page \/Parent/g) || [];
  r.pages = pages.length;
  if (!count || +count[1] !== pages.length) bad('/Count не совпадает с числом страниц');
  const boxes = s.match(/\/MediaBox \[[^\]]*\]/g) || [];
  if (boxes.length !== pages.length || boxes.some((b) => b !== '/MediaBox ' + A4)) bad('страница не A4');
  /* the pictures: walk the image streams by their /Length */
  const re = /\/Subtype \/Image \/Width (\d+) \/Height (\d+) \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode \/Length (\d+) >>\nstream\n/g;
  let m;
  while ((m = re.exec(s))) {
    const at = m.index + m[0].length, len = +m[3];
    const data = buf.subarray(at, at + len);
    if (data[0] !== 0xff || data[1] !== 0xd8 || data[len - 2] !== 0xff || data[len - 1] !== 0xd9) bad('картинка ' + (r.imgs.length + 1) + ' — не целый JPEG');
    if (s.slice(at + len, at + len + 10) !== '\nendstream') bad('длина потока картинки ' + (r.imgs.length + 1) + ' неверна');
    r.imgs.push({ w: +m[1], h: +m[2], len, data });
  }
  if (r.imgs.length !== pages.length) bad('картинок ' + r.imgs.length + ', страниц ' + pages.length);
  const t = /\/Title <FEFF([0-9A-F]*)>/.exec(s);
  if (t) { for (let i = 0; i < t[1].length; i += 4) r.title += String.fromCharCode(parseInt(t[1].slice(i, i + 4), 16)); } else bad('нет /Title');
  return r;
}
/* brightness of a page picture, decoded by the browser: mean over the page, the corners, share of dark (ink) pixels */
const shade = (page, b64) => page.evaluate(async (b) => {
  const img = new Image(); img.src = 'data:image/jpeg;base64,' + b; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let sum = 0, n = 0, ink = 0;
  for (let i = 0; i < d.length; i += 4 * 5) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; sum += l; n++; if (l < 110) ink++; }
  const px = (X, Y) => { const i = 4 * (Y * c.width + X); return Math.round((d[i] + d[i + 1] + d[i + 2]) / 3); };
  return { mean: sum / n, ink: ink / n, corners: Math.min(px(4, 4), px(c.width - 5, 4), px(4, c.height - 5), px(c.width - 5, c.height - 5)) };
}, b64);

function checkPdf(name, buf, o) {
  const r = readPdf(buf);
  fs.writeFileSync(path.join(OUT, name + '.pdf'), buf);
  const big = Math.max(0, ...r.imgs.map((i) => i.len)), px = Math.max(0, ...r.imgs.map((i) => i.w * i.h));
  ok(r.ok, name + ': настоящий PDF 1.4 (xref, страницы, JPEG целые)' + (r.why.length ? ' — ' + r.why.join('; ') : ''));
  ok(r.pages >= o.min && r.pages <= o.max, name + ': страниц ' + r.pages + ' (ожидалось ' + o.min + '…' + o.max + ')');
  ok(r.imgs.every((i) => i.w === 1588 && i.h === 2246) && px < MP16, name + ': картинка страницы ' + (r.imgs[0] ? r.imgs[0].w + '×' + r.imgs[0].h : '?') + ' (' + (px / 1e6).toFixed(1) + ' Мпикс < 16,7)');
  ok(big < 900 * 1024, name + ': самая тяжёлая страница ' + Math.round(big / 1024) + ' КБ (< 900), весь файл ' + Math.round(buf.length / 1024) + ' КБ');
  if (o.title) ok(r.title === o.title, name + ': заголовок документа «' + r.title + '»');
  return r;
}

async function signIn(page) {
  await page.evaluate(async () => { await createProfile('Тест', null); document.documentElement.classList.remove('nologin'); window.__brevet.quiet(); });
}
/* the share menu, replaced: the file it gets is kept for the test */
const fakeShare = (page, on) => page.evaluate((v) => {
  window.__shared = null;
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: v ? (d) => !!(d && d.files && d.files.length) : undefined });
  Object.defineProperty(navigator, 'share', { configurable: true, value: v ? async (d) => { window.__shared = { files: d.files, title: d.title }; } : undefined });
}, on);
const sharedFile = (page) => page.evaluate(async () => {
  const f = window.__shared.files[0], b = new Uint8Array(await f.arrayBuffer());
  let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return { name: f.name, type: f.type, title: window.__shared.title, b64: btoa(s) };
});
/* every page of the document laid out again for the test: nothing beyond the bottom margin, every task on a page */
const layoutCheck = (page, key) => page.evaluate((k) => {
  const sp = prParse(decodeURIComponent(location.hash.slice(5))), list = prBuild(sp), mark = prMark(prSpec(sp.kind, sp.items));
  const html = k ? prKeyHtml(sp, list, mark, PRO) : prTasksHtml(sp, list, mark);
  const host = document.createElement('div'); host.className = 'pdfhost'; document.body.appendChild(host);
  const pages = pdfLayout(host, html, k);
  const used = pages.map((p) => { const b = p.firstChild, l = b.lastElementChild; return l ? l.getBoundingClientRect().bottom - b.getBoundingClientRect().top : 0; });
  const src = document.createElement('div'); src.innerHTML = html;
  const res = { n: pages.length, over: used.filter((u) => u > PDF_AVAIL + 0.5).length, items: host.querySelectorAll('.pritem').length, want: src.querySelectorAll('.pritem').length,
    empty: pages.filter((p) => !p.firstChild.children.length).length, nums: pages.map((p) => p.lastChild.textContent).join(' '), fit: host.querySelectorAll('.pdffit').length,
    split: [...host.querySelectorAll('.pdfpg')].findIndex((p) => p.querySelector('.prpart-t') && /Partie 2/.test(p.querySelector('.prpart-t').textContent)),
    p2first: [...host.querySelectorAll('.pdfpg')].findIndex((p) => p.querySelector('.prex')) };
  host.remove(); return res;
}, key);

(async () => {
  await new Promise((r) => server.listen(0, r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  /* without a UTF-8 locale Chromium on Linux names a download with Cyrillic letters «download» */
  const browser = await chromium.launch({ env: Object.assign({}, process.env, { LANG: process.env.LANG || 'C.UTF-8' }) });
  /* the splash (src/js/93-splash.js) is skipped in the checks; the «splash» section opens it on purpose ({ splash: true }) */
  const newCtx = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const { splash, ...rest } = o || {}; const c = await newCtx(rest); if (!splash) await c.addInitScript(() => { window.__noSplash = true; }); return c; };
  const IPHONE = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce', acceptDownloads: true };
  const topic = 'f:' + [0, 1, 2, 0, 1, 2, 0, 1].map((v, i) => 'nc.frac-addsub,' + v + ',' + (i + 1).toString(36)).join(';');
  /* a mixed sheet with what is hard to draw: roots, powers, scientific notation, figures, graphs, tables, spreadsheets, Scratch scripts */
  const mixed = 'f:' + ['nc.racines,0', 'nc.racines,1', 'nc.puissances,0', 'nc.sci,1', 'cl.identites,0', 'ge.pythagore-calc,0', 'ge.thales,0', 'ge.trigo-calcul,1', 'fn.lecture-graphe,0', 'pp.tableau,0', 'st.mediane-tableau,0', 'st.diagrammes,0', 'tb.ecrire,0', 'tb.etirer,1', 'al.polygones,0', 'al.variables,1']
    .map((x, i) => x + ',' + (101 + i * 7).toString(36)).join(';');
  const pics = {};

  for (const theme of ['light', 'dark']) {
    console.log('PDF, ' + (theme === 'dark' ? 'тёмная' : 'светлая') + ' тема, iPhone 15:');
    const ctx = await browser.newContext(Object.assign({ colorScheme: theme, serviceWorkers: 'block' }, IPHONE));
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(300); await signIn(page);
    if (theme === 'dark') await page.evaluate(() => setTheme('dark'));

    /* a sheet of one topic: the tasks through the share menu */
    await page.evaluate((s) => go('#/pr/' + s), topic); await page.waitForTimeout(400);
    const sheet = await page.evaluate(() => ({ mark: prMark(prSpec(prParse(decodeURIComponent(location.hash.slice(5))).kind, prParse(decodeURIComponent(location.hash.slice(5))).items)), title: $('.prtool b').textContent }));
    await fakeShare(page, true);
    await page.click('#pdfT');
    await page.waitForFunction(() => /страница \d+ из \d+/.test(($('#pdfSt') || {}).textContent || ''), null, { timeout: 30000 }).catch(() => {});
    const during = await page.evaluate(() => ({ txt: $('#pdfSt').textContent, off: $$('.prtool > .row button').every((b) => b.disabled), busy: window.appBusy(), host: !!$('.pdfhost') }));
    ok(/Готовлю PDF… страница \d+ из \d+/.test(during.txt) && during.off && during.busy && during.host, 'пока PDF готовится: «' + during.txt + '», кнопки заблокированы, самообновление ждёт');
    await page.waitForFunction(() => window.__shared, null, { timeout: 120000 });
    let f = await sharedFile(page);
    const want = 'Brevet ' + sheet.mark + ' — ' + sheet.title + ' — задания';
    ok(f.name === want + '.pdf' && f.type === 'application/pdf' && f.title === want, 'меню «Поделиться» получило файл «' + f.name + '»');
    const tTopic = checkPdf(theme + '-topic-tasks', Buffer.from(f.b64, 'base64'), { min: 2, max: 4, title: want });
    await page.waitForTimeout(100);
    const after = await page.evaluate(() => ({ st: $('#pdfSt').textContent, on: $$('.prtool > .row button').every((b) => !b.disabled), host: !!$('.pdfhost'), busy: window.appBusy() }));
    ok(/Готово: PDF отправлен/.test(after.st) && /страниц/.test(after.st) && after.on && !after.host && !after.busy, 'после: «' + after.st.slice(0, 70) + '…», кнопки снова работают, следов вёрстки нет');
    /* the same button again: the same file goes to the menu at once, within the tap */
    await page.evaluate(() => { window.__shared = null; });
    const t0 = Date.now(); await page.click('#pdfT');
    await page.waitForFunction(() => window.__shared, null, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(() => !!window.__shared) && Date.now() - t0 < 2500, 'второе нажатие — тот же файл сразу (' + (Date.now() - t0) + ' мс)');
    const lay = await layoutCheck(page, false);
    ok(!lay.over && !lay.empty && lay.items === lay.want && lay.nums.endsWith(lay.n + '/' + lay.n), 'вёрстка заданий: ' + lay.n + ' стр. (' + lay.nums + '), все ' + lay.want + ' заданий на месте, ни одна страница не переполнена');

    /* the answers through a download (no share menu, as in a browser on a computer) */
    await fakeShare(page, false);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('#pdfK')]);
    const kp = path.join(OUT, '.dl.pdf'); await dl.saveAs(kp);
    const wantK = 'Brevet ' + sheet.mark + ' — ' + sheet.title + ' — ответы';
    ok(dl.suggestedFilename() === wantK + '.pdf', 'без меню «Поделиться» файл скачивается: «' + dl.suggestedFilename() + '»');
    checkPdf(theme + '-topic-key', fs.readFileSync(kp), { min: 1, max: 2, title: wantK }); fs.unlinkSync(kp);
    await page.waitForTimeout(100);
    ok(/Готово: PDF скачан/.test(await page.evaluate(() => $('#pdfSt').textContent)), 'после скачивания — «Готово: PDF скачан»');

    /* a Brevet blanc, made on the screen «Печать и PDF»: the tasks, then the answers with the solutions */
    await page.evaluate(() => go('#/pr')); await page.waitForTimeout(250);
    await page.click('[data-tab="b"]'); await page.waitForTimeout(100); await page.click('#prGo'); await page.waitForTimeout(500);
    if (theme === 'light') pics.blanc = await page.evaluate(() => location.hash); else await page.evaluate((h) => go(h), pics.blanc);
    await page.waitForTimeout(400);
    if (theme === 'light') console.log('  · Brevet blanc этого прогона: ' + pics.blanc);
    const lb = await layoutCheck(page, false);
    ok(!lb.over && !lb.empty && lb.items === lb.want && lb.split >= 1 && lb.split === lb.p2first, 'Brevet blanc, вёрстка заданий: ' + lb.n + ' стр., все ' + lb.want + ' заданий, Partie 2 — с новой страницы (' + (lb.split + 1) + '-я)');
    await fakeShare(page, true);
    const tb = Date.now();
    await page.click('#pdfT'); await page.waitForFunction(() => window.__shared, null, { timeout: 180000 });
    const tbMs = Date.now() - tb;
    f = await sharedFile(page);
    const tBlanc = checkPdf(theme + '-blanc-tasks', Buffer.from(f.b64, 'base64'), { min: 6, max: 18 });
    console.log('  · Brevet blanc, задания: ' + tBlanc.pages + ' стр. за ' + (tbMs / 1000).toFixed(1) + ' с (' + Math.round(tbMs / tBlanc.pages) + ' мс на страницу, компьютер)');
    await page.click('[data-o="sol:1"]'); await page.waitForTimeout(300);
    const lk = await layoutCheck(page, true);
    ok(!lk.over && !lk.empty && lk.items === lk.want, 'Brevet blanc, вёрстка ответов с решениями: ' + lk.n + ' стр., все ' + lk.want + ' пунктов, ни одна страница не переполнена' + (lk.fit ? ' (уменьшено блоков выше страницы: ' + lk.fit + ')' : ''));
    await fakeShare(page, true);
    await page.click('#pdfK'); await page.waitForFunction(() => window.__shared, null, { timeout: 180000 });
    f = await sharedFile(page);
    ok(/ответы\.pdf$/.test(f.name), 'ответы с решениями: «' + f.name + '»');
    checkPdf(theme + '-blanc-key-sol', Buffer.from(f.b64, 'base64'), { min: 6, max: 24 });

    /* a mixed sheet (roots, powers, figures, graphs, tables): the tasks, and the answers with the solutions and the Russian statements */
    if (theme === 'light') {
      await page.evaluate((s) => go('#/pr/' + s), mixed); await page.waitForTimeout(500);
      await fakeShare(page, true);
      await page.click('#pdfT'); await page.waitForFunction(() => window.__shared, null, { timeout: 120000 });
      pics.mixed = checkPdf('light-mixed-tasks', Buffer.from((await sharedFile(page)).b64, 'base64'), { min: 3, max: 10 }).imgs.map((i) => Buffer.from(i.data).toString('base64'));
      if (!(await page.evaluate(() => PRO.ru))) { await page.click('[data-o="ru"]'); await page.waitForTimeout(300); }
      const lm = await layoutCheck(page, true);
      ok(!lm.over && !lm.empty && lm.items === lm.want, 'смешанный лист, вёрстка ответов с решениями и переводом: ' + lm.n + ' стр., все ' + lm.want + ' пунктов');
      await fakeShare(page, true);
      await page.click('#pdfK'); await page.waitForFunction(() => window.__shared, null, { timeout: 120000 });
      checkPdf('light-mixed-key-sol-ru', Buffer.from((await sharedFile(page)).b64, 'base64'), { min: 2, max: 12 });
      await page.click('[data-o="ru"]'); await page.waitForTimeout(200);
      /* Partie 2 problems with a spreadsheet and with Scratch scripts and scenes: the sheet of tasks */
      for (const pid of ['p2.reseaux-sociaux', 'p2.motifs-losanges', 'p2.frises']) {
        await page.evaluate((s) => go('#/pr/' + s), 'p:' + pid + ',2s'); await page.waitForTimeout(500);
        await fakeShare(page, true);
        await page.click('#pdfT'); await page.waitForFunction(() => window.__shared, null, { timeout: 120000 });
        checkPdf('light-' + pid.slice(3), Buffer.from((await sharedFile(page)).b64, 'base64'), { min: 1, max: 5 });
        const lp = await layoutCheck(page, false);
        ok(!lp.over && !lp.empty && lp.items === lp.want, pid + ': вёрстка задачи — ' + lp.n + ' стр., все ' + lp.want + ' вопросов на месте, ни одна страница не переполнена');
      }
    }

    /* light paper also in the dark theme: every page of the topic sheet and the first and last of the Brevet blanc */
    const shades = [];
    for (const im of [...tTopic.imgs, tBlanc.imgs[0], tBlanc.imgs[tBlanc.imgs.length - 1]]) shades.push(await shade(page, Buffer.from(im.data).toString('base64')));
    ok(shades.every((s) => s.mean > 225 && s.corners > 245 && s.ink > 0.002), 'фон страниц белый, текст тёмный (яркость ' + shades.map((s) => Math.round(s.mean)).join(', ') + '; углы ≥ ' + Math.min(...shades.map((s) => s.corners)) + ')');
    pics[theme] = tTopic.imgs.map((i) => Buffer.from(i.data).toString('base64'));
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }
  ok(pics.light.length === pics.dark.length && pics.light.every((b, i) => b === pics.dark[i]), 'в тёмной теме PDF тот же, что в светлой (страницы совпадают байт в байт)');

  console.log('Особые случаи:');
  {
    const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, IPHONE));
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.route('**/html2canvas.js', (r) => r.abort());
    await page.goto(url); await page.waitForTimeout(300); await signIn(page);
    await page.evaluate((s) => go('#/pr/' + s), topic); await page.waitForTimeout(400);
    await fakeShare(page, true);
    await page.click('#pdfT');
    await page.waitForFunction(() => $('#pdfSt.bad'), null, { timeout: 15000 }).catch(() => {});
    const e = await page.evaluate(() => ({ t: ($('#pdfSt') || {}).textContent || '', on: $$('.prtool > .row button').every((b) => !b.disabled), busy: window.appBusy() }));
    ok(/не загрузилась/.test(e.t) && /интернет/.test(e.t) && e.on && !e.busy, 'нет html2canvas.js — понятная ошибка: «' + e.t.slice(0, 80) + '…», кнопки снова работают');
    await page.unroute('**/html2canvas.js');
    await page.click('#pdfT'); await page.waitForFunction(() => window.__shared, null, { timeout: 120000 }).catch(() => {});
    ok(await page.evaluate(() => !!window.__shared), 'после ошибки следующее нажатие делает PDF');

    /* the browser refuses the share menu once the tap is too old (a long sheet): the file waits for «Отправить» */
    await page.evaluate(() => {
      let n = 0; window.__shared = null;
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { if (n++ === 0) throw new DOMException('the tap is too old', 'NotAllowedError'); window.__shared = d; } });
    });
    await page.click('#pdfK');
    await page.waitForFunction(() => /нажмите «Отправить»/.test(($('#pdfSt') || {}).textContent || ''), null, { timeout: 120000 }).catch(() => {});
    const later = await page.evaluate(() => ({ t: $('#pdfSt').textContent, send: !!$('#pdfSt [data-pdf="send"].primary'), save: !!$('#pdfSt [data-pdf="save"]') }));
    await page.click('#pdfSt [data-pdf="send"]').catch(() => {});
    await page.waitForFunction(() => window.__shared, null, { timeout: 5000 }).catch(() => {});
    const sentLater = await page.evaluate(() => ({ ok: !!window.__shared, t: $('#pdfSt').textContent }));
    ok(later.send && later.save && sentLater.ok && /Готово: PDF отправлен/.test(sentLater.t), 'меню «Поделиться» не открылось само — «' + later.t.slice(0, 32) + '…», кнопка «Отправить» отправляет файл');
    /* the menu closed without sending: the file stays ready */
    await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { throw new DOMException('closed', 'AbortError'); } }); });
    await page.click('#pdfK'); await page.waitForTimeout(300);
    ok(/PDF готов — его можно отправить/.test(await page.evaluate(() => $('#pdfSt').textContent)), 'меню закрыли без отправки — «PDF готов — его можно отправить», файл не пропал');

    /* a block taller than a page: made smaller to the room under the head, nothing cut */
    const tall = await page.evaluate(async () => {
      const rows = Array.from({ length: 20 }, (_, i) => '<p>' + rt('Ligne ' + (i + 1) + ' : $$\\dfrac{' + (i + 1) + '}{' + (i + 2) + '}$$ et du texte qui continue pour remplir la ligne, puis encore un peu de texte pour passer à la ligne suivante.') + '</p>').join('');
      const fig = '<div class="figw">' + svgFig(300, 120, '<path class="fl" d="M10 110 L150 10 L290 110 Z"/><text x="150" y="8" text-anchor="middle">A</text>', 'triangle') + '</div>';
      const html = '<div class="prhead"><div><b>Brevet · Mathématiques</b><span>Bloc très long</span></div></div><div class="pritem"><div class="prq"><span class="prnum">1.</span><div class="prtx">' + rows + rt('Et pour finir : $$\\sqrt{2} \\times \\widehat{ABC}$$.') + '</div></div>' + fig + '</div><div class="pritem"><div class="prq"><span class="prnum">2.</span><div class="prtx">Question suivante.</div></div></div><div class="prfoot"><span>Brevet</span><span>test</span></div>';
      const host = document.createElement('div'); host.className = 'pdfhost'; document.body.appendChild(host);
      const pages = pdfLayout(host, html, false);
      const used = pages.map((p) => { const b = p.firstChild, l = b.lastElementChild; return l.getBoundingClientRect().bottom - b.getBoundingClientRect().top; });
      const fit = host.querySelector('.pdffit'), k = fit ? +/scale\(([\d.]+)\)/.exec(fit.firstChild.style.transform)[1] : 0;
      const r = { n: pages.length, over: used.filter((u) => u > PDF_AVAIL + 0.5).length, fit: !!fit, k, wide: fit ? fit.getBoundingClientRect().width : 0, inner: fit ? fit.firstChild.getBoundingClientRect().width : 0,
        withHead: !!(fit && pages[0].contains(fit) && pages[0].querySelector('.prhead')), fill: fit ? (fit.getBoundingClientRect().bottom - pages[0].firstChild.getBoundingClientRect().top) / PDF_AVAIL : 0 };
      host.remove();
      const res = await pdfFile(html, false, 'Bloc très long', () => {});
      const b = new Uint8Array(await res.blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      return Object.assign(r, { b64: btoa(s) });
    });
    ok(tall.fit && tall.k > 0.3 && tall.k < 1 && !tall.over && tall.fill > 0.9 && Math.abs(tall.inner - tall.wide) < 2 && tall.withHead, 'блок выше страницы уменьшен (×' + tall.k.toFixed(2) + ') до ширины страницы' + (tall.withHead ? ' и стоит под шапкой' : ', но не под шапкой') +
      ', занимает ' + Math.round(tall.fill * 100) + '% высоты' + (tall.over ? ', страница переполнена' : ', ничего не обрезано') + '; страниц ' + tall.n);
    checkPdf('tall-block', Buffer.from(tall.b64, 'base64'), { min: 2, max: 2 });
    ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
    await ctx.close();
  }

  console.log('Компьютер (1440×900):');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto(url); await page.waitForTimeout(300); await signIn(page);
    await page.evaluate((s) => go('#/pr/' + s), mixed); await page.waitForTimeout(500);
    await fakeShare(page, true);
    await page.click('#pdfT'); await page.waitForFunction(() => window.__shared, null, { timeout: 120000 });
    const r = checkPdf('desktop-mixed-tasks', Buffer.from((await sharedFile(page)).b64, 'base64'), { min: 3, max: 10 });
    ok(r.imgs.length === pics.mixed.length && r.imgs.every((im, i) => Buffer.from(im.data).toString('base64') === pics.mixed[i]), 'PDF смешанного листа (таблицы, рисунки) тот же, что на iPhone (страницы совпадают байт в байт)');
    await ctx.close();
  }

  console.log('Без интернета (sw.js):');
  {
    const ctx = await browser.newContext(IPHONE);
    const page = await ctx.newPage();
    await page.goto(url); await page.waitForTimeout(300);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); await page.waitForTimeout(500);
    const cached = await page.evaluate(async () => !!(await caches.match('html2canvas.js')));
    ok(await page.evaluate(() => !!navigator.serviceWorker.controller) && cached, 'sw.js установлен, html2canvas.js в копии для работы без сети');
    await signIn(page);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(600);
    await page.evaluate((s) => go('#/pr/' + s), topic); await page.waitForTimeout(400);
    await fakeShare(page, true);
    await page.click('#pdfT'); await page.waitForFunction(() => window.__shared || $('#pdfSt.bad'), null, { timeout: 120000 }).catch(() => {});
    const r = await page.evaluate(() => ({ ok: !!window.__shared, st: ($('#pdfSt') || {}).textContent || '' }));
    ok(r.ok, 'без сети PDF делается' + (r.ok ? '' : ': ' + r.st));
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(fails ? '\nНе прошло: ' + fails : '\nВсё прошло. PDF — в .work/pdf/');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
