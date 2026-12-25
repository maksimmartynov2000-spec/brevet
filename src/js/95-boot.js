/* ===================== START ===================== */
function autoSignIn() {
  const inId = SS.get('in'); if (inId && profOf(inId)) return openProfile(inId);
  const ps = profiles(); const p = profOf(LS.get('last', '')) || (ps.length === 1 ? ps[0] : null);
  if (!p) return null;
  const ask = p.pin && (LS.get('db:' + p.id, {}) || {}).pinAsk !== false;
  return ask ? null : openProfile(p.id);
}
function boot() {
  splashHide();
  applyTheme();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  $('#abBack').onclick = goBack;
  $('#tTr').onclick = () => { setTr(!VIEW.trOn); vib(8); };
  $('#tKb').onclick = () => { if (!DB) return; DB.kbd = !DB.kbd; save(); $('#tKb').setAttribute('aria-pressed', DB.kbd ? 'true' : 'false'); $$('input.inp[data-field]').forEach(i => { i.inputMode = ownKb() ? 'none' : 'text'; }); hideKb(); toast(DB.kbd ? 'Обычная клавиатура' : 'Математическая клавиатура'); };
  $('#tabbar').innerHTML = TABS.map(([h, ic, t]) => '<button type="button" class="tab">' + ico(ic) + '<span>' + t + '</span></button>').join('');
  $$('.tab').forEach((t, i) => t.onclick = () => go(TABS[i][0]));
  const abH = () => document.documentElement.style.setProperty('--ab-h', $('#appbar').offsetHeight + 'px');   /* a long name of a topic takes two lines */
  abH(); if (window.ResizeObserver) new ResizeObserver(abH).observe($('#appbar'));
  addEventListener('scroll', () => $('#appbar').classList.toggle('sc', scrollY > 4), { passive: true });
  autoSignIn();
  scrxWatch();
  route();
  entryFresh();
  cloudStart();                /* before updStart: when the app is put away, the progress is sent first, then the new version is switched on */
  updStart();
  window.__t1 = performance.now();
}
boot();

/* for the automatic checks (tools/check.js, tests/) */
window.__upd = { get build() { return BUILD; }, get on() { return UPD_ON; }, get found() { return updNew; }, check: updCheck, busy: isBusy, splashGone: () => splashGone, get scene() { return splashScene; } };
window.__brevet = { TOPICS, PROBLEMS, CHAPTERS, get DB() { return DB; }, go, route, newExam, handIn, record, mkRng, grade, keyInput, gradeField,
  quiet() { QUIET = true; CELE.length = 0; $$('.cele').forEach(e => e.remove()); },
  /* a given question on screen: topic id, type number, seed — for tools/preview.js and for finding a reported task */
  show(id, vi, seed) { const t = TP(id); P = { mode: id, id, n: 0 }; startItem(t.gen(mkRng(seed), vi % t.variants), vi % t.variants, seed); } };
