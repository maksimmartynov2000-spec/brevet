/* ===================== «Я»: the name, the main numbers, the accounts of the code (or the field for it) =====================
   Everything else about the code — «Настройки» → «Дополнительно» (84-more.js). A touch on an account only changes the profile on the screen. */
const ME = { rename: false, name: null, focus: false, ask: 0, wait: 0, err: '' };
const accLists = {};          /* code → its accounts on the server (null — a server without accounts); only while the app is open */
let accFail = false;
function viewMe() {
  chrome({ title: 'Я', tab: 3 });
  const r = ready(), tt = totalTasks(), dl = readyDelta(7), words = vcList().length, wd = vcDue().length, days = Math.max(0, daysTo(APP.exam)), c = cloudOf(DB.id);
  let h = '<section class="card mehero" id="meHead">' + meHead(days) + '</section>';
  h += '<section class="card" id="meNums"><div class="pstats"><div><b>' + tt + '</b><span>заданий решено</span></div><div><b>' + r.m + '</b><span>тем освоено из ' + r.n + '</span></div><button type="button" id="bReady" aria-expanded="false"><b>' + r.p + '%</b><span><u>готовность</u>' + (dl ? ' · ' + (dl > 0 ? '+' : '−') + Math.abs(dl) + ' за неделю' : '') + '</span></button></div>' +
    '<div id="rdHow" hidden><p class="meta">Готовность = 50 % темы + 25 % задачи Partie 2 + 25 % последний пробник (' + (r.ex == null ? 'ещё не было' : r.ex + '%') + '). Тема освоена после ' + MASTER_N + ' верных ответов подряд.</p>' + weekChart() + '</div></section>';
  h += '<section class="card meacc" id="cloud">' + (c ? '<h3>' + ACC_T.title + '</h3><div class="accs" id="accRows"></div><div id="accNote"></div>' : '<h3>' + ME_T.code + '</h3><p class="muted">' + ME_T.why + '</p><div id="codeBox">' + codeField() + '</div>') + '</section>';
  const others = otherRows();
  if (others) h += '<section class="card meacc" id="others"><h3>' + ME_T.others + '</h3><div class="accs">' + others + '</div></section>';
  h += '<div class="lst">' + [['#/mots', 'dico', 'Мои слова', words ? words + ' ' + plural(words, 'слово', 'слова', 'слов') + (wd ? ' · повторить: ' + wd : '') : 'слова из заданий, которые стоит выучить'],
    ['#/pr', 'save', 'Печать и PDF', 'лист по теме, вариант Partie 1, задача, Brevet blanc'],
    ['#/settings', 'gear', 'Настройки', 'клавиатура, тема, личный код, копии']].map(([href, ic, t, s]) => '<a class="lrow" href="' + href + '"><span class="lic">' + ico(ic) + '</span><span class="lt"><b>' + t + '</b><span class="muted">' + esc(s) + '</span></span></a>').join('') + '</div>';
  shell(h);
  meWire(days); codeWire(); accDraw();
  $$('[data-other]').forEach(b => { b.onclick = () => { const id = b.dataset.other, p = profOf(id); if (p.pin) return enterProfile(id); switchTo(id); toast(accOf(id) ? ACC_T.doneMove(p.name, accOf(id)) : 'Сейчас: ' + p.name, 3500); }; });
  $('#bReady').onclick = () => { const x = $('#rdHow'); x.hidden = !x.hidden; $('#bReady').setAttribute('aria-expanded', String(!x.hidden)); };
  if (ME.focus) { ME.focus = false; const i = $('#inCloud'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } }
}
/* called by the router: the screen is opened, not only drawn again */
function meOpen() {
  Object.assign(ME, { rename: false, name: null, wait: 0, err: '' }); ME.ask++;
  if (!CLOUD_UI.busy) Object.assign(CLOUD_UI, { text: '', err: '' });
  viewMe();
  const c = cloudOf(DB.id); if (!c) return;
  /* instead of a button «save now» */
  cloudKin(DB.id).forEach(id => { const x = cloudOf(id); if (x && (id === DB.id || x.dirty || x.err)) cloudSync(id, 'force'); });
  if (ACCS.some(a => !accHere(c.code, a))) accAsk(c.code);
}
async function accAsk(code) {
  accFail = false; const r = await cloudAccounts(code);
  if (r.error) accFail = true; else accLists[code] = r.list;
  accDraw();
}
const meDraw = () => { if (location.hash === '#/me' && DB) { const y = scrollY; viewMe(); window.scrollTo(0, y); } };

