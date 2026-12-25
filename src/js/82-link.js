/* ===================== A PERSONAL CODE IS TYPED: which account to connect =====================
   The field is on «Я» (83-me.js) and in «Настройки» → «Личный код» (84-more.js); all that follows is here. */
const CLOUD_UI = { text: '', err: '', busy: false };
const codeField = () => '<div class="row nowrap codef"><input class="inp plain" id="inCloud" aria-label="' + ME_T.code + '" ' + codeAttrs + ' value="' + esc(CLOUD_UI.text) + '"' + (CLOUD_UI.busy ? ' disabled' : '') + '>'
  + '<button type="button" class="btn primary" id="clGo"' + (CLOUD_UI.busy ? ' disabled' : '') + '>' + (CLOUD_UI.busy ? ENTRY_T.wait : ENTRY_T.login) + '</button></div>'
  + (CLOUD_UI.err ? '<div class="fb bad" id="clErr" role="alert">' + esc(CLOUD_UI.err) + '</div>' : '');
function codeWire() {
  const i = $('#inCloud'); if (!i) return;
  i.addEventListener('input', () => { CLOUD_UI.text = i.value; });
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); cloudConnect(); } });
  $('#clGo').onclick = cloudConnect;
}
/* the screen with the field, drawn again; what is typed stays */
const codeDraw = () => { const w = $('#codeBox'); if (w) { w.innerHTML = codeField(); codeWire(); } };
async function cloudConnect() {
  const U = CLOUD_UI, id = DB.id, here = location.hash; if (U.busy) return;
  U.text = $('#inCloud').value; const code = normCloudCode(U.text), c = cloudOf(id);
  U.err = !code ? (isProgressCode(U.text) ? ENTRY_T.isProgress : CODE_BAD) : c && c.code === code ? ACC_T.sameCode : '';
  if (U.err) return codeDraw();
  U.busy = true; codeDraw();
  let r; try { r = await cloudAccounts(code); } finally { U.busy = false; }
  if (!DB || DB.id !== id || location.hash !== here) return;
  if (r.error) { U.err = linkErr(r.error); return codeDraw(); }
  codeDraw();
  const d = { id, code, list: r.list, step: 'pick', err: '' };
  if (r.list) return accSheet(d);
  accPick(d, ACC_OLD);                                    /* a server without accounts: only «Самостоятельно» */
}

