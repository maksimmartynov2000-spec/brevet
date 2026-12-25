// Раздел проверки «polish» (версия 18): кнопки нижней панели внутри экрана, узкая шапка пробника, одно сообщение после повторения,
// равенства и координаты в одной строке, кнопки 44 px, «Дальше» в уроке на одном месте, мелкая вёрстка, шпаргалка.
// Отдельно: node tools/check.js --only=polish   (равенства и координаты по всем темам — --only=lines, ширины по номерам: --dev=0,1,2)
const touch = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
const SIZES = [['320', touch(320, 568)], ['360', touch(360, 640)], ['iPhone', touch(393, 852)], ['iPhone боком', touch(852, 393)], ['iPad mini', touch(744, 1133)], ['iPad', touch(834, 1194)], ['iPad боком', touch(1194, 834)],
  ['компьютер', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }]];
const LINES = [320, 360, 393];

async function start(browser, url, opts) {
  const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, opts)), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(250);
  await page.evaluate(async () => { await createProfile('Тест'); document.documentElement.classList.remove('nologin'); window.__brevet.quiet(); });
  return [ctx, page, errs];
}
/* the same screen again: the address does not change by itself */
const go = async (page, h, ms) => { await page.evaluate((x) => { if (location.hash === x) route(); else location.hash = x; }, h); await page.waitForTimeout(ms || 120); };
const right = () => { fieldsOf(P.it.ans).forEach((f, i) => { const sp = f.spec; P.vals['f' + i] = sp.k === 'mcq' ? String(sp.c) : sp.k === 'order' ? sp.items.map((_, k) => k).join(',') : window.__brevet.keyInput(sp); }); checkPractice(); };