function meHead(days) {
  const o = !cloudOf(DB.id) && offOf(DB.id);
  if (ME.rename) return '<div class="row nowrap codef"><input class="inp plain" id="inRen" type="text" aria-label="Имя" maxlength="30" autocomplete="given-name" enterkeyhint="done" value="' + esc(ME.name == null ? DB.name : ME.name) + '"><button type="button" class="btn primary" id="renOk">Сохранить</button></div>';
  return '<span class="lic big">' + esc((DB.name || '?')[0].toUpperCase()) + '</span><span class="lt"><span class="mename">' + esc(DB.name) + (o ? ' ' + accPill(o.acc) : '') + '</span><span class="muted">до бревета ' + dn(days) + ' · ' + dateRu(APP.exam) + ' 2027</span></span><button type="button" class="btn ghost" id="renGo" aria-label="' + ME_T.renameFull + '">' + ME_T.rename + '</button>';
}
function meWire(days) {
  const draw = () => { $('#meHead').innerHTML = meHead(days); meWire(days); };
  if ($('#renGo')) $('#renGo').onclick = () => { ME.rename = true; draw(); $('#inRen').focus(); };
  const i = $('#inRen'); if (!i) return;
  const ok = () => {
    const nm = normName(i.value), kin = cloudKin(DB.id); if (!nm) return i.focus();
    if (profiles().some(p => !kin.includes(p.id) && p.name.toLowerCase() === nm.toLowerCase())) return toast('Такое имя уже есть на этом устройстве');
    renameProfile(nm); ME.rename = false; ME.name = null; meDraw();
  };
  i.addEventListener('input', () => { ME.name = i.value; });
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
  $('#renOk').onclick = ok;
}
/* ---------- three accounts and one line about the cloud ---------- */
const cnt1 = id => (DB.id === id ? totalTasks() : dbTasks(LS.get('db:' + id, {}) || {}));
function accDraw() {
  const box = DB && $('#accRows'), c = box && cloudOf(DB.id); if (!c) return;
  const list = accLists[c.code], foc = document.activeElement && document.activeElement.dataset.acc;
  box.innerHTML = ACCS.map(a => {
    const p = accHere(c.code, a), me1 = !!p && p.id === DB.id, n = p ? cnt1(p.id) : 0;
    const right = me1 ? '<span class="pill g">' + ME_T.now + '</span>' : '<span class="meta">' + esc(ME.wait === a ? ME_T.opening : p ? (n ? tasksWord(n) : ME_T.empty) : list ? (list[a] ? accInfo(list[a]) : ME_T.empty) : list === null ? '' : accFail ? ME_T.unknown : '…') + '</span>';
    return '<button type="button" class="btn wide accr" data-acc="' + a + '"' + (me1 ? ' aria-current="true"' : '') + '><span>' + ACC_NAMES[a] + '</span>' + right + '</button>';
  }).join('');
  $$('[data-acc]', box).forEach(b => { b.onclick = () => meSwitch(+b.dataset.acc); if (b.dataset.acc === foc) b.focus({ preventScroll: true }); });
  const later = c.err === 'net' || (c.dirty && navigator.onLine === false);
  $('#accNote').innerHTML = (ME.err ? '<div class="fb bad" id="accErr" role="alert">' + esc(ME.err) + '</div>' : '') +
    '<p class="meta' + (c.err && c.err !== 'net' ? ' bad' : '') + '" id="cloudLine">' + esc(c.err && c.err !== 'net' ? cloudErr(c.err) : later ? ME_T.later : c.dirty || !c.at ? ME_T.saving : ME_T.saved) + '</p>';
}
/* A touch: the account is on the device — it opens at once; if not, it comes by the same code as a profile of its own with the same name */
async function meSwitch(a) {
  const id = DB.id, code = cloudOf(id).code, twin = cloudTwin(code, a);
  ME.err = '';
  if (twin && twin.id === id) return accDraw();
  const open = p => {
    const cur = profOf(id), same = !p.pin || (cur.pin && cur.pin.s === p.pin.s && cur.pin.h === p.pin.h);
    if (!same) return enterProfile(p.id);
    switchTo(p.id); toast(ACC_T.doneMove(p.name, a), 3500);
  };
  if (twin) { ME.ask++; ME.wait = 0; return open(twin); }
  if (ME.wait === a) return;
  const ask = ++ME.ask, still = () => ask === ME.ask && !!DB && DB.id === id && location.hash === '#/me' && !!cloudOf(id) && cloudOf(id).code === code;
  ME.wait = a; accDraw();
  let r = {};
  if (!accLists[code]) {                                  /* a server without accounts would silently give «Самостоятельно» */
    const l = await cloudAccounts(code);
    if (l.error) r = { err: l.error === 'net' ? ACC_T.errNet : CLOUD_ERR[l.error] || ACC_T.errBusy }; else { accLists[code] = l.list; if (!l.list) r = { err: ACC_T.errOld }; }
  }
  if (!r.err && still()) r = await accGet(code, a, null, still);
  if (ask !== ME.ask) return;
  ME.wait = 0;
  if (!r || !still()) return;
  if (r.id) return open(profOf(r.id));
  ME.err = r.err || ACC_T.errBusy; accDraw();
}
/* ---------- the other students of the device: the accounts of one code and name are one line, the last used of them opens ---------- */
function studentGroups(but) {
  const g = new Map();
  profiles().forEach(p => { if (but.includes(p.id)) return; const c = cloudOf(p.id), o = c ? null : offOf(p.id), k = c ? codeTag(c.code) + p.name : o && o.tag >= 0 ? o.tag + p.name : p.id; g.set(k, (g.get(k) || []).concat(p)); });
  return [...g.values()].map(l => l.sort((a, b) => b.at - a.at)).sort((a, b) => b[0].at - a[0].at);
}
function otherRows() {
  const c = cloudOf(DB.id), mine = cloudKin(DB.id).concat(c ? ACCS.map(a => (accHere(c.code, a) || {}).id) : []);
  return studentGroups(mine).map(l => '<button type="button" class="btn wide accr" data-other="' + l[0].id + '"><span class="who">' + esc(l[0].name) + ' ' + l.map(p => (accOf(p.id) ? accPill(accOf(p.id)) : '')).join(' ') + '</span>' + (l[0].pin ? ico('lock') : l.length > 1 ? '' : '<span class="meta">' + tasksWord(cnt1(l[0].id)) + '</span>') + '</button>').join('');
}
/* the server has answered: the lists and «Я» show the new state; a task on screen, a sheet and a field being typed in are left alone */
cloudShown = (id, changed) => {
  if (!DB || $('#sheet')) return;
  const a = document.activeElement, typing = !!a && a.matches('input, textarea, select');
  if (DB.id === id && changed && /^(#\/?|#\/prog|#\/me|#\/ch\/[\w.-]+|#\/officiel)?$/.test(location.hash) && !typing && !ME.rename && !CLOUD_UI.text && !($('#pq') && $('#pq').value)) {
    const y = window.scrollY; if (location.hash === '#/me') viewMe(); else route(); window.scrollTo(0, y);
  } else if (location.hash === '#/me') accDraw();
};
