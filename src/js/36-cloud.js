/* ===================== PROGRESS IN THE CLOUD (owner's decision, 24.12.2026) =====================
   If the student wishes: with a personal code (the tutor gives it) the progress is also kept on the server and goes to the student's
   other devices. Without a code, without a connection and at any error of the server everything works on the device as before.
   What is sent: the personal code, a random number of the device and the progress code BRV3 without the student's name.
   Never sent: the name, the PIN, the sandboxes.

   The server keeps one record per code — the whole progress — and its number, rev.
     { code, app: 'brv', device, rev, data }   data — BRV3; without data it is a question «what is there?»
     ← asked:   { ok: 1, rev, data }            no record yet: rev 0, data null
     ← written: { ok: 1, rev }
     ← the record on the server is newer than rev: { ok: 0, error: 'rev', rev, data } — merge (mergeDb) and send again

   A write replaces the record, so it may be sent only by a device that has already merged the record with this very number. Therefore the
   number is kept INSIDE the progress (DB.cr = [device number, rev]): a copy brought back or a failed save brings its own older number,
   the server answers «rev», and nothing newer is overwritten.

   brevet:cloud:<id> = { code, dev, sum, at, err, dirty } — not in the progress, so neither the code BRV3 nor a file copy has it.
     sum — what the server holds, as a short number; at — when it was saved (ms); err — the last error; dirty — something is not sent yet */
const CLOUD_URL = 'https://trainer-sync.math-trainers.workers.dev/v1/sync';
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
function cleanCloud(c) {
  if (!isObj(c) || !normCloudCode(c.code) || !/^[a-z0-9]{8,32}$/.test(c.dev)) return null;
  return { code: normCloudCode(c.code), dev: c.dev, sum: typeof c.sum === 'string' ? c.sum : '', at: +c.at || 0, err: typeof c.err === 'string' ? c.err : '', dirty: !!c.dirty };
}
const cloudOf = id => (id in CLD ? CLD[id] : (CLD[id] = cleanCloud(LS.get('cloud:' + id, null))));
function cloudPut(id, c) { CLD[id] = c; if (c) LS.set('cloud:' + id, c); else LS.del('cloud:' + id); }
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
/* the answer of the server → a clean progress, null — cannot be read */
function cloudRead(data) {
  const m = /^BRV3\.([A-Za-z0-9_-]+)$/.exec(data || ''); if (!m) return null;
  try { return sanitizeDb(unpackV3(unb64url(m[1]))); } catch (e) { return null; }
}
const hasWork = d => dbTasks(d) > 0 || ['sk', 'pb', 'vc', 'ls'].some(k => Object.keys(d[k] || {}).length > 0) || (d.exams || []).length > 0;

/* ---------- the request ---------- */
async function cloudPost(body, leaving) {
  const text = JSON.stringify(body), res = await cloudOnce(text, leaving, 10000);
  /* a request sometimes hangs on its way: once more, for longer. If the first one did arrive, the server answers «rev» with our own record */
  return res.error === 'net' && !leaving && navigator.onLine !== false ? cloudOnce(text, false, 20000) : res;
}
async function cloudOnce(text, leaving, ms) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => ctl && ctl.abort(), ms);
  try {
    const r = await fetch(CLOUD_URL, { method: 'POST', body: text, headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'origin', cache: 'no-store', keepalive: !!leaving, signal: ctl ? ctl.signal : undefined });
    const j = await r.json(), revOk = j && Number.isInteger(j.rev) && j.rev >= 0;
    if (j && j.ok && revOk) return { ok: 1, rev: j.rev, data: typeof j.data === 'string' ? j.data : null };
    if (j && j.error === 'rev' && revOk) return { ok: 0, error: 'rev', rev: j.rev, data: typeof j.data === 'string' ? j.data : null };
    return { ok: 0, error: j && typeof j.error === 'string' && j.error !== 'rev' ? j.error : 'busy' };
  } catch (e) { return { ok: 0, error: 'net' }; } finally { clearTimeout(tm); }
}
const CLOUD_ERR = {
  net: 'Нет связи с облаком. Прогресс сохранён на устройстве и отправится сам.',
  code: 'Такого личного кода нет. Проверь код или спроси новый у репетитора.',
  off: 'Этот личный код отключён. Спроси у репетитора.',
  devices: 'К этому коду подключено слишком много устройств. Напиши репетитору.',
  often: 'Слишком много попыток подряд. Подожди минуту.',
  data: 'Запись в облаке не читается. Она не тронута, прогресс сохранён на устройстве. Напиши репетитору.'
};
const cloudErr = e => CLOUD_ERR[e] || 'Облако сейчас не отвечает. Прогресс сохранён на устройстве и отправится сам.';
const CLOUD_STOP = ['code', 'off', 'devices', 'data'];      /* will not pass by itself: tried only at the start and by the button */

