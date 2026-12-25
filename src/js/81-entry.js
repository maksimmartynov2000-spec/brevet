/* ===================== THE ENTRANCE: personal code → account → name → «Сегодня» =====================
   While the device has no profile, this chain is shown instead of the app. What is typed is kept at once (brevet:entry): the app was closed
   or updated half-way — it goes on from the same step. A new screen is one more line in ENTRY_STEPS: { id, skip, view }. */
const ENTRY_STEPS = [
  { id: 'code', skip: () => false, view: entryCode },
  { id: 'acc', skip: e => !e.code || !e.list, view: entryAcc },      /* without a code and on a server without accounts there is nothing to choose */
  { id: 'name', skip: () => false, view: entryName }
];
/* text — what is in the field of the code; code — accepted by the server; dev — the number of this device; list — its accounts; accs — the chosen ones; name */
let ENTRY = null, entryAsk = 0, entryWait = false, entryErr = '';
let entrySeen = {};          /* account → what the server holds, asked while the name is being typed (memory only) */
function entryState() {
  if (ENTRY) return ENTRY;
  const s = LS.get('entry', null) || {}, str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const e = { step: s.step, text: str(s.text, 200), code: normCloudCode(s.code), dev: isDev(s.dev) ? s.dev : newDevice(), list: null, accs: [], name: str(s.name, 30) };
  if (e.code && isObj(s.list)) { e.list = {}; ACCS.forEach(a => { const r = s.list[a]; e.list[a] = isObj(r) ? { day: okDay(r.day) ? r.day : null } : null; }); }
  if (Array.isArray(s.accs)) e.accs = ACCS.filter(a => s.accs.includes(a));
  const st = ENTRY_STEPS.find(x => x.id === e.step);
  if (!st || st.skip(e) || (e.step === 'name' && e.code && !e.accs.length)) e.step = ENTRY_STEPS[0].id;
  ENTRY = e; if (e.step === 'name') entryPeek();
  return e;
}
const entrySave = () => LS.set('entry', ENTRY);
function entryGo(d) {
  const e = entryState();
  let i = ENTRY_STEPS.findIndex(x => x.id === e.step) + d;
  while (ENTRY_STEPS[i] && ENTRY_STEPS[i].skip(e)) i += d;
  if (i >= ENTRY_STEPS.length) return void entryDone();
  if (i < 0) return;
  e.step = ENTRY_STEPS[i].id; entryErr = ''; entrySave(); viewEntry();
}
function viewEntry() {
  const e = entryState();
  shell('<div class="entry" data-step="' + e.step + '">' + ENTRY_STEPS.find(x => x.id === e.step).view(e) + '</div>');
  const on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; }, enter = (id, fn) => { const i = $('#' + id); if (!i) return; i.addEventListener('input', () => entryInput(i)); i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); fn(); } }); };
  on('enGo', entryLogin); on('enNo', () => { const x = entryState(); entryAsk++; entryWait = false; entryDrop(x); entryGo(1); });
  on('enBack', () => entryGo(-1)); on('enStart', entryStart); on('enProg', () => pasteSheet());
  on('enAll', () => entryPick(ACCS.filter(a => e.list[a])));
  $$('.entry [data-acc]').forEach(b => { b.onclick = () => entryPick([+b.dataset.acc]); });
  enter('inLogin', entryLogin); enter('inName', entryStart);
}
const entryErrHtml = () => (entryErr ? '<div class="fb bad" id="enErr" role="alert">' + esc(entryErr) + '</div>' : '');
const codeAttrs = 'type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="ABCD-2345"';
const accPill = a => '<span class="pill acc a' + a + '">' + ACC_NAMES[a] + '</span>';
const accInfo = r => (!r ? ACC_T.empty : !r.day ? ACC_T.some : r.day === todayKey() ? ACC_T.today : dateRu(r.day));