async function polish({ ok, browser, url }) {
  console.log('Вид и удобство (версия 18):');
  const bad = { tip: [], jump: [], dock: [], head: [], twice: [], small: [], lesson: [], look: [], fiche: [] }, errs = [];
  for (const [name, opts] of SIZES) {
    const [ctx, page, er] = await start(browser, url, opts), W = opts.viewport.width, H = opts.viewport.height, T = !!opts.hasTouch;
    const tid = await page.evaluate(() => TOPICS.find((t) => nextTopic(t.id)).id);
    /* the topic has just been mastered: three buttons in the panel */
    await page.evaluate((id) => { DB.sk[id] = { a: 6, c: 6, s: 6, m: 0, t: Date.now(), r: '111111' }; }, tid); await go(page, '#/t/' + tid);
    await page.evaluate(right); await page.waitForTimeout(80);
    const d = await page.evaluate(() => [...document.querySelectorAll('#dock .btn')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && b.scrollWidth <= b.clientWidth + 1 }; }));
    if (d.length !== 3 || d.some((b) => !b.in)) bad.dock.push(name + ': ' + (d.filter((b) => !b.in).map((b) => b.t).join(', ') || 'кнопок ' + d.length));
    /* «Перевод» pressed: the bar with the name of the topic does not change (a phone — the names are long for it) */
    if (W < 400) {
      const j = await page.evaluate((id) => { const out = [], q = () => ['appbar', 'abTitle', 'tTr'].map((x) => { const r = document.getElementById(x).getBoundingClientRect(); return [r.left, r.width, r.height].map(Math.round).join(); }).join(' '); for (const t of TOPICS) { viewPractice(t.id); const a = q(); setTr(true); if (q() !== a) out.push(t.id); setTr(false); } return out; });
      if (j.length) bad.jump.push(name + ': ' + j.join(', '));
    }
    /* the hint about the French statement: whole once, then one line; a tap opens it; who saw it in version 17 gets the line at once */
    const tips = await page.evaluate(async () => {
      const w = () => new Promise((r) => setTimeout(r, 40)), see = () => { const t = $('.newtip'), s = t && t.querySelector('span'); return !t ? 'нет' : t.offsetHeight <= 46 && s.scrollWidth > 0 && getComputedStyle(s).whiteSpace === 'nowrap' ? 'строка' : 'вся'; };
      const id = 'ge.thales', out = []; DB.tips = {}; viewPractice(id); await w(); out.push(see()); window.__brevet.quiet && (P.hint = 1, renderPractice()); out.push(see());
      newQuestion(true); await w(); out.push(see()); if ($('#bTip')) $('#bTip').click(); await w(); out.push(see()); P.hint = 1; renderPractice(); out.push(see());
      for (let i = 0; i < 4; i++) { newQuestion(true); await w(); } out.push(see());
      DB.tips = { trN: 1 }; viewPractice(id); await w(); out.push(see()); DB.tips = { tr: 1 }; return out.join(', ');
    });
    if (tips !== 'вся, вся, строка, вся, вся, нет, строка') bad.tip.push(name + ': ' + tips);
    /* a review passed: said once */
    await page.evaluate((id) => { closeSheetSafe(); DB.sk[id].due = Date.now() - 1000; function closeSheetSafe() { document.querySelectorAll('.cele').forEach((e) => e.remove()); } }, tid); await go(page, '#/t/' + tid);
    await page.evaluate(right); await page.waitForTimeout(80);
    const tw = await page.evaluate(() => ({ n: ($('#app').textContent.match(/через 10 дней/g) || []).length, go: !!$('.nextbox a.btn') }));
    if (tw.n !== 1 || !tw.go) bad.twice.push(name + ': ' + tw.n + (tw.go ? '' : ', нет ссылки дальше'));
    /* the mock exams: on scrolling only a narrow line with the timer stays; also with the keypad open and on a phone held sideways */
    for (const m of ['p1', 'p2', 'blanc', 'quick', 'diag']) {
      await page.evaluate((k) => { DB.cur = null; newExam(k); }, m); await go(page, '#/exam/run');
      for (const kb of T && m !== 'diag' ? [0, 1] : [0]) {
        if (kb) await page.evaluate(() => { const i = $('#app input.inp'); if (i) openField(i, true, true); });
        await page.evaluate(() => window.scrollTo(0, 1500)); await page.waitForTimeout(60);
        const r = await page.evaluate(() => { const a = $('#appbar').getBoundingClientRect(), h = $('.exhead').getBoundingClientRect(), t = $('#tmr'), q = t && t.getBoundingClientRect(), e = q && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { y: scrollY, stay: Math.round(Math.max(0, h.bottom - a.bottom)), timer: !t || (q.top >= a.bottom - 1 && q.bottom <= innerHeight && q.right <= innerWidth && e === t) }; });
        if (r.y < 200 || r.stay > 60 || !r.timer) bad.head.push(name + ' ' + m + (kb ? ' с клавиатурой' : '') + ': шапка ' + r.stay + ' px' + (r.timer ? '' : ', таймера не видно'));
        if (kb) await page.evaluate(() => hideKb());
      }
    }
    await page.evaluate(() => { stopTimer(); DB.cur = null; save(); });
    /* the lessons: «Дальше» is always in the same place, at the bottom, as wide as the panel allows */
    const ls = await page.evaluate(() => LECONS.map((l) => l.id));
    for (const id of ls) {
      await go(page, '#/lc/' + id, 60);
      const r = await page.evaluate(async () => {
        const at = new Set(), out = [], n = LC.l.steps.length;
        for (let g = 0; g < 40; g++) {
          const i = LC.k - 1, S = LC.st[i]; if (S && !S.done) { S.done = true; S.ok = true; lcTaskRender(i); lcNavRender(); }
          const b = $('#lcNext'); if (!b) break;
          const q = b.getBoundingClientRect(), p = b.parentElement.getBoundingClientRect(); at.add([q.left, q.top, q.width].map(Math.round).join('/'));
          if (q.bottom > innerHeight || q.bottom < innerHeight - 40) out.push('не внизу'); if (q.width < Math.min(p.width, 700) * .6) out.push('узкая ' + Math.round(q.width));
          b.click(); await new Promise((r) => setTimeout(r, 15));
        }
        const e = $('.lcend'); if (LC.k !== n || !e || !lcDone(LC.id)) out.push('не дошёл до конца'); else { e.scrollIntoView({ block: 'end' }); const q = e.getBoundingClientRect(); if (q.bottom > innerHeight + 40) out.push('конец урока не виден'); }
        if ($('#dock') && $('#dock').offsetHeight) out.push('панель осталась в конце');
        return { at: at.size, out: [...new Set(out)] };
      });
      if (r.at > 1) r.out.push('место менялось: ' + r.at); if (r.out.length) bad.lesson.push(name + ' ' + id + ': ' + r.out.join(', '));
    }
    /* the lessons done stay done: saved, opened anew */
    await page.evaluate(() => save()); await page.reload(); await page.waitForTimeout(250); await go(page, '#/ch/tb');
    const kept = await page.evaluate(() => { const n = LECONS.filter((l) => l.ch === 'tb').length; return Object.keys(DB.ls).length === LECONS.length && document.querySelectorAll('.lcn.done').length === n; });
    if (!kept) bad.lesson.push(name + ': пройденные уроки не сохранились');
    /* every button is at least 44 px high */
    const scr = await page.evaluate(() => ['#/', '#/prog', '#/officiel', '#/exam', '#/me', '#/settings', '#/settings/code', '#/settings/move', '#/settings/copies', '#/settings/add', '#/pr', '#/mots', '#/install', '#/lab/tb', '#/lab/al', '#/lc/' + LECONS[0].id, '#/pb/' + PROBLEMS[0].id, '#/fiche/ge'].concat(CHAPTERS.map((c) => '#/ch/' + c.id), ['num', 'sheet', 'scratch'].map((k) => { const t = TOPICS.find((x) => [...Array(x.variants).keys()].some((v) => { try { return x.gen(mkRng(3), v).ans.k === k; } catch (e) { return false; } })); return t && '#/t/' + t.id; }).filter(Boolean)));
    for (const h of scr) {
      await go(page, h, 90);
      const s = await page.evaluate(() => [...document.querySelectorAll('button, a.btn, a.tlink, select, summary')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => !e.closest('[hidden]')).map((e) => [e, e.getBoundingClientRect().height]).filter(([, x]) => x > 0 && x < 43.5).map(([e, x]) => (e.textContent.trim().slice(0, 16) || e.id || e.className) + ' ' + Math.round(x)));
      if (s.length) bad.small.push(name + ' ' + h + ': ' + [...new Set(s)].slice(0, 6).join(', '));
    }
    /* small things: the line of formulas is as wide as the sheet; «fx» in one line; the icon inside the sentence; the figure that stays covers the card */
    const sh = await page.evaluate(() => { const t = TOPICS.find((x) => x.ch === 'tb' && x.inter.length); return [t.id, t.inter[0], 3]; });
    await go(page, '#/t/' + sh[0]); await page.evaluate((a) => window.__brevet.show(...a), sh); await page.waitForTimeout(80);
    const x = await page.evaluate(() => { const b = $('.xlive .xbar').getBoundingClientRect(), s = $('.xlive .xsc'), g = s.querySelector('.xgrid').getBoundingClientRect(), f = $('.xfx').getBoundingClientRect(); return { gap: Math.round(b.right - g.right), fx: f.height, sw: document.documentElement.scrollWidth - innerWidth }; });
    if (x.gap > 1) bad.look.push(name + ': строка формул шире таблицы на ' + x.gap); if (x.fx > 34) bad.look.push(name + ': fx в две строки'); if (x.sw > 0) bad.look.push(name + ': лист шире экрана');
    await go(page, '#/install'); if (await page.evaluate(() => [...document.querySelectorAll('.gsteps .ico')].some((i) => getComputedStyle(i).display !== 'inline-block'))) bad.look.push(name + ': значок рвёт фразу');
    await go(page, '#/t/ge.pythagore');
    const st = await page.evaluate(() => { window.__brevet.show('ge.pythagore', 0, 3); showSolution(); const f = $('.figw.stick'); if (!f) return null; const a = f.getBoundingClientRect(), b = $('.solbox').getBoundingClientRect(); return [Math.round(b.left - a.left), Math.round(a.right - b.right)]; });
    if (st && (st[0] < 4 || st[1] < 4)) bad.look.push(name + ': закреплённый рисунок у́же карточки (' + st.join('/') + ')');
    /* the crib: a closed section has no formulas yet, an opened one is whole, with the words to tap */
    for (const c of ['ge', 'nc']) {
      await go(page, '#/fiche/' + c);
      const r = await page.evaluate((c) => { const ds = [...document.querySelectorAll('.theory details')], F = FICHES.filter((f) => f.ch === c), early = ds.slice(1).some((d) => d.querySelector('.katex, p, .ex')); ds.slice(1).forEach((d) => d.querySelector('summary').click());
        return { n: ds.length === F.length, early, whole: ds.every((d, i) => d.open && d.querySelectorAll('.ex>div').length === ((F[i].ex || []).length) && d.querySelectorAll('.frtx p').length === (F[i].frs || []).length && (!(F[i].frs || []).length || d.querySelector('.frtx .w'))) }; }, c);
      if (r.early) bad.fiche.push(name + ' ' + c + ': закрытые разделы нарисованы заранее'); if (!r.n || !r.whole) bad.fiche.push(name + ' ' + c + ': раздел открылся не целиком');
    }
    errs.push(...er.map((e) => name + ': ' + e)); await ctx.close();
  }
  const say = (k, what) => ok(!bad[k].length, what + (bad[k].length ? ' — ' + bad[k].length + ': ' + bad[k].slice(0, 5).join('; ') : ''));
  say('tip', 'подсказка «Условие по-французски…»: целиком один раз, потом строка, по касанию раскрывается; кто видел — сразу строка');
  say('jump', 'нажали «Перевод» — название темы и шапка не сдвигаются (все темы)');
  say('dock', 'тема освоена: все три кнопки нижней панели внутри экрана'); say('twice', 'повторение пройдено: сказано один раз, ссылка дальше на месте');
  say('head', 'пробник: при прокрутке закреплена узкая строка, таймер виден всегда — и боком, и с клавиатурой'); say('lesson', 'уроки: «Дальше» внизу, широкая, на одном месте; урок проходится до конца');
  say('small', 'все кнопки не ниже 44 px'); say('look', 'строка формул, «fx», значок в «Установке», закреплённый рисунок'); say('fiche', 'шпаргалка: закрытый раздел рисуется при открытии и целиком');
  ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
}