/* ---------- the exchange ----------
   how: 'force' — by the button and at the start, 'open' — the app is opened again, 'leave' — it is put away, none — by the timer */
const cloudGoing = new Set();
let cloudTm = 0, cloudFails = 0, cloudShown = () => {};      /* the screen is refreshed by 80-views.js */
async function cloudSync(id, how) {
  const c = cloudOf(id);
  if (!c || !cloudDb(id) || (how !== 'force' && CLOUD_STOP.includes(c.err)) || (cloudGoing.has(c.dev) && how !== 'leave')) return;
  const ask = how === 'force' || how === 'open';
  if (!ask && cloudSum(cloudDb(id)) === c.sum) { if (c.dirty) { c.dirty = false; cloudPut(id, c); } return; }      /* nothing new to send */
  cloudGoing.add(c.dev);
  let changed = false, err = 'busy';
  try {
    for (let k = 0; k < 5; k++) {
      const db = cloudDb(id), sum = cloudSum(db), rev = cloudRev(db, c), body = { code: c.code, app: CLOUD_APP, device: c.dev, rev };
      if (k > 0 || !ask) {
        if (sum === c.sum) { err = ''; break; }
        body.data = cloudData(db); if (body.data.length > CLOUD_MAX) { err = 'size'; break; }
      }
      const res = await cloudPost(body, how === 'leave');
      if (cloudOf(id) !== c || !cloudDb(id)) return;      /* meanwhile the code was changed or switched off */
      if (!res.ok && res.error !== 'rev') { err = res.error; break; }
      if (res.ok && body.data) { cloudKeep(id, cloudDb(id), c, res.rev); c.sum = sum; continue; }
      /* what the server holds */
      if (res.data == null) { c.sum = ''; cloudKeep(id, cloudDb(id), c, res.rev); continue; }
      const inc = cloudRead(res.data); if (!inc) { err = 'data'; break; }
      const now = cloudDb(id), was = cloudSum(now);
      mergeInto(now, inc); cloudKeep(id, now, c, res.rev); c.sum = cloudSum(inc);
      if (cloudSum(now) !== was) changed = true;
    }
  } finally { cloudGoing.delete(c.dev); }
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

/* ---------- to connect: first ask the server what it holds, then — perhaps after the student has seen it — cloudLink ----------
   → { err } or { c, inc }: inc — the progress on the server, null when there is none. Nothing is changed on the device yet. */
async function cloudAsk(text, id) {
  const code = normCloudCode(text);
  if (!code) return { err: 'В личном коде 8 букв и цифр, например ABCD-2345. Букв O, I, L и цифр 0, 1 в нём не бывает.' };
  const twin = profiles().find(p => p.id !== id && cloudOf(p.id) && cloudOf(p.id).code === code);
  if (twin) return { err: 'Этот код уже у ученика «' + twin.name + '» на этом устройстве. У каждого ученика свой код.' };
  const c = { code, dev: newDevice(), sum: '', at: 0, err: '', dirty: true };
  const res = await cloudPost({ code, app: CLOUD_APP, device: c.dev, rev: 0 });
  if (!res.ok && res.error !== 'rev') return { err: res.error === 'net' ? 'Нет связи с облаком. Код не сохранён — попробуй, когда будет интернет.' : CLOUD_ERR[res.error] || 'Облако сейчас не отвечает. Попробуй позже.' };
  if (res.data == null) return { c, inc: null };
  const inc = cloudRead(res.data);
  return inc ? { c, inc } : { err: CLOUD_ERR.data };
}
/* the open profile is connected; inc is merged into it. The first exchange follows at once */
function cloudLink(c, inc) {
  if (hasWork(DB)) snapshot('перед подключением облака');
  if (inc) mergeInto(DB, inc);
  DB.cr = null; cloudPut(DB.id, c); save();
  return cloudSync(DB.id, 'force');
}
function cloudDrop() { cloudPut(DB.id, null); DB.cr = null; save(); }
