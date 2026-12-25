/* ===================== PROGRESS IN THE CLOUD (owner's decision, 24.12.2026) =====================
   If the student wishes: with a personal code (the tutor gives it) the progress is also kept on the server and goes to the student's
   other devices. Without a code, without a connection and at any error of the server everything works on the device as before.
   What is sent: the personal code, a random number of the device and the progress code BRV3 without the student's name.
   Never sent: the name, the PIN, the sandboxes.

   The server keeps one record per account of a code — the whole progress — and its number, rev.
     { code, app: 'brv', device, rev, acc, data }   data — BRV3; without data it is a question «what is there?»; acc — the account
                                                     (34-accounts.js): 1 or 2, «Самостоятельно» goes without it, as an older server expects
     ← asked:   { ok: 1, rev, data }            no record yet: rev 0, data null
     ← written: { ok: 1, rev }
     ← the record on the server is newer than rev: { ok: 0, error: 'rev', rev, data } — merge (mergeDb) and send again

   A write replaces the record, so it may be sent only by a device that has already merged the record with this very number. Therefore the
   number is kept INSIDE the progress (DB.cr = [device number, rev]): a copy brought back or a failed save brings its own older number,
   the server answers «rev», and nothing newer is overwritten.

   Which accounts there are: POST /v1/accounts { code, app } → { ok: 1, acc: { 1: { updated } | null, 2, 3 } }; a server without accounts — 404 «path».

   brevet:cloud:<id> = { code, acc, dev, sum, at, err, dirty } — not in the progress, so neither the code BRV3 nor a file copy has it.
     sum — what the server holds, as a short number; at — when it was saved (ms); err — the last error; dirty — something is not sent yet
   brevet:off:<id> = { acc, tag, dev } — the code was switched off: whose progress this is. Not the code itself, only a mark to know it by.

   HOW THE COUNTS ARE ADDED (version 19). mergeDb takes the larger of two counts: 10 + 5 here and 10 + 5 on another device made 15, not 20.
   Therefore a copy remembers how much of its own the server already has, DB.cq, and what has been solved since is ADDED to the server's counts:
     b — the counts of this copy that are in the record it has merged; null — not known: then the larger count, as before
     q, bq — the number of the last write of this device, and of the one that b belongs to
     p — [number, counts] of the writes without an answer: they may or may not have arrived
     v, u — which write of every device is in the record; u — the record up to which this is not known (written by a version before 19)
   v and u travel at the end of the cloud record (cloudTail), never in the code BRV3 that people send. By v a device learns whether its write
   without an answer has arrived. Whenever it is not certain, the larger count is taken: something may stay uncounted, nothing is counted twice. */
const CLOUD_URL = 'https://trainer-sync.math-trainers.workers.dev/v1/sync';
const CLOUD_ACC_URL = CLOUD_URL.replace(/sync$/, 'accounts');
const CLOUD_APP = 'brv';
const CLOUD_MAX = 12000;     /* characters of data the server takes; a year of studies is under 4096 */

/* ---------- the personal code: 8 characters without 0/O, 1/I/L, that look alike ---------- */
const CLOUD_CYR = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', Р: 'P', С: 'C', Т: 'T', У: 'Y', Х: 'X' };
function normCloudCode(text) {
  const s = [...String(text || '').toUpperCase().replace(/[\s\-–—]/g, '')].map(c => CLOUD_CYR[c] || c).join('');
  return /^[2-9A-HJKMNP-Z]{8}$/.test(s) ? s : null;
}
const showCloudCode = s => s.slice(0, 4) + '-' + s.slice(4);
function newDevice() { const abc = 'abcdefghijklmnopqrstuvwxyz0123456789'; return [...crypto.getRandomValues(new Uint8Array(20))].map(x => abc[x % 36]).join(''); }

