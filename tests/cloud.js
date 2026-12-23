// Облако: что уходит на сервер, объединение устройств, потерянные запросы и ответы, возврат копии, сбой записи, случайные истории.
// К настоящему серверу не обращается (вместо него — tests/fake-sync.js).   node tests/cloud.js [-v]
const fs = require('fs'), path = require('path'), vm = require('vm');
const { webcrypto } = require('crypto');
const load = require('./load');
const { fakeSync } = require('./fake-sync');
const CODE = 'ABCD2345', CODE2 = 'EFGH6789';
let fails = 0, seed = 11, clock = new Date(2026, 11, 24, 10, 0, 0).getTime();
const ok = (c, what) => { if (!c || process.argv.includes('-v')) console.log((c ? '  ✓ ' : '  ✗ ') + what); if (!c) fails++; return c; };
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), int = (n) => Math.floor(rnd() * n);
let S = fakeSync([CODE, CODE2]), net = 'ok', mid = null;      /* net: ok | off — запрос не дошёл | lost — ответ потерялся */

/* устройство: ядро приложения в своей области, со своей памятью */
function device() {
  const A = load(), ctx = A.ctx, D = { mem: {}, full: false };
  class Clock extends Date { constructor(...a) { if (a.length) super(...a); else super(clock); } static now() { return clock; } }
  Object.assign(ctx, {
    Date: Clock, crypto: webcrypto, navigator: {}, TextEncoder, TextDecoder, btoa, atob, Blob, Response, AbortController, setTimeout: () => 1, clearTimeout() {}, setInterval() {},
    document: { addEventListener() {}, visibilityState: 'visible' }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }),
    localStorage: { getItem: (k) => (k in D.mem ? D.mem[k] : null), setItem: (k, v) => { if (D.full && k.startsWith('brevet:db')) throw new Error('quota'); D.mem[k] = String(v); }, removeItem: (k) => { delete D.mem[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: async (u, o) => {
      if (net === 'off') throw new Error('net');
      const r = S.handle(o.body); if (mid) { const f = mid; mid = null; f(); }
      if (net === 'lost') throw new Error('net');
      return { json: async () => JSON.parse(JSON.stringify(r.json)) };
    },
  });
  const run = (f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'js', f), 'utf8'), ctx, { filename: f });
  ['30-store.js', '32-code.js', '36-cloud.js', '50-learn.js'].forEach(run);
  vm.runInContext('celebrate = () => {}; this.__D = { createProfile, openProfile, signOut, save, record, snaps, migrate, dbTasks, cloudAsk, cloudLink, cloudDrop, cloudSync, cloudOf, cloudSum, cloudData, cloudRead, cloudRev, normCloudCode, showCloudCode, newDb, sanitizeDb, mergeInto, progressCode, readCode, applyIncoming, exportData: () => JSON.stringify(backupData()), clearCache: () => { for (const k in CLD) delete CLD[k]; }, get DB() { return DB; }, set DB(v) { DB = v; } };'.replace('celebrate = () => {}; ', 'var celebrate = () => {}; '), ctx);
  return Object.assign(D, { A, x: ctx.__D });
}
const DEV = [0, 1, 2].map(device), TOP = DEV[0].A.TOPICS.map((t) => t.id), PB = DEV[0].A.PROBLEMS.map((p) => p.id), LEM = ['triangle', 'droite'];
const fresh = async (i, name) => { const d = DEV[i]; d.mem = {}; d.full = false; d.x.clearCache(); d.x.DB = null; await d.x.createProfile(name || 'Аня', '1357'); return d; };
let GAP = 0;      /* ms between the answers; 0 — a minute */
const n = (d) => d.x.dbTasks(d.x.DB), id = (d) => d.x.DB.id;
/* ответы: k раз подряд, каждый — через минуту */
const solve = (d, k, t, right) => { for (let i = 0; i < k; i++) { clock += GAP || 61000; d.x.record(t == null ? TOP[int(40)] : TOP[t], right == null ? rnd() < 0.75 : right, { sec: 20 + int(60) }); } };
const sync = (d, how) => d.x.cloudSync(id(d), how || 'force');
const link = async (d, code) => { const r = await d.x.cloudAsk(code || CODE, id(d)); if (!r.err) await d.x.cloudLink(r.c, r.inc); return r; };
const reload = (d) => { const i = id(d); d.x.DB = null; d.x.clearCache(); d.x.openProfile(i); };
const settled = () => new Promise((r) => setImmediate(() => setImmediate(() => setImmediate(r))));
const c = (d) => d.x.cloudOf(id(d));
const topic = (d, t) => d.x.DB.sk[TOP[t]] || {};