function entryCode(e) {
  return '<section class="card login"><div class="logo">' + LOGO + '</div><h2>Brevet · математика</h2><p class="muted">Подготовка к бревету 2027: ' + esc(APP.examLabel) + '.</p></section>'
    + '<section class="card enc"><h3>' + ENTRY_T.codeTitle + '</h3><p class="muted">' + ENTRY_T.codeHint + '</p>'
    + '<input class="inp plain" id="inLogin" aria-label="' + ENTRY_T.codeTitle + '" ' + codeAttrs + ' value="' + esc(e.text) + '"' + (entryWait ? ' disabled' : '') + '>' + entryErrHtml()
    + '<button type="button" class="btn primary big wide" id="enGo"' + (entryWait ? ' disabled' : '') + '>' + (entryWait ? ENTRY_T.wait : ENTRY_T.login) + '</button>'
    + '<button type="button" class="btn ghost wide" id="enNo">' + ENTRY_T.noCode + '</button></section>';
}
function entryAcc(e) {
  const full = ACCS.filter(a => e.list[a]);
  return '<section class="card enc"><h3>' + ENTRY_T.accTitle + '</h3><p class="muted">' + ENTRY_T.accHint + '</p><div class="accs">'
    + ACCS.map(a => '<button type="button" class="btn wide accb" data-acc="' + a + '"><b>' + ACC_NAMES[a] + '</b><span class="meta">' + esc(accInfo(e.list[a])) + '</span></button>').join('') + '</div>'
    + (full.length > 1 ? '<button type="button" class="btn primary wide" id="enAll">' + ACC_T.all(full.length) + '</button><p class="meta">' + ACC_T.allHint + '</p>' : '')
    + '<button type="button" class="btn ghost wide" id="enBack">' + ENTRY_T.otherCode + '</button></section>';
}
function entryName(e) {
  return '<section class="card enc"><h3>' + ENTRY_T.nameTitle + '</h3>'
    + (e.code ? '<p class="who">' + (e.accs.length > 1 ? ENTRY_T.accMany : ACC_T.line) + ' ' + e.accs.map(accPill).join(' ') + '</p>' : '')
    + '<p class="muted">' + (e.code ? ENTRY_T.nameCloud : ENTRY_T.nameLocal) + '</p>'
    + '<input class="inp plain" id="inName" type="text" aria-label="' + ENTRY_T.nameTitle + '" autocomplete="given-name" maxlength="30" placeholder="Имя" enterkeyhint="go" value="' + esc(e.name) + '">'
    + '<button type="button" class="btn primary big wide" id="enStart">Начать</button>'
    + (e.code ? '' : '<p class="meta">' + ENTRY_T.local + '</p>')
    + '<button type="button" class="btn ghost wide" id="enBack">' + ENTRY_T.back + '</button></section>'
    /* the progress code is not the personal code: it is on the screen «without a code», with its own explanation */
    + (e.code ? '' : '<section class="card enc"><p class="muted">' + ENTRY_T.progHint + '</p><button type="button" class="btn wide" id="enProg">' + ENTRY_T.prog + '</button></section>');
}
function entryInput(el) {
  if (DB || !ENTRY) return;
  if (el.id === 'inLogin') ENTRY.text = el.value.slice(0, 200); else ENTRY.name = el.value.slice(0, 30);
  entrySave();
  if (entryErr) { entryErr = ''; const x = $('#enErr'); if (x) x.remove(); }
}
/* another code — another choice: nothing of the previous attempt stays */
const entryDrop = e => { e.code = null; e.list = null; e.accs = []; entrySeen = {}; };
async function entryLogin() {
  const e = entryState(), raw = $('#inLogin').value;
  if (entryWait) return;
  if (isProgressCode(raw)) return void loadCode(raw);      /* a progress code: it is opened as such */
  e.text = raw.slice(0, 200); entryDrop(e); entrySave();
  const code = normCloudCode(raw), ask = ++entryAsk;
  entryErr = raw.trim() ? CODE_BAD : ENTRY_T.empty;
  if (!code) return void viewEntry();
  entryErr = ''; entryWait = true; viewEntry();
  const r = await cloudAccounts(code);
  if (ask !== entryAsk || DB) return;                       /* meanwhile — «У меня нет кода» */
  entryWait = false;
  if (r.error) { entryErr = r.error === 'net' ? ENTRY_T.errNet : CLOUD_ERR[r.error] || ENTRY_T.errBusy; if (!/^#\/install/.test(location.hash)) viewEntry(); return; }
  e.code = code; e.list = r.list;
  if (!r.list) { e.accs = [ACC_OLD]; entryPeek(); }
  entryGo(1);
}
function entryPick(accs) { entryState().accs = accs; entryPeek(); entryGo(1); }
/* while the name is being typed the progress is already on its way: then the first screen shows it at once. It did not come — it will come later by itself */
function entryPeek() {
  const e = ENTRY; if (!e || !e.code) return;
  e.accs.forEach(acc => { if (entrySeen[acc]) return; const s = entrySeen[acc] = {}; cloudPeek({ code: e.code, acc, dev: e.dev }).then(r => { if (!r.error) s.r = r; }); });
}
/* the app was closed while the account was being chosen: the dates may be old */
async function entryFresh() {
  if (DB || profiles().length) return;
  const e = entryState(); if (e.step !== 'acc') return;
  const r = await cloudAccounts(e.code);
  if (r.list && ENTRY === e && e.list && e.step === 'acc') { e.list = r.list; entrySave(); if ($('.entry[data-step=acc]')) viewEntry(); }
}
function entryEnd() {
  const e = ENTRY;
  /* the hint «Есть личный код?» is for those who used the app before, and for those who have a code but could not get in with it */
  if (!(e && !e.code && normCloudCode(e.text))) LS.set('codeHint', 0);
  ENTRY = null; entrySeen = {}; entryErr = ''; LS.del('entry');
}
function entryStart() {
  const name = normName($('#inName').value);
  if (!name) { toast('Напишите имя'); $('#inName').focus(); return; }
  entryState().name = name; entryGo(1);
}
/* the last step. No connection is needed: the code is accepted, the account is chosen — the progress comes when it can */
let entryMaking = false;
async function entryDone() {
  if (entryMaking) return;
  entryMaking = true;
  try {
    const e = entryState(), accs = e.code ? e.accs : [0], seen = entrySeen, made = [], jobs = [];
    for (const acc of accs.slice().reverse()) {      /* the first of the chosen is made last: it stays open */
      const s = (seen[acc] || {}).r, src = s && s.inc && s.inc.src;
      if (DB) save();
      await createProfile(e.name, null, src || undefined); made.unshift(DB.id);
      if (acc) jobs.push(cloudLink({ back: false, c: { code: e.code, acc, dev: e.dev, sum: '', at: 0, err: '', dirty: true } }, s));
    }
    const waits = !!e.list && accs.some(a => e.list[a]);
    entryEnd(); enterApp(); go(loginNext());
    if (!jobs.length) return;
    if (waits) toast(ENTRY_T.loading, 12000);
    Promise.all(jobs).then(() => {
      const bad = made.map(cloudOf).find(c => c && c.err);
      if (bad) toast(CLOUD_STOP.includes(bad.err) ? CLOUD_ERR[bad.err] : ENTRY_T.later, 6000);
      else if (waits) toast(made.length > 1 ? ACC_T.doneMany(made.length) : ACC_T.doneMove(e.name, accs[0]), 3500);
    });
  } finally { entryMaking = false; }
}

/* ---------- «Есть личный код?» on «Сегодня»: once, for those who used the app before the entrance by code ---------- */
const hintOn = () => LS.get('codeHint', 1) !== 0 && !profiles().some(p => accOf(p.id));
const hintCard = () => (hintOn() ? '<section class="card bkl codehint" id="codeHint"><button type="button" class="btn ghost" id="hintGo">' + ENTRY_T.hint + '</button><button type="button" class="tgl ic" id="hintOff" aria-label="' + ENTRY_T.hintOff + '">' + ico('x') + '</button></section>' : '');
function hintWire() {
  if (!$('#codeHint')) return;
  $('#hintGo').onclick = codeEnter;
  $('#hintOff').onclick = () => { LS.set('codeHint', 0); $('#codeHint').remove(); };
}
/* to the field of the code on «Я» */
function codeEnter() { ME.focus = true; go('#/me'); }