/* ---------- the connection of a profile ---------- */
const CLD = {};              /* profile id → its connection, read once */
const isDev = x => typeof x === 'string' && /^[a-z0-9]{8,32}$/.test(x);
function cleanCloud(c) {
  if (!isObj(c) || !normCloudCode(c.code) || !isDev(c.dev)) return null;
  const acc = c.acc === undefined ? ACC_OLD : c.acc; if (!ACCS.includes(acc)) return null;      /* before version 19 there were no accounts */
  return { code: normCloudCode(c.code), acc, dev: c.dev, sum: typeof c.sum === 'string' ? c.sum : '', at: +c.at || 0, err: typeof c.err === 'string' ? c.err : '', dirty: !!c.dirty };
}
const cloudOf = id => (id in CLD ? CLD[id] : (CLD[id] = cleanCloud(LS.get('cloud:' + id, null))));
function cloudPut(id, c) { CLD[id] = c; if (c) LS.set('cloud:' + id, c); else LS.del('cloud:' + id); }
const codeTag = code => fnv32(CLOUD_APP + code) % 65536;
const offOf = id => { const o = LS.get('off:' + id, null); return isObj(o) && ACCS.includes(o.acc) ? { acc: o.acc, tag: Number.isInteger(o.tag) ? o.tag : -1, dev: isDev(o.dev) ? o.dev : null } : null; };
/* the account whose progress the profile holds: connected now or before; 0 — none */
const accOf = id => (cloudOf(id) || offOf(id) || { acc: 0 }).acc;
const accName = id => ACC_NAMES[accOf(id)] || '';
const cloudTwin = (code, acc, but) => profiles().find(p => p.id !== but && cloudOf(p.id) && cloudOf(p.id).code === code && cloudOf(p.id).acc === acc);
const cloudBack = (code, acc) => profiles().find(p => { const o = !cloudOf(p.id) && offOf(p.id); return !!o && o.acc === acc && o.tag === codeTag(code); });
const accHere = (code, acc) => cloudTwin(code, acc) || cloudBack(code, acc);
/* the profiles of one student: all the accounts of the same code, connected or switched off */
function cloudKin(id) {
  const tag = i => { const c = cloudOf(i), o = c ? null : offOf(i); return c ? codeTag(c.code) : o ? o.tag : -1; }, mine = tag(id);
  return mine < 0 ? [id] : profiles().filter(p => p.id === id || (tag(p.id) === mine && p.name === (profOf(id) || {}).name)).map(p => p.id);
}
/* the progress of a profile: the open one, or as it lies on the device (an older format waits until its student opens it) */
const cloudDb = id => (DB && DB.id === id ? DB : (d => (isObj(d) && d.v === DBV ? d : null))(LS.get('db:' + id, null)));
const cloudRev = (db, c) => (Array.isArray(db.cr) && db.cr[0] === c.dev ? db.cr[1] : 0);
let CLOUD_MUTE = false;      /* a save made by the cloud itself */
function cloudKeep(id, db, c, rev) {
  db.cr = [c.dev, rev];
  if (db !== DB) return void LS.set('db:' + id, db);
  CLOUD_MUTE = true; try { save(); } finally { CLOUD_MUTE = false; }
}

/* ---------- what is sent ----------
   BRV3 with an empty name. The entries go in a fixed order, so that two devices with the same progress write the same code. */