(async () => {
  const X = DEV[0].x;
  ok(X.normCloudCode(' abcd-2345 ') === CODE && X.normCloudCode('авсd 2345') === CODE && ['', 'ABCD', 'ABCD0345', 'ABCDO345', 'ABCD23456', null].every((s) => X.normCloudCode(s) === null) && X.showCloudCode(CODE) === 'ABCD-2345', 'личный код: дефис, пробелы, русские буквы; неверный не проходит');

  { /* два устройства */
    S = fakeSync([CODE]); const a = await fresh(0, 'Аня'); solve(a, 10); const r = await link(a);
    ok(!r.err && r.inc === null && n(a) === 10 && S.users.get(CODE).rev === 1, 'подключение: записи нет — прогресс ушёл, на устройстве всё на месте');
    const b = await fresh(1, 'Аня'), rb = await link(b);
    ok(rb.inc && rb.inc.src === id(a) && n(b) === 10, 'второе устройство получило весь прогресс');
    solve(a, 6, 5, true); await sync(a); await sync(b);
    ok(topic(b, 5).s >= 6, 'серия видна на втором устройстве');
    solve(b, 1, 5, true); ok(topic(b, 5).m === 1, 'и продолжается: 6 + 1 — тема освоена'); await sync(b); await sync(a);
    ok(topic(a, 5).m === 1 && n(a) === 17 && n(b) === 17, 'освоение и счёт (17) — на обоих');
    clock += 864e5 * 4; solve(b, 1, 5, false); await sync(b); await sync(a); ok(topic(a, 5).m === 0 && topic(a, 5).s === 0, 'ошибка на повторении возвращает тему в работу на обоих');
    const rev = S.users.get(CODE).rev; for (let i = 0; i < 4; i++) { await sync(a); await sync(b); reload(a); await settled(); }
    ok(S.users.get(CODE).rev === rev, 'ничего нового — ничего не записывается');
    a.x.DB.kbd = true; a.x.DB.th = 'dark'; a.x.save(); await sync(a); await sync(b);
    ok(S.users.get(CODE).rev === rev && b.x.DB.kbd === false && b.x.DB.th === '', 'настройки одного устройства не меняют другое');
    const all = S.requests.join('\n'), codes = S.requests.map((t) => JSON.parse(t)).filter((q) => q.data);
    ok(codes.length && codes.every((q) => q.data.startsWith('BRV3.') && !Buffer.from(q.data.slice(5), 'base64url').includes(Buffer.from('Аня'))) && !/Аня|1357|"name"/.test(all) && S.requests.every((t) => Object.keys(JSON.parse(t)).every((k) => ['code', 'app', 'device', 'rev', 'data'].includes(k))), 'на сервер уходят только код, приложение, устройство, номер и BRV3 — без имени и PIN');
    const mine = a.x.progressCode(); ok((await a.x.readCode(mine)).name === 'Аня' && !Buffer.from(mine.slice(5), 'base64url').includes(CODE) && !a.x.exportData().includes(CODE) && !JSON.stringify(a.x.snaps(id(a))).includes(CODE), 'обычный код — с именем, как раньше; личного кода нет ни в нём, ни в файле, ни в копиях');
  }
  { /* два устройства в пределах одной минуты: в коде время — до минуты, округлённая запись не должна проиграть прежней */
    S = fakeSync([CODE]); clock = Math.ceil(clock / 60000) * 60000 + 5000; const a = await fresh(0), b = await fresh(1); GAP = 1500; solve(a, 6, 1, true); a.x.DB.vc.triangle = { n: 1, t: clock, s: 0, due: clock + 864e5 }; a.x.save(); await link(a); await link(b);
    solve(b, 1, 1, true); b.x.DB.vc.triangle = { n: 1, t: clock, s: 1, due: clock + 3 * 864e5 }; b.x.save(); await sync(b); GAP = 0; const mid1 = c(b).at; await sync(a); await sync(b);
    ok(mid1 && topic(a, 1).m === 1 && topic(b, 1).m === 1 && topic(a, 1).s === 7 && a.x.DB.vc.triangle.s === 1 && b.x.DB.vc.triangle.s === 1, 'второе устройство освоило тему и повторило слово через несколько секунд — первое это не отменяет');
  }
  { /* одновременная запись, ответы во время запроса, потерянный ответ */
    S = fakeSync([CODE]); const a = await fresh(0), b = await fresh(1); solve(a, 3, 1); await link(a); await link(b);
    solve(a, 5, 2, true); solve(b, 4, 3, true); await sync(a, 'leave'); await sync(b, 'leave'); await sync(a);
    ok(topic(a, 3).a === 4 && topic(a, 2).a === 5 && topic(b, 2).a === 5 && topic(b, 3).a === 4, 'разные темы на двух устройствах без связи между ними — сохранились обе');
    solve(a, 1, 6, true); mid = () => solve(a, 2, 6, true); await sync(a, 'leave');
    ok(topic(a, 6).a === 3 && !c(a).dirty && a.x.cloudRead(S.users.get(CODE).data).sk[TOP[6]].a === 3, 'ответы, данные во время запроса, не пропали и тоже ушли');
    solve(a, 2, 7, true); net = 'lost'; await sync(a, 'leave'); ok(c(a).err === 'net' && c(a).dirty && topic(a, 7).a === 2, 'ответ сервера потерялся — прогресс на месте, отметка «не отправлено»');
    net = 'ok'; const rev = S.users.get(CODE).rev; await sync(a); ok(!c(a).err && !c(a).dirty && S.users.get(CODE).rev === rev && topic(a, 7).a === 2, 'повторная отправка узнаёт свою же запись: ничего не удвоилось и не переписано');
  }
  { /* возврат копии и сбой записи не затирают сервер */
    S = fakeSync([CODE]); const a = await fresh(0); solve(a, 5, 1, true); await link(a); const old = JSON.parse(a.mem['brevet:db:' + id(a)]);
    solve(a, 9, 2, true); await sync(a);
    a.x.DB = Object.assign(a.x.migrate(JSON.parse(JSON.stringify(old))), { id: id(a) }); a.x.save(); solve(a, 1, 4, true); await sync(a, 'leave');
    ok(topic(a, 2).a === 9 && topic(a, 4).a === 1 && a.x.cloudRead(S.users.get(CODE).data).sk[TOP[2]].a === 9, 'вернули старую копию — то, что было в облаке, добавилось, запись не затёрта');
    a.full = true; solve(a, 3, 8, true); await sync(a, 'leave'); a.full = false; reload(a); await settled(); ok(topic(a, 8).a === 3, 'память устройства отказала, приложение перезапустили — ответы вернулись из облака');
    solve(a, 1, 9, true); await sync(a); ok(a.x.cloudRead(S.users.get(CODE).data).sk[TOP[8]].a === 3, 'и на сервере целы');
    S.users.get(CODE).data = null; S.users.get(CODE).rev = 0; await sync(a); ok(S.users.get(CODE).rev === 1 && n(a) === a.x.dbTasks(a.x.cloudRead(S.users.get(CODE).data)), 'запись на сервере исчезла — отправилась заново целиком');
  }
  { /* отказы */
    S = fakeSync([CODE, CODE2]); const a = await fresh(0); solve(a, 5);
    ok(/8 букв/.test((await link(a, 'ABC')).err) && /Такого личного кода нет/.test((await link(a, 'WXYZ2345')).err) && !c(a), 'короткий и неизвестный код — понятная ошибка, профиль не подключён');
    net = 'off'; ok(/Нет связи/.test((await link(a)).err) && !c(a), 'нет связи — код не сохранён'); net = 'ok';
    await link(a); solve(a, 4); S.users.get(CODE).off = true; const was = n(a); await sync(a); ok(n(a) === was && c(a).err === 'off', 'код отключён — прогресс на устройстве тот же');
    const k = S.requests.length; await sync(a, 'open'); await sync(a); S.users.get(CODE).off = false; ok(S.requests.length === k + 1, 'при отключённом коде сервер лишний раз не спрашиваем'); await sync(a); ok(!c(a).err && !c(a).dirty, 'включили — дошло');
    for (const bad of ['BRV3.AAAA', 'BRV4.' + 'A'.repeat(50), 'BRV3.<b>', 'привет']) { S.users.get(CODE).data = bad; S.users.get(CODE).rev++; solve(a, 1); const m = n(a); await sync(a); await sync(a, 'leave'); if (!ok(n(a) === m && c(a).err === 'data' && S.users.get(CODE).data === bad, 'запись, которую не прочитать, не трогаем: ' + bad.slice(0, 9))) break; }
    a.x.cloudDrop(); const q = S.requests.length; solve(a, 3); await sync(a); ok(!c(a) && S.requests.length === q, 'отключили — ничего не уходит');
    S.users.get(CODE).data = null; await link(a, CODE2); ok(n(a) === a.x.dbTasks(a.x.cloudRead(S.users.get(CODE2).data)), 'подключили другой код — весь прогресс ушёл туда');
    const i1 = id(a); await a.x.createProfile('Ваня', null); ok(/уже у ученика «Аня»/.test((await link(a, CODE2)).err), 'тот же код второму ученику устройства нельзя');
    a.x.openProfile(i1); await settled(); net = 'off'; solve(a, 2, 20, true); a.x.signOut(); await settled(); net = 'ok';
    await a.x.cloudSync(i1, 'open'); ok(a.x.cloudRead(S.users.get(CODE2).data).sk[TOP[20]].a >= 2, 'ученик вышел без связи — его ответы уходят потом, и без входа в профиль');
  }
  { /* размер: год занятий */
    const d = X.newDb('Мила'); TOP.concat(PB).forEach((t, i) => { if (i < TOP.length) d.sk[t] = { a: 150, c: 100, s: 7, m: 1, t: clock - i * 6e5, d: 0, r: '11111111', md: clock - 9e8, rv: 3, due: clock + 9e8, tm: 90 }; else d.pb[t] = { n: 3, best: 0.67, last: 0.5, t: clock }; });
    const len = X.cloudData(d).length; ok(len < 12000, 'все темы и задачи: ' + len + ' знаков (< 12 000)');
    const back = X.cloudRead(X.cloudData(d)); ok(X.cloudSum(back) === X.cloudSum(d), 'прочитанная запись — та же самая');
  }
  /* случайная жизнь трёх устройств: потерянные запросы и ответы, перезапуски, копии, переподключения. В конце у всех одно и то же,
     и по каждой теме — не меньше ответов, чем было на любом устройстве */
  let good = 0; const N = 150;
  for (let k = 0; k < N; k++) {
    S = fakeSync([CODE]); net = 'ok'; const best = {}, ds = [await fresh(0), await fresh(1), await fresh(2)];
    const note = (d) => { for (const t in d.x.DB.sk) best[t] = Math.max(best[t] || 0, d.x.DB.sk[t].a); };
    solve(ds[0], int(12)); note(ds[0]); for (const d of ds) await link(d);
    let copy = null;
    for (let s = 0; s < 25; s++) {
      const d = ds[int(3)], w = int(12); clock += int(4) * 36e5; GAP = [0, 2000, 15000][int(3)];
      if (w < 5) {
        solve(d, 1 + int(5)); const D = d.x.DB, l = LEM[int(2)], p = PB[int(3)], v = D.vc[l], q = D.pb[p] || { n: 0, best: 0 }, f = int(5) / 4;
        if (int(3) === 0) D.vc[l] = { n: (v ? v.n : 0) + int(2) || 1, t: clock, s: int(4), due: clock + int(9) * 864e5 };
        if (int(3) === 0) D.pb[p] = { n: q.n + 1, best: Math.max(q.best, f), last: f, t: clock };
        if (int(8) === 0) D.diag = { at: clock, n: 12, ok: int(13) };
        d.x.save();
      }
      else if (w < 8) { net = ['ok', 'ok', 'off', 'lost'][int(4)]; if (rnd() < 0.3) mid = () => solve(d, 1 + int(2)); await sync(d, ['force', 'leave', 'open'][int(3)]); mid = null; net = 'ok'; }
      else if (w === 8) { reload(d); await settled(); }
      else if (w === 9) copy = { d, db: JSON.stringify(d.x.DB) };
      else if (w === 10 && copy) { note(copy.d); await sync(copy.d); copy.d.x.DB = Object.assign(copy.d.x.migrate(JSON.parse(copy.db)), { id: id(copy.d) }); copy.d.x.save(); copy = null; }
      else if (w === 11) { await sync(d); await link(d); }
      note(d);
    }
    for (let r = 0; r < 3; r++) for (const d of ds) await sync(d);
    const sums = ds.map((d) => d.x.cloudSum(d.x.DB)), srv = X.cloudSum(X.cloudRead(S.users.get(CODE).data));
    const lost = Object.keys(best).filter((t) => ds.some((d) => (d.x.DB.sk[t] || {}).a !== best[t]));
    if (sums.every((x) => x === srv) && !lost.length) good++; else if (fails < 3) ok(false, `история ${k}: ${sums.join(' ')} / ${srv}; потеряно: ${lost.join(', ')}`);
  }
  ok(good === N, `${N} случайных историй на трёх устройствах: сошлось ${good}`);
  console.log(fails ? `\nНе прошло: ${fails}` : `\nВсё прошло (${N} случайных историй на трёх устройствах сошлись)`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