/* ---------- the choice of the account ---------- */
let LINKING = false, ACCD = null;
/* the accounts of the code that hold something and are not on this device yet */
const accFree = d => ACCS.filter(a => d.list && d.list[a] && !cloudTwin(d.code, a));
const accOpen = d => ACCD === d && !!$('#accSheet');
function accSheet(d) {
  const off = LINKING ? ' disabled' : '', name = DB.name, btn = (act, text, cls) => '<button type="button" class="btn wide ' + (cls || '') + '" data-go="' + act + '"' + off + '>' + text + '</button>';
  const say = lines => lines.filter(Boolean).map(x => '<p>' + esc(x) + '</p>').join('');
  let h = '<h3>' + (d.step === 'sure' ? ACC_T.sure(d.acc) : ACC_T.title) + '</h3>';
  if (d.step === 'pick') {
    h += say([ACC_T.pick(name)]) + (d.list ? '<div class="accs">' + ACCS.map(a => { const twin = cloudTwin(d.code, a); return '<button type="button" class="btn wide accb" data-acc="' + a + '"' + off + '><b>' + ACC_NAMES[a] + '</b><span class="meta">' + esc(accInfo(d.list[a])) + '</span>' + (twin ? '<span class="meta">' + esc(ACC_T.taken(twin.name)) + '</span>' : '') + '</button>'; }).join('') + '</div>' : '');
    const free = accFree(d);
    if (!accOf(DB.id) && !hasWork(DB) && free.length > 1) h += btn('all', ACC_T.all(free.length), 'primary') + '<p class="meta">' + ACC_T.allHint + '</p>';
  } else if (d.step === 'sure') {
    const plan = cloudPlan(d.id, d.code, d.acc), there = d.seen && d.seen.inc;
    if (plan === 'apart') h += say([ACC_T.apart(name, accOf(d.id), d.acc)]);
    else h += say([ACC_T.join(name, tasksWord(totalTasks()), d.acc), there ? ACC_T.joinThere(tasksWord(dbTasks(there))) : '']) + (there ? sumTable(DB, there, 'В облаке') : '');
    h += (plan === 'apart' ? '' : btn('join', ACC_T.goJoin, 'primary')) + btn('apart', ACC_T.goApart, plan === 'apart' ? 'primary' : '') + (d.list ? btn('back', ACC_T.back, 'ghost') : '');
  } else {
    h += say([ACC_T.more(accOf(DB.id))]) + '<div class="accl">' + accFree(d).map(a => '<div><b>' + ACC_NAMES[a] + '</b><span class="meta">' + esc(accInfo(d.list[a])) + '</span></div>').join('') + '</div>' + btn('more', ACC_T.goMore, 'primary') + btn('close', ACC_T.noMore, 'ghost');
  }
  if (LINKING) h += '<p class="meta">' + ACC_T.wait + '</p>';
  if (d.err) h += '<div class="fb bad" id="accErr" role="alert">' + esc(d.err) + '</div>';
  ACCD = d;
  const sh = openSheet('<div class="accsh" id="accSheet">' + h + '</div>');
  $$('[data-acc]', sh).forEach(b => { b.onclick = () => accPick(d, +b.dataset.acc); });
  const act = { all: () => accRun(d, accFree(d), true), join: () => accRun(d, [d.acc], true), apart: () => accRun(d, [d.acc], false), more: () => accRun(d, accFree(d), false), back: () => { d.step = 'pick'; d.err = ''; accSheet(d); }, close: closeSheet };
  $$('[data-go]', sh).forEach(b => { b.onclick = act[b.dataset.go]; });
}
async function accPick(d, a) {
  if (LINKING) return;
  const twin = cloudTwin(d.code, a, d.id);
  d.acc = a; d.seen = null; d.err = twin ? ACC_T.errTaken(twin.name, a) : '';
  if (twin) return accSheet(d);
  const plan = cloudPlan(d.id, d.code, a), conn = newConn(d.id, d.code, a);
  if (plan === 'apart') { d.step = 'sure'; return accSheet(d); }
  if (!hasWork(DB) || conn.back) return accRun(d, [a], true);      /* nothing to explain: the profile is empty or comes back to its own account */
  /* there is progress here: first the student sees what will change */
  LINKING = true; accSheet(d);
  const r = await cloudPeek(conn.c); LINKING = false;
  if (!DB || DB.id !== d.id || !accOpen(d)) return;
  if (r.error) { d.err = linkErr(r.error); return accSheet(d); }
  d.seen = r; d.step = 'sure'; accSheet(d);
}
/* accs — what to open; into — the first of them in this very profile, the others as profiles of their own with the same name */
async function accRun(d, accs, into) {
  if (LINKING || !DB || DB.id !== d.id || !accs.length) return;
  const more = d.step === 'more', here = DB.id;
  LINKING = true; d.err = ''; accSheet(d);
  let err = '', done = 0, last = here;
  try {
    for (const a of accs) {
      const r = await accGet(d.code, a, into && !done ? here : null, () => !!DB && DB.id === here && accOpen(d));
      if (!r) return;
      if (r.err) { err = r.err; break; }
      done++; last = r.id;
    }
  } finally { LINKING = false; }
  if (err) { if (done && last !== here && !more && !into) switchTo(last); d.err = err; return accSheet(d); }
  if (into && !more && accs.length === 1 && accFree(d).length) { d.step = 'more'; meDraw(); return accSheet(d); }
  closeSheet(); Object.assign(CLOUD_UI, { text: '', err: '' });
  if (!into && !more) switchTo(last); else if (location.hash !== '#/me') go('#/me'); else route();
  toast(accs.length > 1 || more ? ACC_T.doneMany(done) : ACC_T.doneMove(DB.name, accOf(DB.id)), 3500);
}
/* One account comes to this device: into the open profile (id) or as a profile of its own; the open profile stays open.
   First only a look; the profile appears when the server has answered. → { id }, { err } or null — no longer needed (still) */
async function accGet(code, acc, id, still) {
  const back = id ? null : cloudBack(code, acc), conn = newConn(id || (back && back.id), code, acc);
  if (cloudTwin(code, acc, id)) return { err: ACC_T.errTaken(cloudTwin(code, acc, id).name, acc) };
  const r = await cloudPeek(conn.c);
  if (!still()) return null;
  if (r.error) return { err: r.error === 'net' ? ACC_T.errNet : CLOUD_ERR[r.error] || ACC_T.errBusy };
  if (cloudTwin(code, acc, id)) return { err: ACC_T.errTaken(cloudTwin(code, acc, id).name, acc) };
  if (id) { cloudLink(conn, r); return { id }; }
  const cur = DB, me1 = profOf(cur.id); save();
  if (back) openProfile(back.id);
  else {
    await createProfile(cur.name, null, r.inc && r.inc.src);
    const ps = profiles(), p = ps.find(x => x.id === DB.id); if (me1.pin) { p.pin = me1.pin; saveProfiles(ps); }      /* the same student: the same PIN */
  }
  const made = DB.id; cloudLink(conn, r);
  ['kbd', 'vib', 'pinAsk', 'th'].forEach(k => { DB[k] = cur[k]; }); save();
  openProfile(cur.id);
  return { id: made };
}
/* another profile on the screen: nothing is moved or mixed */
function switchTo(id) { if (DB && DB.id === id) return route(); signOut(); openProfile(id); enterApp(); go('#/'); }
const tasksWord = n => n + ' ' + plural(n, 'задание', 'задания', 'заданий');