function cloudNorm(db) {
  const by = o => Object.fromEntries(Object.entries(o || {}).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  const vc = by(db.vc); for (const k in vc) vc[k] = Object.assign({}, vc[k], { t: vc[k].t ? day2t(t2day(vc[k].t)) : 0 });
  return Object.assign({}, db, { name: '', sk: by(db.sk), pb: by(db.pb), ls: by(db.ls), badges: by(db.badges), vc });
}
const cloudData = db => progressCode(cloudNorm(db));
/* the settings and the profile id may differ from device to device: they travel with the progress but are not a reason to send it */
const cloudSum = db => fnv32(progressCode(Object.assign(cloudNorm(db), { id: '', kbd: false, vib: true, pinAsk: true, th: 'auto' }))).toString(36);

/* ---------- the counts: what is this device's own and not on the server yet ---------- */
const CNT_DAYS = 60;                /* days counted one by one; what is older no longer changes */
const CNT_LOG = ['ok', 'tr', 'w'];
function cloudCount(db) {
  const from = addDaysKey(todayKeyC(), -CNT_DAYS), c = { f: from, d: {}, s: {}, p: {} };
  for (const k in db.days) if (k >= from && db.days[k]) { const l = (db.log || {})[k] || {}; c.d[k] = [db.days[k], ...CNT_LOG.map(x => l[x] || 0)]; }
  for (const k in db.sk) if (db.sk[k].a) c.s[k] = db.sk[k].a;
  for (const k in db.pb) if (db.pb[k].n) c.p[k] = db.pb[k].n;
  return c;
}
const todayKeyC = () => ymd(new Date());
const NOCNT = () => ({ f: '0000-00-00', d: {}, s: {}, p: {} });
/* x − y, never below zero; days before either of them was counted — nothing */
function cntSub(x, y) {
  const o = NOCNT(), from = x.f > y.f ? x.f : y.f;
  for (const k in x.d) if (k >= from) { const z = y.d[k] || [0, 0, 0, 0], r = x.d[k].map((v, i) => Math.max(0, v - (z[i] || 0))); if (r.some(Boolean)) o.d[k] = r; }
  for (const g of ['s', 'p']) for (const k in x[g]) { const r = x[g][k] - (y[g][k] || 0); if (r > 0) o[g][k] = r; }
  o.f = from; return o;
}
function cntAdd(x, y) {
  const o = JSON.parse(JSON.stringify(x));
  for (const k in y.d) if (k >= x.f) o.d[k] = y.d[k].map((v, i) => v + ((x.d[k] || [])[i] || 0));
  for (const g of ['s', 'p']) for (const k in y[g]) o[g][k] = (x[g][k] || 0) + y[g][k];
  return o;
}
const okCnt = c => isObj(c) && isObj(c.d) && isObj(c.s) && isObj(c.p) && typeof c.f === 'string';
/* fresh: nothing has ever been solved here, so all that comes is new to the server */
const newCq = fresh => ({ q: 0, bq: 0, b: fresh ? NOCNT() : null, p: [], v: [], u: 0 });
function cqOf(db, c) {
  const x = db.cq;
  if (isObj(x) && Array.isArray(x.p) && Array.isArray(x.v)) { if (x.b && !okCnt(x.b)) x.b = null; return x; }
  /* connected before version 19: all is sent — then the server has exactly these counts */
  return (db.cq = Object.assign(newCq(false), { b: c && !c.dirty && c.sum && c.sum === cloudSum(db) ? cloudCount(db) : null }));
}
/* a progress code was pasted: what it added may already be on the server through another device — not this device's own */
function cloudPasted(db, was) {
  const x = db.cq; if (!isObj(x)) return;
  const up = cntSub(cloudCount(db), was);
  if (x.b) x.b = cntAdd(x.b, up);
  x.p.forEach(w => { w[1] = cntAdd(w[1], up); });
}
/* the code was given to someone: he may bring these answers to the server himself */
function cloudShared(db) {
  const x = db.cq; if (!isObj(x)) return;
  const now = cloudCount(db); if (x.b) x.b = now;
  x.p.forEach(w => { w[1] = now; });
}

/* ---------- the end of a cloud record: which write of every device is in it ----------
   …BRV3 without its check byte… { u32 device, varint number } × n, varint u, n, length (2 bytes), 0xC7 0x19, the check byte.
   The versions before 19 do not read what follows the last field they know. It is cut off before unpackV3: new fields of BRV3 do not meet it. */
const CLOUD_DEVS = 40;
function cloudTail(data, v, u) {
  const a = [...unb64url(data.slice(5))]; a.pop();
  const w = BW(); v = v.slice(0, CLOUD_DEVS);
  v.forEach(([d, q]) => { w.u32(d); w.vu(q); }); w.vu(u); w.u8(v.length);
  a.push(...w.a, w.a.length & 255, w.a.length >> 8, 0xC7, 0x19);
  a.push(a.reduce((s, b) => (s + b) % 251, 0));
  return 'BRV3.' + b64url(Uint8Array.from(a));
}
/* the answer of the server → a clean progress with its v and u (v null — written by a version before 19); null — cannot be read */
function cloudRead(data) {
  const m = /^BRV3\.([A-Za-z0-9_-]+)$/.exec(data || ''); if (!m) return null;
  try {
    let a = unb64url(m[1]), v = null, u = 0; const n = a.length;
    if (n > 12 && a[n - 2] === 0x19 && a[n - 3] === 0xC7) {
      const len = a[n - 5] | (a[n - 4] << 8), at = n - 5 - len;
      if (at > 7 && a.subarray(0, n - 1).reduce((s, b) => (s + b) % 251, 0) === a[n - 1]) {
        const r = BR(a.subarray(at, n - 6)), k = a[n - 6]; v = [];
        for (let i = 0; i < k; i++) { const d = r.u32(); v.push([d, r.vu()]); }
        u = r.vu(); a = Uint8Array.from([...a.subarray(0, at), a.subarray(0, at).reduce((s, b) => (s + b) % 251, 0)]);
      }
    }
    const d = sanitizeDb(unpackV3(a)); if (d) { d.v19 = v; d.u19 = u; } return d;
  } catch (e) { return null; }
}
/* the record of the server comes into a copy of the progress: the newer state of every topic, and the counts added as told above */
function cloudTake(db, c, rev, inc) {
  const x = cqOf(db, c), me = fnv32(c.dev), v = inc.v19, u = v ? inc.u19 : rev, mine = ((v || []).find(e => e[0] === me) || [0, 0])[1];
  const sent = x.p.find(w => w[0] === mine);
  let b = x.b;
  if (v && sent) b = sent[1];                                        /* the write without an answer did arrive */
  else if (mine > x.q || (mine && mine !== x.bq && mine > x.bq)) b = null;   /* an older copy was brought back: the server knows more of this device than it does itself */
  else if (x.p.length && u > cloudRev(db, c)) b = null;                 /* an older version has written meanwhile: whether ours arrived is not known */
  const now = cloudCount(db), own = b ? cntSub(now, b) : NOCNT();
  const lead = d => (d.old ? d.old.n : 0) + Object.keys(d.days).reduce((s, k) => s + d.days[k], 0), theirs = lead(inc);
  mergeInto(db, inc);
  for (const k in own.s) if (db.sk[k]) db.sk[k].a = Math.max(db.sk[k].a, ((inc.sk[k] || {}).a || 0) + own.s[k]);
  for (const k in own.p) if (db.pb[k]) db.pb[k].n = Math.max(db.pb[k].n, ((inc.pb[k] || {}).n || 0) + own.p[k]);
  for (const k in own.d) {
    if (inc.old && k < inc.old.upto) continue;                      /* the record knows that day only inside a total: the larger total stays */
    const y = inc.log[k] || {}, l = db.log[k] || (db.log[k] = { n: 0, ok: 0, tr: 0, w: 0 });
    db.days[k] = Math.max(db.days[k] || 0, (inc.days[k] || 0) + own.d[k][0]); l.n = Math.max(l.n || 0, db.days[k]);
    CNT_LOG.forEach((g, i) => { l[g] = Math.max(l[g] || 0, (y[g] || 0) + own.d[k][i + 1]); });
  }
  const all = cloudCount(db);
  Object.assign(x, { q: Math.max(x.q, mine), bq: mine, b: cntSub(all, own), p: [], v: v || [], u });
  x.b.f = all.f;
}
const hasWork = d => dbTasks(d) > 0 || ['sk', 'pb', 'vc', 'ls'].some(k => Object.keys(d[k] || {}).length > 0) || (d.exams || []).length > 0;

/* ---------- the request ---------- */
async function cloudPost(body, leaving, list) {      /* list — «which accounts are there?» */
  const text = JSON.stringify(body), res = await cloudOnce(text, leaving, 10000, list);
  /* a request sometimes hangs on its way: once more, for longer. If the first one did arrive, the server answers «rev» with our own record */
  return res.error === 'net' && !leaving && navigator.onLine !== false ? cloudOnce(text, false, 20000, list) : res;
}
async function cloudOnce(text, leaving, ms, list) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => ctl && ctl.abort(), ms);
  try {
    const r = await fetch(list ? CLOUD_ACC_URL : CLOUD_URL, { method: 'POST', body: text, headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'origin', cache: 'no-store', keepalive: !!leaving, signal: ctl ? ctl.signal : undefined });
    if (list && r.status === 404) { const e = await r.json().catch(() => null); return { ok: 0, error: e && typeof e.error === 'string' ? e.error : 'path' }; }
    const j = await r.json(), revOk = j && Number.isInteger(j.rev) && j.rev >= 0;
    if (list && j && j.ok && isObj(j.acc)) return j;
    if (j && j.ok && revOk && !list) return { ok: 1, rev: j.rev, data: typeof j.data === 'string' ? j.data : null };
    if (j && j.error === 'rev' && revOk) return { ok: 0, error: 'rev', rev: j.rev, data: typeof j.data === 'string' ? j.data : null };
    return { ok: 0, error: j && typeof j.error === 'string' && j.error !== 'rev' ? j.error : 'busy' };
  } catch (e) { return { ok: 0, error: 'net' }; } finally { clearTimeout(tm); }
}
const CLOUD_ERR = {
  net: 'Нет связи с облаком. Прогресс сохранён на устройстве и отправится сам.',
  code: 'Такого личного кода нет. Проверьте код или спросите новый у репетитора.',
  off: 'Этот личный код отключён. Спросите у репетитора.',
  devices: 'К этому коду подключено слишком много устройств. Напишите репетитору.',
  often: 'Слишком много попыток подряд. Подождите минуту.',
  data: 'Запись в облаке не читается. Она не тронута, прогресс сохранён на устройстве. Напишите репетитору.'
};
const cloudErr = e => CLOUD_ERR[e] || 'Облако сейчас не отвечает. Прогресс сохранён на устройстве и отправится сам.';
const CLOUD_STOP = ['code', 'off', 'devices', 'data'];      /* will not pass by itself: tried only at the start and by the button */