/* every topic, every type, two seeds, with the solution open; every problem: a short equality or the coordinates of a point never take two lines,
   and nothing is wider than the screen */
async function lines({ ok, browser, url, wantDev }) {
  for (const w of LINES.filter((_, i) => wantDev(i))) {
    const [ctx, page, errs] = await start(browser, url, touch(w, 700)); await go(page, '#/t/ge.pythagore');
    const r = await page.evaluate(async (w) => {
      const out = { n: 0, eq: 0, co: 0, qe: 0, qc: 0, ex: [], wide: [] }, rg = document.createRange();
      const S = '[ \\u00a0\\u202f]', side = '(?:\\d{1,3}(?:' + S + '\\d{3})+|[^\\s=\\uFFFC]{1,9})', num = '[−-]?[\\d,]{1,5}';
      const RX = [['eq', new RegExp('(?<![^\\s(«])' + side + S + '=' + S + side + '(?:' + S + '(?:mm|cm|dm|m|km|мм|см|дм|м|км|°)(?![\\wа-я²³]))?', 'g')], ['co', new RegExp('[A-Z]\\(' + num + S + '?;' + S + num + '(?:' + S + '?;' + S + num + ')?\\)', 'g')]];
      const look = (id) => {
        out.n++; const sw = document.documentElement.scrollWidth; if (sw > w) out.wide.push(id + ' ' + sw);
        const tw = document.createTreeWalker($('#app'), NodeFilter.SHOW_ALL, { acceptNode: (n) => (n.nodeType === 1 ? (n.matches('.katex, svg, table, code, .scrs, [hidden]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : n.nodeType === 3 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
        let txt = '', last = null; const at = []; while (tw.nextNode()) { const n = tw.currentNode, b = n.parentElement.closest('p, li, .l-fr, .l-ru, .stb, .opt, div, section'); if (last && b !== last) txt += '\uFFFC'; last = b; const pv = n.previousSibling; if (pv && pv.nodeType === 1 && (pv.matches('.katex') || pv.querySelector('.katex'))) txt += '\uFFFC'; at.push([txt.length, n]); txt += n.data; }
        const where = (i) => { let k = at.length - 1; while (at[k][0] > i) k--; return [at[k][1], i - at[k][0]]; };
        const hit = { eq: false, co: false };
        for (const [k, re] of RX) { let m; re.lastIndex = 0; while ((m = re.exec(txt))) { if (m[0].length > 16 || (k === 'eq' && (/[=≈][ \u00a0]$|\uFFFC ?$/.test(txt.slice(0, m.index)) || /^[^\uFFFC.;]{0,4}[ \u00a0][=≈]|^[ \u00a0\u202f]\d/.test(txt.slice(m.index + m[0].length)) || (m[0].length > 13 && /\d[ \u00a0\u202f]$/.test(txt.slice(0, m.index)))))) continue;      /* a link of a chain, or «0,06 L = 60 000 000 mm³» longer than the line, may be cut before «=» */ out[k]++; const [a, i] = where(m.index), [b, j] = where(m.index + m[0].length - 1); rg.setStart(a, i); rg.setEnd(b, j + 1); const ys = [...rg.getClientRects()].filter((q) => q.width > 1).map((q) => (q.top + q.bottom) / 2); if (ys.length && Math.max(...ys) - Math.min(...ys) > 12) { hit[k] = true; if (out.ex.length < 6) out.ex.push(id + ' «' + m[0] + '»'); } } }
        if (hit.eq) out.qe++; if (hit.co) out.qc++;
      };
      for (const t of TOPICS) for (let v = 0; v < t.variants; v++) for (const sd of [1, 2]) { if (t.inter.includes(v)) continue; window.__brevet.show(t.id, v, sd); showSolution(); P.step = 99; renderPractice(); look(t.id + ' ' + v + '/' + sd); if (out.n % 100 === 0) await new Promise((r) => setTimeout(r)); }
      out.t = out.n; for (const q of PROBLEMS) { viewProblem(q.id, 7); look(q.id); }
      return out;
    }, w);
    console.log(`  ${w} px: заданий ${r.t}, задач ${r.n - r.t}; коротких равенств ${r.eq}, координат ${r.co}; разорвано в ${r.qe} и ${r.qc} заданиях; шире экрана ${r.wide.length}`);
    ok(!r.qe && !r.qc, `${w} px: равенства и координаты не рвутся между строками ${r.ex.join('; ')}`);
    ok(!r.wide.length, `${w} px: ничего не шире экрана ${r.wide.slice(0, 6).join('; ')}`);
    ok(!errs.length, `${w} px: без ошибок JS ${errs.slice(0, 2).join('; ')}`); await ctx.close();
  }
}
module.exports = { polish, lines };
