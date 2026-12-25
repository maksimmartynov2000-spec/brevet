/* ===================== UPDATE IN THE BACKGROUND (from the pages-template) =====================
   sw.js downloads a new version while the app is in use: nothing is shown and nothing is reloaded under the fingers.
   Once downloaded it is switched on when the app is put away; if that was too early — when the student comes back;
   or by itself at the next start. The screen and the scroll come back to their places, without the splash. */
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';      /* the mark of the build — for the update only */
const VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || '—';  /* a whole number — for people */
const UPD_ON = !!BUILD && BUILD !== 'dev' && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
const BASE = new URL('./', location.href).pathname;      /* the address of the app: on github.io every app has its own keys */
const sess = {
  get(k) { try { return JSON.parse(sessionStorage.getItem('app:' + BASE + ':' + k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem('app:' + BASE + ':' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { sessionStorage.removeItem('app:' + BASE + ':' + k); } catch (e) { /* no storage */ } }
};
let updNew = '';             /* the mark of the downloaded version that waits to be switched on */
let updReg = null;

/* the cursor waits in the answer field by itself when a task opens: while the field is empty the student is not typing yet */
const idleField = a => a.matches('#app input[data-field]') && !a.value;
function isBusy() {
  const a = document.activeElement;
  if (a && (a.matches('input, textarea, select') || a.isContentEditable) && !a.readOnly && !idleField(a)) return true;
  try { return !!window.appBusy(); } catch (e) { return true; }      /* not clear whether busy — do not disturb */
}
/* which version is on the device — sw.js answers */
function updAsk() {
  const c = navigator.serviceWorker.controller; if (!c) return;
  const ch = new MessageChannel();
  ch.port1.onmessage = e => {
    updNew = typeof e.data === 'string' && e.data !== BUILD ? e.data : '';
    if (document.visibilityState !== 'visible') updGo();
  };
  c.postMessage('build', [ch.port2]);
}
/* Is there a newer version on the site: the browser compares the short sw.js, the rest is downloaded only if there is one.
   → true — there is, false — no, null — could not check */
async function updCheck() {
  if (!UPD_ON || navigator.onLine === false) return null;
  try {
    if (updReg) await updReg.update();
    else { updReg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); updAsk(); }
    return !!(updNew || (updReg.active && (updReg.installing || updReg.waiting)));
  } catch (e) { return null; }
}
/* the address without the service mark (v=… was put by the versions before 16); the other parameters (?scene=3) stay */
const updQuery = () => location.search.slice(1).split('&').filter(p => p && !/^(app-v=|v=\d{4}-\d\d-\d\d(·|%C2%B7))/i.test(p));

function updGo() {
  if (!updNew || isBusy()) return false;
  const was = sess.get('upd');
  if (was && was.to === updNew && Date.now() - was.at < 600000) return false;      /* tried just now and the version is still the same: no going round in circles */
  if (DB && !save()) return false;
  let screen;
  try { screen = window.appScreen.save(); } catch (e) { return false; }      /* the screen cannot be kept — the version is switched on at the next start */
  if (!sess.set('back', { screen, y: Math.round(window.scrollY), at: Date.now() }) || !sess.set('upd', { to: updNew, at: Date.now() })) return false;
  location.replace(location.pathname + '?' + updQuery().concat('app-v=' + encodeURIComponent(updNew)).join('&') + location.hash);
  return true;
}
/* opened after an update: the screen and the scroll come back */
async function updBack() {
  const back = sess.get('back'); sess.del('back');
  const q = updQuery().join('&');
  if (location.search.slice(1) !== q) { try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) { /* fine */ } }
  if (!window.appUpdated || !back || Date.now() - back.at > 864e5) return;
  try { const wait = back.screen == null ? null : window.appScreen.restore(back.screen); if (wait && wait.then) await wait; } catch (e) { /* the first screen stays */ }
  window.scrollTo({ top: back.y || 0, behavior: 'instant' });
}
/* called when the first screen is drawn */
function updStart() {
  updBack();
  if (!UPD_ON) return;
  navigator.serviceWorker.addEventListener('controllerchange', updAsk);
  updCheck();
  /* from the home screen the app is often not opened anew but goes on from where it was — it would not look for a new version by itself */
  document.addEventListener('visibilitychange', () => { if (!updGo() && document.visibilityState === 'visible') updCheck(); });
  window.addEventListener('pageshow', e => { if (e.persisted && !updGo()) updCheck(); });
  window.addEventListener('online', updCheck);
  setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
}
async function updManual() {
  if (!UPD_ON) return toast('Проверка работает только на сайте');
  toast('Проверяю…', 1200);
  const r = await updCheck();
  toast(r === null ? 'Не получилось проверить. Есть ли интернет?' : r ? 'Есть новая версия — включится, когда свернёшь приложение' : 'Это последняя версия', 3500);
}

/* ---------- what the app tells the update ----------
   No update while: the splash is on; a sheet or a congratulation is open; the share menu is open; a PDF is being made; the personal code is
   being typed or checked; a mock exam, a lesson or a sandbox is on screen; an answer has been begun or something is written on the draft;
   the progress cannot be saved on the device (it would be lost with the page). */
{
  const was = window.appBusy;
  const begun = (vals, done) => !done && Object.values(vals || {}).some(v => v != null && v !== '');
  const typing = () => {
    if ($$('#inCloud, #inNew, #inRen').some(i => i.value) || MORE.show || MORE.other || MORE.off) return true;
    if (DRAFT && DRAFT.el.isConnected && DRAFT.lines.length) return true;
    if (/^#\/t\//.test(location.hash) && P && P.it) return begun(P.vals, P.done) || (!P.done && WIDEQ(P.it));
    if (/^#\/pb\//.test(location.hash) && Q2) return Q2.st.some(S => begun(S.vals, S.done));
    return false;
  };
  window.appBusy = () => !splashGone || SAVE_FAIL || SHARING > 0 || CLOUD_UI.busy || entryWait || entryMaking || LINKING || !!ME.wait || !!$('#sheet') || !!$('.cele') || !!was() || typing();
}
/* The student's screen: the address says which one it is, the rest is what the address does not know — the very same task with its answer,
   the steps open, «Перевод», the search, the sheet being chosen for printing. restore gets what the previous version kept: what is unknown is skipped. */
const itSum = it => fnv32(JSON.stringify(it));
const PKEEP = ['mode', 'id', 'vi', 'seed', 'vals', 'tries', 'hint', 'sol', 'done', 'ok', 'fb', 'rec', 'step', 'tr', 'trc', 'tip', 'tipAll', 'due', 'sec', 'timed', 'marks', 'ev', 'n', 'xl', 'xt'];
window.appScreen = {
  save() {
    const h = location.hash, s = { who: DB ? DB.id : null, hash: h };
    if (/^#\/t\//.test(h) && P && P.it) { s.p = { sum: itSum(P.it), ago: Date.now() - P.t0 - P.away - (P.hid ? Date.now() - P.hid : 0) }; PKEEP.forEach(k => { s.p[k] = P[k]; }); }
    if (/^#\/pb\//.test(h) && Q2) s.q = { id: Q2.id, seed: Q2.seed, sum: itSum(Q2.p), tr: Q2.tr, trc: Q2.trc, saved: Q2.saved, st: Q2.st };
    if (h === '#/prog' && $('#pq')) s.pq = $('#pq').value;
    if (h === '#/mots/rev' && WREV) s.rev = WREV;
    if (/^#\/pr(\/|$)/.test(h)) { s.prb = PRB; s.pro = PRO; }
    if (h === '#/officiel') s.tr = OFFTR;
    if (h === '#/exam/res') s.tr = RESTR;
    if ($('#rdHow')) s.how = !$('#rdHow').hidden;
    s.open = $$('#app details').map(d => d.open);
    return s;
  },
  restore(s) {
    if (!isObj(s) || s.hash !== location.hash || s.who !== (DB ? DB.id : null)) return;
    const num = x => typeof x === 'number' && isFinite(x);
    if (isObj(s.p) && P && TP(s.p.id) && num(s.p.seed) && num(s.p.vi) && isObj(s.p.vals) && (s.p.mode === P.mode)) {
      let it = null; try { it = TP(s.p.id).gen(mkRng(s.p.seed), s.p.vi); } catch (e) { /* the type is no longer there */ }
      /* the new version asks this question in another way: a fresh task stays on screen, the answer given before is already counted */
      if (it && itSum(it) === s.p.sum) {
        PKEEP.forEach(k => { P[k] = s.p[k]; });
        Object.assign(P, { it, t0: Date.now() - Math.max(0, +s.p.ago || 0), away: 0, hid: document.visibilityState === 'hidden' ? Date.now() : 0, switched: null });
        renderPractice(true);
      }
    }
    if (isObj(s.q) && Q2 && s.q.id === Q2.id && num(s.q.seed) && Array.isArray(s.q.st)) {
      let p = null; try { p = PB(s.q.id).gen(mkRng(s.q.seed)); } catch (e) { /* the same */ }
      if (p && itSum(p) === s.q.sum && s.q.st.length === p.qs.length && s.q.st.every(S => isObj(S) && isObj(S.vals))) {
        Q2 = { id: s.q.id, seed: s.q.seed, p, tr: !!s.q.tr, trc: !!s.q.trc, saved: !!s.q.saved, st: s.q.st }; renderProblem(true);
      }
    }
    if (typeof s.pq === 'string' && s.pq && $('#pq')) { $('#pq').value = s.pq; $('#pq').dispatchEvent(new Event('input')); }
    if (isObj(s.rev) && location.hash === '#/mots/rev' && Array.isArray(s.rev.q) && s.rev.q.every(k => DB.vc[k] && lexByLemma(k)) && num(s.rev.i) && num(s.rev.ok)) { WREV = s.rev; viewMotsRev(); }
    if (isObj(s.prb) && isObj(s.prb.mix) && isObj(s.pro)) { PRB = Object.assign({}, PRB, s.prb); PRO = { sol: !!s.pro.sol, ru: !!s.pro.ru }; route(); }
    if (s.tr === true && VIEW.tr && !VIEW.trOn && (location.hash === '#/officiel' || location.hash === '#/exam/res')) setTr(true);
    if (s.how && $('#bReady')) $('#bReady').click();
    if (Array.isArray(s.open)) { const ds = $$('#app details'); if (ds.length === s.open.length) ds.forEach((d, i) => { d.open = !!s.open[i]; }); }
    /* the height of the page depends on the fonts and on the frame after them: scroll when they are ready (a fraction of a second) */
    const frame = () => new Promise(r => setTimeout(r, 60));
    return document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]).then(frame) : frame();
  }
};
