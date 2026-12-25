// Сцена Scratch: числа на осях, плавное движение, три скорости (раздел stage).   node tools/check.js --only=stage
const path = require('path');
async function stage({ ok, browser, PAGE_URL, WORK }) {
  console.log('Сцена Scratch:');
  const errs = [], open = async (w, h, o) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, hasTouch: w < 1200, reducedMotion: 'no-preference' }, o)), p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(PAGE_URL); await p.waitForTimeout(250);
    await p.evaluate(async () => {
      await createProfile('Тест'); document.documentElement.classList.remove('nologin'); window.__brevet.quiet();
      /* o: запустить prog на скорости spd и записать каждый кадр */
      window.__go = (prog, spd, max) => new Promise((done) => {
        localStorage.setItem('brevet:spd', spd); sxShowRun(prog, { start: { x: 0, y: 0, d: 90 } });
        const fr = [], t0 = performance.now(), box = document.querySelector('#sxRunBox'), pl = SX.__run.pl; document.querySelector('#sxRunBox [data-sp="run"]').click();
        const tick = () => {
          const m = /translate\(([-\d.]+),([-\d.]+)\) rotate\(([-\d.]+)\)(?: scale\(([\d.]+)\))?/.exec(box.querySelector('.stspr').getAttribute('transform')), l = box.querySelector('.stpen').lastChild;
          fr.push({ s: ['x', 'y', 'd'].map((n) => box.querySelector('[data-sti="' + n + '"]').textContent).join(' '), t: performance.now() - t0, x: +m[1], y: -m[2], d: +m[3], k: m[4] ? +m[4] : 1, l: l ? [+l.getAttribute('x2'), -l.getAttribute('y2')] : null, b: (box.querySelector('.sb.run') || { dataset: {} }).dataset.b });
          if (pl.mode === 'done' || performance.now() - t0 > (max || 30000)) return done({ fr, ms: performance.now() - t0, end: pl.mode === 'done', S: { x: pl.S.x, y: pl.S.y, d: pl.S.d, err: pl.S.err, lines: pl.S.lines.length }, drawn: [...box.querySelectorAll('.stpen line')].map((e) => ['x1', 'y1', 'x2', 'y2'].map((a) => +e.getAttribute(a) * (a[0] === 'y' ? -1 : 1))) });
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    });
    return p;
  };
  /* числа: на своих линиях, не мельче 12 px, друг на друга не заходят, внутри сцены */
  for (const [n, w, h, dark] of [['320', 320, 568], ['iPhone', 393, 852, 1], ['iPad', 834, 1194], ['iPad альбом', 1194, 834, 1], ['компьютер', 1440, 900]]) {
    const p = await open(w, h, { colorScheme: dark ? 'dark' : 'light', deviceScaleFactor: 2 });
    const bad = await p.evaluate(() => {
      sxShowRun(SB.prog([SB.flag(), SB.goto(120, 80)]), { start: { x: -160, y: -120, d: 90 } }); const out = [], st = document.querySelector('.stage').getBoundingClientRect(), k = st.width / 480;
      const L = [...document.querySelectorAll('.stnum span')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => ({ t: e.textContent, c: e.className, r: e.getBoundingClientRect(), f: parseFloat(getComputedStyle(e).fontSize) }));
      for (const a of L) {
        if (a.f < 12) out.push(a.t + ': мелко'); if (a.r.left < st.left || a.r.right > st.right || a.r.top < st.top || a.r.bottom > st.bottom) out.push(a.t + ': за краем');
        const v = Number(a.t.replace('−', '-'));
        if (/nx/.test(a.c) && Math.abs((a.r.left + a.r.right) / 2 - (st.left + (v + 240) * k)) > 2) out.push('x ' + a.t + ': не под своей линией'); if (/ny/.test(a.c) && Math.abs((a.r.top + a.r.bottom) / 2 - (st.top + (180 - v) * st.height / 360)) > 2) out.push('y ' + a.t + ': не у своей линии');
        for (const b of L) if (a !== b && a.r.left < b.r.right + 2 && b.r.left < a.r.right + 2 && a.r.top < b.r.bottom && b.r.top < a.r.bottom) out.push(a.t + ' и ' + b.t + ' слиплись');
      }
      if (L.filter((a) => /nx/.test(a.c)).length < 4 || L.filter((a) => /ny/.test(a.c)).length < 8) out.push('мало чисел'); return out;
    });
    ok(!bad.length, n + ': числа на осях стоят у своих линий и читаются ' + bad.slice(0, 4).join('; ')); await p.waitForTimeout(150); await p.screenshot({ path: path.join(WORK, 'stage-' + n.replace(' ', '-') + '.png') }); await p.context().close();
  }
  /* движение */
  const runs = {}, sq = 'SB.prog([SB.flag(), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnL(90)])])';
  await Promise.all(['slow', 'mid', 'fast'].map(async (s) => { const p = await open(393, 852); runs[s] = await p.evaluate(([q, s]) => window.__go((0, eval)(q), s), [sq, s]); await p.context().close(); }));
  const T = (s) => runs[s].ms / 1000;
  ok(T('slow') > 10 && T('mid') > 3.5 && T('mid') < 8 && T('fast') < 1.6 && T('slow') > 2 * T('mid'), 'квадрат: медленно ' + T('slow').toFixed(1) + ' с, средне ' + T('mid').toFixed(1) + ' с, быстро ' + T('fast').toFixed(1) + ' с');
  for (const s of ['slow', 'mid']) {
    const f = runs[s].fr; let jump = 0, turn = 0, off = 0; for (let i = 1; i < f.length; i++) { const dt = Math.max(17, f[i].t - f[i - 1].t) / 17; jump = Math.max(jump, Math.hypot(f[i].x - f[i - 1].x, f[i].y - f[i - 1].y) / dt); const a = Math.abs(f[i].d - f[i - 1].d) % 360; turn = Math.max(turn, Math.min(a, 360 - a) / dt); if (f[i].l && f[i].b && /\.b\.0$/.test(f[i].b)) off = Math.max(off, Math.hypot(f[i].l[0] - f[i].x, f[i].l[1] - f[i].y)); }
    ok(jump > 0 && jump < 12 && turn > 0 && turn < 14, s + ': идёт и поворачивает плавно, без рывков (за кадр до ' + jump.toFixed(1) + ' шага и ' + turn.toFixed(1) + '°)'); ok(off < 0.1, s + ': линия растёт прямо за спрайтом');
  }
  ok(['slow', 'mid', 'fast'].every((s) => runs[s].fr.every((f) => !/,/.test(f.s))), 'x, y и direction под сценой в движении — целые числа');
  const p = await open(393, 852);
  ok(Object.values(runs).every((r) => r.end && r.drawn.length === 4 && Math.abs(r.S.x) < 0.01 && Math.abs(r.S.y) < 0.01), 'на всех скоростях — один и тот же квадрат');
  const tp = await p.evaluate(() => window.__go(SB.prog([SB.flag(), SB.goto(-160, 100), SB.goto(120, -60)]), 'mid'));
  ok(tp.fr.every((f) => [[0, 0], [-160, 100], [120, -60]].some((q) => Math.hypot(q[0] - f.x, q[1] - f.y) < 0.1)) && tp.fr.some((f) => f.k < 0.6) && tp.fr.at(-1).k === 1, '«aller à» — прыжок с мини-анимацией, между точками спрайта не видно');
  const long = await p.evaluate(() => window.__go(SB.prog([SB.flag(), SB.pd(), SB.repeat(360, [SB.move(1), SB.turnR(1)])]), 'fast')); ok(long.end && long.ms < 6000 && long.drawn.length === 360, 'быстро: 360 повторений — ' + (long.ms / 1000).toFixed(1) + ' с');
  /* «Шаг», «Стоп», повторное «Запустить», закрытое окно, смена скорости */
  const st = await p.evaluate(async () => {
    const w = (ms) => new Promise((r) => setTimeout(r, ms)), q = (s) => document.querySelector('#sxRunBox [data-sp="' + s + '"]'), out = []; localStorage.setItem('brevet:spd', 'slow');
    sxShowRun(SB.prog([SB.flag(), SB.move(100), SB.move(50), SB.say('ok')]), {}); const pl = SX.__run.pl, lit = () => (document.querySelector('#sxRunBox .sb.run') || { dataset: {} }).dataset.b;
    q('step').click(); if (lit() !== 's.1' || pl.S.x !== 0) out.push('первый шаг'); q('step').click(); await w(300); const x = Number(document.querySelector('[data-sti="x"]').textContent.replace(',', '.')); if (!(x > 0 && x < 100) || lit() !== 's.1') out.push('шаг не виден: ' + x);
    q('step').click(); await w(60); if (pl.S.x !== 150) out.push('касание во время шага: ' + pl.S.x); q('stop').click(); if (pl.S.x !== 0 || pl.act || pl.raf || lit()) out.push('стоп');
    q('run').click(); await w(200); q('run').click(); await w(50); document.querySelector('#sxRunBox [data-spd="fast"]').click(); await w(2500); if (pl.mode !== 'done' || pl.S.x !== 150 || pl.S.out.length !== 1) out.push('повторный запуск: ' + pl.mode + ' ' + pl.S.x);
    q('run').click(); closeSheet(); await w(100); if (pl.raf) out.push('окно закрыто, а сцена работает'); return out;
  });
  ok(!st.length, '«Шаг» показывает движение, касание его заканчивает; «Стоп», повторный запуск, закрытие окна ' + st.join('; '));
  /* вопрос спрайта */
  const ask = await p.evaluate(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); localStorage.setItem('brevet:spd', 'fast'); sxShowRun(SB.prog([SB.flag(), SB.ask('n ?'), SB.move(SB.ans ? SB.ans() : { o: 'answer' })]), {}); const pl = SX.__run.pl; document.querySelector('#sxRunBox [data-sp="run"]').click(); await w(300); const f = document.querySelector('.stask'), vis = !f.hidden; f.querySelector('input').value = '70'; f.requestSubmit(); await w(500); return [vis, pl.mode, pl.S.x]; });
  ok(ask[0] && ask[1] === 'done' && ask[2] === 70, 'спрайт спрашивает, ждёт ответа и идёт дальше ' + ask.slice(1));
  /* все скрипты приложения: рисунок и конец на сцене — те же, что в проверке ответа */
  const all = await p.evaluate(async () => {
    localStorage.setItem('brevet:spd', 'fast'); const bad = []; let n = 0;
    for (const t of TOPICS.filter((x) => x.ch === 'al')) for (let vi = 0; vi < t.variants; vi++) {
      const it = t.gen(mkRng(7 + vi), vi); if (!it.run) continue; const ref = scrRunAll(it.run, Object.assign({ inputs: [] }, it.runStart)); if (ref.err || ref.asked) continue; let rnd = JSON.stringify(it.run).includes('"rand"'); if (rnd) continue; n++;
      sxShowRun(it.run, { start: it.runStart }); const pl = SX.__run.pl; pl.run(); const t0 = performance.now(); while (pl.mode !== 'done' && performance.now() - t0 < 6000) await new Promise((r) => setTimeout(r, 20));
      const L = [...document.querySelectorAll('#sxRunBox .stpen line')]; if (pl.mode !== 'done' || Math.abs(pl.S.x - ref.x) > 0.01 || Math.abs(pl.S.y - ref.y) > 0.01 || pl.S.d !== ref.d || L.length !== ref.lines.length || L.some((e, i) => Math.abs(e.getAttribute('x2') - ref.lines[i][2]) > 0.01 || Math.abs(-e.getAttribute('y2') - ref.lines[i][3]) > 0.01)) bad.push(t.id + '/' + vi + ' ' + pl.mode);
      if (performance.now() - t0 > 5000) bad.push(t.id + '/' + vi + ': долго');
    }
    return { n, bad };
  });
  ok(all.n > 10 && !all.bad.length, 'скрипты заданий (' + all.n + ') заканчиваются там же и рисуют то же ' + all.bad.slice(0, 5).join('; ')); await p.context().close();
  const r = await open(393, 852, { reducedMotion: 'reduce' }), calm = await r.evaluate(() => window.__go(SB.prog([SB.flag(), SB.move(100)]), 'mid')); ok(calm.end && calm.fr.every((f) => f.x === 0 || f.x === 100), 'на устройстве включено «Уменьшение движения» — без анимации, время то же'); await r.context().close();
  ok(!errs.length, 'без ошибок JS ' + errs.slice(0, 3).join('; '));
}
module.exports = { stage };