/* ---------- the exchange ----------
   how: 'force' — by the button and at the start, 'open' — the app is opened again, 'leave' — it is put away, none — by the timer */
const cloudGoing = new Set();
let cloudTm = 0, cloudFails = 0, cloudShown = () => {};      /* the screen is refreshed by 80-views.js */
async function cloudSync(id, how) {
  const c = cloudOf(id);
  if (!c || !cloudDb(id) || (how !== 'force' && CLOUD_STOP.includes(c.err)) || (cloudGoing.has(id) && how !== 'leave')) return;
  const ask = how === 'force' || how === 'open';
  if (!ask && cloudSum(cloudDb(id)) === c.sum) { if (c.dirty) { c.dirty = false; cloudPut(id, c); } return; }      /* nothing new to send */
  cloudGoing.add(id);
  let changed = false, err = 'busy';
  try {
    for (let k = 0; k < 5; k++) {
      const db = cloudDb(id), sum = cloudSum(db), rev = cloudRev(db, c), body = { code: c.code, app: CLOUD_APP, device: c.dev, rev };
      if (c.acc !== ACC_OLD) body.acc = c.acc;
      let q = 0;
      if (k > 0 || !ask) {
        if (sum === c.sum) { err = ''; break; }
        /* the write is written down before it leaves: the answer may never come */
        const x = cqOf(db, c); q = x.q + 1;
        body.data = cloudTail(cloudData(db), [[fnv32(c.dev), q], ...x.v.filter(e => e[0] !== fnv32(c.dev))], x.u);
        if (body.data.length > CLOUD_MAX) { err = 'size'; break; }
        x.q = q; x.p = x.p.slice(-5).concat([[q, cloudCount(db)]]); cloudKeep(id, db, c, rev);
      }
      const res = await cloudPost(body, how === 'leave');
      if (cloudOf(id) !== c || !cloudDb(id)) return;      /* meanwhile the code was changed or switched off */
      if (!res.ok && res.error !== 'rev') { err = res.error; break; }
      const now = cloudDb(id), x = cqOf(now, c);
      if (res.ok && body.data) {
        const w = x.p.find(e => e[0] === q);
        if (w) { x.b = w[1]; x.bq = q; x.p = x.p.filter(e => e[0] > q); x.v = [[fnv32(c.dev), q], ...x.v.filter(e => e[0] !== fnv32(c.dev))]; }
        cloudKeep(id, now, c, res.rev); c.sum = sum; continue;
      }
      /* while it was on its way, another request (the app was put away) has brought something newer */
      if (cloudRev(now, c) !== rev && res.rev < cloudRev(now, c)) continue;
      /* what the server holds */
      if (res.data == null) { c.sum = ''; if (x.b && Object.keys(x.b.d).length + Object.keys(x.b.s).length) x.b = null; x.p = []; x.v = []; x.u = 0; cloudKeep(id, now, c, res.rev); continue; }
      const inc = cloudRead(res.data); if (!inc) { err = 'data'; break; }
      const was = cloudSum(now);
      cloudTake(now, c, res.rev, inc); cloudKeep(id, now, c, res.rev); c.sum = cloudSum(inc);
      if (cloudSum(now) !== was) changed = true;
    }
  } finally { cloudGoing.delete(id); }
  if (err) cloudFails++; else { cloudFails = 0; c.at = Date.now(); }
  c.err = err; c.dirty = cloudSum(cloudDb(id)) !== c.sum; cloudPut(id, c);
  cloudShown(id, changed);
  if (c.dirty) cloudLater();
}
/* 10 seconds after an answer; when it fails — less and less often, up to 10 minutes */
function cloudLater() { if (!cloudTm) cloudTm = setTimeout(() => { cloudTm = 0; cloudAll(); }, Math.min(600000, 10000 * 2 ** Math.min(cloudFails, 6))); }
/* the student who is signed in, and the others of this device if something of theirs has not been sent */
function cloudAll(how) { profiles().forEach(p => { const c = cloudOf(p.id), open = DB && DB.id === p.id; if (c && (c.dirty || (open && how))) cloudSync(p.id, open || how === 'leave' || how === 'force' ? how : 'open'); }); }
/* called by save() */
function cloudTouch() {
  const c = !CLOUD_MUTE && cloudOf(DB.id); if (!c) return;
  if (!c.dirty) { c.dirty = true; cloudPut(DB.id, c); }
  cloudLater();
}
function cloudStart() {
  cloudAll('force');
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') cloudAll('open'); else cloudAll('leave'); });
  window.addEventListener('pagehide', () => cloudAll('leave'));
  window.addEventListener('online', () => { cloudFails = 0; cloudAll('open'); });
}

/* ---------- the accounts of a code ----------
   → { list: { 1: null | { day }, 2, 3 } }; list null — the server has no accounts yet: whatever it gets it would silently write to 3, so 1 and 2
   are not offered then; { error } */
async function cloudAccounts(code) {
  const j = await cloudPost({ code, app: CLOUD_APP }, false, true);
  if (!j.ok) return j.error === 'path' ? { list: null } : { error: j.error };
  const list = {};
  for (const a of ACCS) {
    const r = j.acc[a]; if (!isObj(r)) { list[a] = null; continue; }
    const t = typeof r.updated === 'string' ? Date.parse(r.updated) : +r.updated, ms = t < 1e11 ? t * 1000 : t;
    list[a] = { day: ms > 0 && isFinite(ms) ? ymd(new Date(ms)) : null };
  }
  return { list };
}
const CODE_BAD = 'В личном коде 8 букв и цифр, например ABCD-2345. Букв O, I, L и цифр 0, 1 в нём не бывает.';
const isProgressCode = text => /BRV\d\./i.test(String(text || ''));
const linkErr = e => (e === 'net' ? 'Нет связи с облаком. Код не сохранён — попробуйте, когда будет интернет.' : CLOUD_ERR[e] || 'Облако сейчас не отвечает. Попробуйте позже.');
/* What happens if the profile is connected to the account:
     taken — another profile has it; same — it is this one; join — the progress of the profile is added to the account;
     apart — the profile holds the progress of another account: they are never mixed, the account opens as a profile of its own */
function cloudPlan(id, code, acc) {
  if (cloudTwin(code, acc, id)) return 'taken';
  const c = cloudOf(id), o = c ? null : offOf(id);
  if (c && c.code === code && c.acc === acc) return 'same';
  return (c || (o && hasWork(cloudDb(id) || {}))) && accOf(id) !== acc ? 'apart' : 'join';
}
/* the connection of a profile to an account. One device has one number for all the accounts of a code */
function newConn(id, code, acc) {
  const o = id && !cloudOf(id) && offOf(id), back = !!o && o.acc === acc && o.tag === codeTag(code) && !!o.dev;
  const kin = profiles().map(p => cloudOf(p.id)).find(c => c && c.code === code);
  return { back, c: { code, acc, dev: back ? o.dev : kin ? kin.dev : newDevice(), sum: '', at: 0, err: '', dirty: true } };
}
/* only looks what the account holds, nothing is written: { rev, inc } (inc null — nothing yet) or { error } */
async function cloudPeek(c) {
  const body = { code: c.code, app: CLOUD_APP, device: c.dev, rev: 0 }; if (c.acc !== ACC_OLD) body.acc = c.acc;
  const res = await cloudPost(body);
  if (!res.ok && res.error !== 'rev') return { error: res.error };
  if (res.data == null) return { rev: res.rev, inc: null };
  const inc = cloudRead(res.data); return inc ? { rev: res.rev, inc } : { error: 'data' };
}
/* the open profile is connected. seen — what cloudPeek has just shown. The choice is written down first, then the progress leaves:
   a broken connection cannot leave it in two accounts. back — the same code and account as before: the count goes on from where it was */
function cloudLink(conn, seen) {
  const id = DB.id, c = conn.c;
  if (hasWork(DB)) snapshot('перед подключением облака');
  if (!conn.back) { DB.cr = null; DB.cq = newCq(!hasWork(DB) && !DB.imp); }
  if (seen && seen.inc) { cloudTake(DB, c, seen.rev, seen.inc); DB.cr = [c.dev, seen.rev]; c.sum = cloudSum(seen.inc); }
  LS.del('off:' + id); cloudPut(id, c); save();
  return cloudSync(id, 'force');
}
/* the code belongs to the student: all of its accounts on this device are switched off, the progress of each stays in its profile */
function cloudDrop() {
  const code = cloudOf(DB.id).code;
  profiles().forEach(p => { const c = cloudOf(p.id); if (!c || c.code !== code) return; LS.set('off:' + p.id, { acc: c.acc, tag: codeTag(code), dev: c.dev }); cloudPut(p.id, null); });
  save();
}
