/* ===================== SCREENS ===================== */

/* ---------- sign in: who studies + PIN ---------- */
let PINTRY = { n: 0, until: 0 };
function viewLogin() {
  chrome({ title: 'Brevet', tab: -1 }); document.documentElement.classList.add('nologin');
  const ps = profiles().sort((a, b) => b.at - a.at);
  if (isIOS() && !isStandalone() && !ps.length && !SS.get('safari')) return viewInstall(true);
  let h = '<section class="card login"><div class="logo">' + LOGO + '</div><h2>Brevet · математика</h2><p class="muted">Подготовка к бревету 2027: ' + esc(APP.examLabel) + '.</p></section>';
  if (ps.length) {
    h += '<section class="card"><h3>Кто занимается?</h3><div class="lst">' + ps.map(p => '<button class="lrow" data-prof="' + p.id + '"><span class="lic">' + esc((p.name || '?')[0].toUpperCase()) + '</span><span class="lt"><b>' + esc(p.name) + '</b><span class="muted">' + (p.pin ? 'вход по PIN' : 'без PIN') + '</span></span>' + (p.pin ? ico('lock') : '') + '</button>').join('') + '</div></section>';
    h += '<div class="row"><button class="btn" id="bNew">' + ico('plus') + 'Новый ученик</button><button class="btn ghost" id="bMove">' + ico('load') + 'Вставить код</button></div>';
  } else h += newProfileForm();
  shell(h);
  $$('[data-prof]').forEach(b => b.onclick = () => enterProfile(b.dataset.prof));
  if ($('#bNew')) $('#bNew').onclick = () => { shell(newProfileForm() + '<button class="btn ghost" onclick="route()">Назад</button>'); wireNewProfile(); };
  if ($('#bMove')) $('#bMove').onclick = pasteCode;
  wireNewProfile();
}
/* the personal code of the cloud (36-cloud.js): the field is the same at the entrance and in «Я» */
const CLOUD_UI = { edit: false, text: '', err: '', show: false, busy: false };
const codeInput = (id, v) => '<input class="inp plain" id="' + id + '" type="text" maxlength="40" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="ABCD-2345" aria-label="личный код" value="' + esc(v) + '"' + (CLOUD_UI.busy ? ' disabled' : '') + '>';
function newProfileForm() {
  return '<section class="card" id="npf"><h3>Как тебя зовут?</h3><input class="inp plain" id="npName" maxlength="30" autocomplete="given-name" placeholder="Имя" inputmode="text" enterkeyhint="next">' +
    '<h3 class="mt">PIN из 4 цифр</h3><p class="muted">Чтобы никто другой не зашёл под твоим именем. Можно без PIN — поставить его позже в настройках.</p>' +
    '<input class="inp plain pin" id="npPin" maxlength="4" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="••••" enterkeyhint="done">' +
    '<h3 class="mt">Личный код</h3><p class="muted">Если репетитор дал личный код, введи его — твой прогресс сразу загрузится. Нет кода — оставь пустым.</p>' + codeInput('npCode', '') +
    '<div class="fb bad" id="npErr" role="alert" hidden></div>' +
    '<div class="row"><button class="btn primary big wide" id="npGo">Начать</button></div><button class="btn ghost" id="npMove">Уже занимался на другом устройстве? Вставить код</button></section>';
}
function wireNewProfile() {
  const go1 = $('#npGo'); if (!go1) return;
  const name = $('#npName'), pin = $('#npPin');
  pin.addEventListener('input', () => { pin.value = pin.value.replace(/\D/g, '').slice(0, 4); });
  go1.onclick = async () => {
    const nm = normName(name.value); if (!nm) { name.focus(); return toast('Напиши имя'); }
    if (pin.value && pin.value.length !== 4) { pin.focus(); return toast('PIN — ровно 4 цифры (или оставь пустым)'); }
    const code = $('#npCode').value.trim();
    if (profiles().some(p => p.name.toLowerCase() === nm.toLowerCase())) return toast('Такое имя уже есть на этом устройстве' + (code ? '. Открой этот профиль и введи код в разделе «Я»' : ''), code ? 5000 : 0);
    if (!code) await createProfile(nm, pin.value || null);
    else {
      /* the code is checked first: until the server has accepted it, nothing is created */
      const fail = m => { const e = $('#npErr'); if (e) { e.textContent = m; e.hidden = false; } }, pn = pin.value || null;
      if (CLOUD_UI.busy) return;
      CLOUD_UI.busy = true; go1.disabled = true; go1.textContent = 'Проверяю…'; $('#npErr').hidden = true;
      let r; try { r = await cloudAsk(code, null); } finally { CLOUD_UI.busy = false; go1.disabled = false; go1.textContent = 'Начать'; }
      if (!go1.isConnected) return;                       /* the student has gone to another screen */
      if (r.err) return fail(r.err);
      const same = r.inc && r.inc.src && profOf(r.inc.src);
      if (same) return fail('Ученик с этим прогрессом уже есть на устройстве: «' + same.name + '». Открой этот профиль и введи код в разделе «Я».');
      await createProfile(nm, pn, r.inc && r.inc.src);
      cloudLink(r.c, r.inc);
      toast(r.inc ? 'Прогресс загружен' : 'Личный код подключён');
    }
    document.documentElement.classList.remove('nologin'); go(loginNext());
  };
  $('#npCode').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go1.click(); } });
  if ($('#npMove')) $('#npMove').onclick = pasteCode;
}
function enterProfile(id) {
  const p = profOf(id); if (!p) return;
  if (!p.pin) { openProfile(id); document.documentElement.classList.remove('nologin'); return go(loginNext()); }
  pinSheet(p.name, async pin => {
    if (Date.now() < PINTRY.until) { toast('Подожди немного и попробуй снова'); return false; }
    if (await pinOk(p, pin)) { PINTRY.n = 0; closeSheet(); openProfile(id); document.documentElement.classList.remove('nologin'); go(loginNext()); return true; }
    PINTRY.n++; if (PINTRY.n >= 5) { PINTRY.until = Date.now() + 30000; PINTRY.n = 0; toast('5 неверных попыток — подожди 30 секунд'); }
    return false;
  }, () => forgotPin(p));
}
/* PIN pad: four dots and big digits; cb(pin) returns true when the PIN fits */
function pinSheet(title, cb, onForgot) {
  const sh = openSheet('<div class="pinbox"><h3>' + esc(title) + '</h3><p class="muted">Введи PIN</p><div class="pindots" id="pdots"><i></i><i></i><i></i><i></i></div><div class="pinpad">' +
    [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : '<button type="button" class="pk" data-pk="' + k + '">' + k + '</button>').join('') +
    '</div>' + (onForgot ? '<button class="btn ghost" id="pForgot">Забыл PIN</button>' : '') + '</div>');
  let v = '';
  const draw = () => $$('#pdots i').forEach((d, i) => d.classList.toggle('on', i < v.length));
  const press = async k => {
    if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k;
    draw(); vib(6);
    if (v.length === 4) { const ok = await cb(v); if (!ok) { const d = $('#pdots'); if (d) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); } vib([40, 60, 40]); v = ''; setTimeout(draw, 250); } }
  };
  $$('[data-pk]', sh).forEach(b => b.onclick = () => press(String(b.dataset.pk)));
  const onKey = e => { if (!$('#sheet')) return document.removeEventListener('keydown', onKey); if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); };
  document.addEventListener('keydown', onKey);
  if (onForgot) $('#pForgot', sh).onclick = onForgot;
}
function forgotPin(p) {
  const sh = openSheet('<h3>Сбросить PIN</h3><p class="muted">Прогресс сохранится, удалится только PIN. Чтобы подтвердить, напиши имя профиля полностью: <b>' + esc(p.name) + '</b>.</p><input class="inp plain" id="fpName" autocomplete="off"><div class="row"><button class="btn primary" id="fpGo">Сбросить PIN</button><button class="btn ghost" onclick="closeSheet()">Отмена</button></div>');
  $('#fpGo', sh).onclick = () => {
    if (normName($('#fpName').value).toLowerCase() !== p.name.toLowerCase()) return toast('Имя не совпадает');
    const ps = profiles(); const x = ps.find(q => q.id === p.id); x.pin = null; x.pinReset = Date.now(); saveProfiles(ps);
    closeSheet(); openProfile(p.id); document.documentElement.classList.remove('nologin'); toast('PIN сброшен. Поставь новый в настройках.'); go('#/settings');
  };
}

/* ---------- the progress code: the student sends it to the tutor, the tutor sends it back ----------
   The code carries all of the progress: the tutor pastes it on his device,
   continues with the student at the lesson, then sends his code back — the student pastes it and goes on.
   A code always finds «its» student by the id (or the name) and only adds to the progress, never wipes it. */
function codeText() { return 'Brevet · ' + DB.name + ' · ' + new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + '\n' + progressCode(); }
/* «Отправить код» — one tap: the share menu of the device (Telegram, WhatsApp…); where there is none (a computer) the text is copied */
function sendCode() {
  if (!DB) return;
  const text = codeText(), done = msg => { DB.bk = { at: Date.now(), n: totalTasks() }; save(); toast(msg, 3500); route(); };
  if (navigator.share) return void shareIt({ text }).then(() => done('Код отправлен')).catch(e => { if (!e || e.name !== 'AbortError') codeSheet(text, done); });
  if (navigator.clipboard && navigator.clipboard.writeText) return void navigator.clipboard.writeText(text).then(() => done('Код скопирован — вставь его в сообщение'), () => codeSheet(text, done));
  codeSheet(text, done);
}
/* the device lets neither share nor copy by itself: the code is on the screen, to be copied by hand */
function codeSheet(text, done) {
  const sh = openSheet('<h3>Код прогресса</h3><p class="muted">Скопируй и отправь ' + esc(APP.tutorTo) + '.</p><textarea class="inp plain code" rows="4" readonly aria-label="код прогресса">' + esc(text) + '</textarea><div class="row"><button class="btn primary" id="cCopy">Скопировать</button></div>');
  $('#cCopy', sh).onclick = () => { fallbackCopy(text, () => { closeSheet(); done('Код скопирован — вставь его в сообщение'); }); };
}
/* «Вставить код» — one tap when the message with the code has just been copied; otherwise a field to paste it into */
async function pasteCode() {
  let txt = '';
  if (navigator.clipboard && navigator.clipboard.readText) { try { txt = await navigator.clipboard.readText(); } catch (e) { /* not allowed: by hand */ } }
  if (/BRV\d\./.test(txt)) return loadCode(txt);
  pasteSheet();
}
async function loadCode(txt) { try { takeProgress(await readCode(txt)); } catch (e) { toast(e.message || 'Код не читается', 4000); } }
function pasteSheet() {
  const sh = openSheet('<h3>Вставить код</h3><p class="muted">Вставь сюда сообщение с кодом целиком.</p>' +
    '<textarea class="inp plain" id="mvCode" rows="4" placeholder="BRV3.…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
    '<div class="row"><button class="btn primary" id="mvGo">Загрузить</button><label class="btn ghost" for="mvFile">' + ico('load') + 'Файл копии</label><input type="file" id="mvFile" accept=".json,application/json" hidden></div>');
  $('#mvGo', sh).onclick = () => loadCode($('#mvCode').value);
  $('#mvFile', sh).onchange = e => loadFile(e.target.files[0]);
}
function loadFile(f) {
  if (!f) return; const rd = new FileReader();
  rd.onload = () => { try { takeProgress(readBackup(JSON.parse(rd.result))); } catch (er) { toast(er.message || 'Это не файл прогресса'); } }; rd.readAsText(f);
}
function enterApp() { document.documentElement.classList.remove('nologin'); }
/* which student the progress belongs to: this one, another one on this device, or a new one */
function takeProgress(inc) {
  closeSheet();
  const ps = profiles();
  const target = (inc.src && ps.find(p => p.id === inc.src)) || ps.find(p => p.name.toLowerCase() === String(inc.name).toLowerCase());
  if (!target) {
    return confirmSheet('Новый ученик: ' + inc.name, 'На этом устройстве ещё нет ученика «' + esc(inc.name) + '». Добавить его вместе с прогрессом из кода?' + (DB ? ' Профиль «' + esc(DB.name) + '» останется как был.' : ''), 'Добавить', async () => {
      if (DB) save(); await createProfile(inc.name, null, inc.src); applyIncoming(inc, 'прогресс из кода'); enterApp(); toast('Добавлен ученик «' + inc.name + '»'); go('#/');
    });
  }
  if (DB && target.id === DB.id) return previewRestore(inc);
  const open = () => { if (DB) save(); openProfile(target.id); enterApp(); previewRestore(inc); };
  if (target.pin) return pinSheet(target.name, async pin => { if (await pinOk(target, pin)) { closeSheet(); open(); return true; } return false; });
  confirmSheet('Код ученика «' + target.name + '»', 'Это прогресс ученика «' + esc(target.name) + '». Открыть его профиль и добавить прогресс из кода?', 'Открыть', open);
}
/* before anything is changed: what is here now and what the copy holds */
function previewRestore(inc, o) {
  o = o || { col: 'В коде', go: () => { applyIncoming(inc, 'перед загрузкой кода'); closeSheet(); toast('Готово: прогресс объединён'); go('#/'); route(); } };
  const a = dbSummary(DB), b = dbSummary(inc);
  const row = (t, x, y) => '<tr><td>' + t + '</td><td>' + x + '</td><td>' + y + '</td></tr>';
  const sh = openSheet('<h3>' + esc(DB.name) + ': добавить прогресс?</h3><table class="tbl"><tr><th></th><th>Сейчас</th><th>' + o.col + '</th></tr>' + row('Заданий решено', a.tasks, b.tasks) + row('Тем освоено', a.topics, b.topics) + row('Задач Partie 2', a.probs, b.probs) + row('Пробников', a.exams, b.exams) + '</table>' +
    '<p class="muted">Ничего не сотрётся: прогресс объединится, а нынешний сохранится копией в «Настройках».</p><div class="row"><button class="btn primary" id="rsGo">Объединить</button><button class="btn ghost" id="rsNo">Отмена</button></div>');
  $('#rsGo', sh).onclick = o.go;
  $('#rsNo', sh).onclick = () => { closeSheet(); route(); };
}

/* ---------- Today ---------- */
function greet() { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; }
/* the topic to go on with: the one worked on last that is not mastered yet; nothing begun — the next one after the last mastered, or the first of all */
function contTopic() {
  const seen = Object.keys(DB.sk).filter(id => TP(id) && DB.sk[id].t).sort((a, b) => DB.sk[b].t - DB.sk[a].t);
  const cur = seen.find(id => !isM(id)); if (cur) return TP(cur);
  return (seen[0] && nextTopic(seen[0])) || CHAPTERS.flatMap(c => chTopics(c.id)).find(t => !isM(t.id)) || TOPICS.find(t => isDue(t.id)) || null;
}
function contHtml() {
  const t = contTopic(); if (!t) return '';
  const s = skOf(t.id), left = MASTER_N - (s.s || 0), begun = !!s.a;
  return '<a class="card goon" href="#/t/' + t.id + '" id="bGoon"><span class="gosm">' + esc(CH(t.ch).ru) + '</span><b>' + esc(nbf(t.ru)) + '</b><span class="gorow">' + dotsHtml(s) + '<span class="gosm">' +
    (s.m ? 'пора повторить' : begun ? 'ещё ' + left + ' ' + plural(left, 'верный', 'верных', 'верных') + ' подряд' : 'новая тема') + '</span></span><span class="btn big">' + ico('play') + (seenAny() ? 'Продолжить' : 'Начать') + '</span></a>';
}
const seenAny = () => Object.keys(DB.sk).length > 0;
function viewToday() {
  chrome({ title: 'Сегодня', tab: 0 });
  const d = new Date(), n = todayN(), lg = DB.log[todayKey()] || {}, td = today(), t0 = today0().getTime();
  let h = '<div class="hello"><div class="hi">' + greet() + ', ' + esc(DB.name) + '!</div><div class="muted">' + WDAY[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()] + '</div></div>';
  /* only what matters, and only when it is needed: the progress can be lost, a mock exam is running, the app is not on the home screen */
  h += warnHtml();
  if (DB.cur) { const md = MODES[DB.cur.mode]; h += '<a class="card rcard late" href="#/exam/run"><span class="lic">' + ico('timer') + '</span><span class="lt"><b>Продолжить: ' + esc(md.ru) + '</b><span class="muted">' + (DB.cur.parts[DB.cur.part].end ? 'Время идёт: осталось ' + mmss((DB.cur.parts[DB.cur.part].end - Date.now()) / 1000) : 'Без таймера') + '</span></span></a>'; }
  h += contHtml();
  if (!cloudOf(DB.id) && backupDue()) h += '<section class="card bkl"><span>' + (DB.bk.at ? 'Пора отправить код прогресса ' + esc(APP.tutorTo) : 'Прогресс только на этом устройстве — отправь код ' + esc(APP.tutorTo)) + '</span><button class="btn small" id="bCode">Отправить</button></section>';
  if (isIOS() && !isStandalone()) h += '<a class="card rcard late" href="#/install"><span class="lic">' + ico('phone') + '</span><span class="lt"><b>Добавь Brevet на экран «Домой»</b><span class="muted">Safari стирает прогресс, если неделю не заходить.</span></span></a>';
  /* the statistics of the day */
  const ok = Math.min(n, lg.ok || 0), min = Math.round((lg.sec || 0) / 60);
  h += '<section class="card"><h3>За сегодня</h3>' + (n
    ? '<div class="pstats"><div><b>' + n + '</b><span>' + plural(n, 'задание', 'задания', 'заданий') + ' решено</span></div><div><b>' + pct(ok, n) + '%</b><span>верно с первой попытки (' + ok + ')</span></div><div><b>' + (lg.sec ? (min < 1 ? '<1' : min) : '—') + '</b><span>мин занятий</span></div></div>'
    : '<p class="muted">Сегодня заданий ещё не было.</p>') + '</section>';
  const tids = Object.keys(td.tp).filter(id => TP(id));
  const EVT = { new: 'освоена', kept: 'повторение пройдено', lost: 'снова в работе' };
  if (tids.length) h += '<div class="sechead">Темы</div><div class="skills">' + tids.map(id => {
    const x = td.tp[id];
    return topicRow(TP(id), x.n + ' ' + plural(x.n, 'задание', 'задания', 'заданий') + ', верно ' + x.ok + (x.ev ? ' · ' + EVT[x.ev] : ''));
  }).join('') + '</div>';
  const pids = Object.keys(td.pb).filter(id => PB(id));
  if (pids.length) h += '<div class="sechead">Задачи Partie 2</div><div class="skills">' + pids.map(id => {
    const x = td.pb[id];
    return probRow(PB(id), x.f != null ? 'решена, с первой попытки ' + Math.round(100 * x.f) + ' %' : 'начата: ' + x.n + ' ' + plural(x.n, 'вопрос', 'вопроса', 'вопросов') + ', верно ' + x.ok);
  }).join('') + '</div>';
  const exs = DB.exams.filter(e => (e.t1 || e.t0) >= t0);
  if (exs.length) h += '<section class="card"><h3>Пробники</h3><div class="lst">' + exs.map(e => '<div class="lrow"><span class="lic num">' + (e.mode === 'diag' ? e.ok + '/' + e.n : n20(e.note)) + '</span><span class="lt"><b>' + esc(MODES[e.mode] ? MODES[e.mode].ru : e.mode) + '</b><span class="muted">' + (e.mode === 'diag' ? 'верно ' + e.ok + ' из ' + e.n : n20(e.note) + ' из ' + e.max) + '</span></span></div>').join('') + '</div></section>';
  shell(h);
  if ($('#bCode')) $('#bCode').onclick = sendCode;
}
/* the reminder: first after 10 answers, then once a week if 30 more answers were added */
function backupDue() { const n = totalTasks(); return DB.bk.at ? n - (DB.bk.n || 0) >= 30 && Date.now() - DB.bk.at > 7 * 864e5 : n >= 10; }
function warnHtml() { return SAVE_FAIL ? '<section class="card warnc"><b>Не получается сохранить прогресс</b><p class="muted">Память браузера переполнена. Сохрани копию файлом («Я → Настройки») и освободи место на устройстве.</p></section>' : ''; }
function syncWarn() { const a = $('#app'); if (a && SAVE_FAIL && !$('.warnc')) a.insertAdjacentHTML('afterbegin', warnHtml()); }

/* ---------- Programme: chapters, search ---------- */
const plainKey = x => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ё/g, 'е');
function viewProg() {
  chrome({ title: 'Программа', tab: 1 });
  const r = ready();
  let h = '<div class="prtop"><input class="inp plain" id="pq" type="search" placeholder="Найти тему: дроби, Thalès…" autocomplete="off" inputmode="search" aria-label="поиск темы"><div class="prn"><span>Освоено тем: <b>' + r.m + '</b> из ' + r.n + '</span><div class="bar"><i style="width:' + pct(r.m, r.n) + '%"></i></div></div></div>';
  const weak = TOPICS.filter(t => isWeak(t.id)).length;
  if (weak) h += '<a class="card rcard" href="#/t/err"><span class="lic">' + ico('redo') + '</span><span class="lt"><b>Работа над ошибками</b><span class="muted">' + weak + ' ' + plural(weak, 'тема', 'темы', 'тем') + ' с недавними ошибками</span></span></a>';
  h += '<div id="pfound" class="skills" hidden></div>';
  h += '<div class="lst2" id="pchs">' + CHAPTERS.map((c, i) => {
    const [m, n] = chProgress(c.id); const np = PROBLEMS.filter(p => p.ch === c.id).length; if (!n && !np) return '';
    const due = TOPICS.filter(t => t.ch === c.id && isDue(t.id)).length;
    return '<a class="card chcard" href="#/ch/' + c.id + '"><span class="chtop"><span class="chnum">Глава ' + (i + 1) + '</span><span class="chtitle">' + esc(c.ru) + '</span><span class="chru" lang="fr">' + esc(c.fr) + '</span></span><span class="bar"><i style="width:' + pct(m, n) + '%"></i></span><span class="meta">тем освоено ' + m + ' из ' + n + (np ? ' · задач: ' + np : '') + (due ? ' · <b class="duec">повторить: ' + due + '</b>' : '') + '</span></a>';
  }).join('') + '</div>';
  if (AUTOS.length) { const a = autosDone(); h += '<a class="card rcard" href="#/officiel"><span class="lic">' + ico('list') + '</span><span class="lt"><b>Автоматизмы: список министерства</b><span class="muted">' + AUTOS.length + ' умений для Partie 1 — освоено ' + a + '</span></span></a>'; }
  shell(h);
  const all = TOPICS.map(t => ({ k: plainKey(t.ru + ' ' + t.fr + ' ' + CH(t.ch).ru), html: topicRow(t) })).concat(PROBLEMS.map(p => ({ k: plainKey(p.ru + ' ' + p.fr + ' ' + p.src + ' задача'), html: probRow(p) })));
  $('#pq').addEventListener('input', e => {
    const q = plainKey(e.target.value.trim()), box = $('#pfound');
    if (q.length < 2) { box.hidden = true; $('#pchs').hidden = false; return; }
    const ws = q.split(/\s+/), found = all.filter(x => ws.every(w => x.k.includes(w))).slice(0, 30);
    box.innerHTML = found.length ? found.map(x => x.html).join('') : '<p class="muted">Ничего не нашлось. Попробуй другое слово — по-русски или по-французски.</p>';
    box.hidden = false; $('#pchs').hidden = true;
  });
}
/* a row of the list: the name over the whole width, the French name, and one mark on the right:
   ✓ — mastered, 5/7 — in work, an amber arrow — time to repeat, an empty ring — not begun */
const mark = (cls, inner, lab, a) => '<span class="mk' + (cls ? ' ' + cls : '') + '"' + (a ? ' style="--a:' + a + '%"' : '') + ' role="img" aria-label="' + lab + '"><span>' + inner + '</span></span>';
/* note — on «Сегодня»: what was done in the topic today, instead of the French name */
function topicRow(t, note) {
  const s = skOf(t.id), k = Math.min(MASTER_N, s.s || 0);
  const m = isDue(t.id) ? mark('due', ico('redo'), 'пора повторить') : s.m ? mark('ok', ico('check'), 'освоена') : s.a ? mark('', k + '/' + MASTER_N, 'в работе: ' + k + ' из ' + MASTER_N, Math.round(100 * k / MASTER_N)) : mark('', '', 'ещё не начата');
  return '<a class="skill" href="#/t/' + t.id + '"><span class="nm"><b>' + esc(nbf(t.ru)) + '</b>' + (note ? '<span class="muted">' + note + '</span>' : '<span class="frn" lang="fr">' + esc(t.fr) + '</span>') + '</span>' + m + '</a>';
}
function probRow(p, note) {
  const s = DB.pb[p.id], f = s ? Math.round(100 * s.best) : 0;
  return '<a class="skill" href="#/pb/' + p.id + '"><span class="nm"><b>' + esc(p.ru) + '</b><span class="' + (note ? 'muted' : 'frn') + '">' + (note || p.pts + ' ' + plural(p.pts, 'балл', 'балла', 'баллов') + ' · ' + esc(p.src)) + '</span></span>' + (!s ? mark('', '', 'ещё не решалась') : f >= 100 ? mark('ok', ico('check'), 'решена полностью') : mark('', f + '%', 'лучший результат ' + f + '%', f)) + '</a>';
}
function viewChapter(id) {
  const c = CH(id); if (!c) return go('#/prog');
  chrome({ title: 'Глава ' + chNum(id), back: '#/prog', tab: 1 });
  const [m, n] = chProgress(id);
  let h = '<section class="card hero"><div class="htx"><b class="h2">' + esc(c.ru) + '</b><span class="frn" lang="fr">' + esc(c.fr) + '</span></div><div class="bar"><i style="width:' + pct(m, n) + '%"></i></div>' +
    '<div class="row"><a class="btn primary" href="#/t/mix:' + id + '">' + ico('play') + 'Вперемешку</a>' + (FICHES.some(f => f.ch === id) ? '<a class="btn" href="#/fiche/' + id + '">' + ico('book') + 'Шпаргалка</a>' : '') +
    (LAB[id] ? '<a class="btn" href="#/lab/' + id + '">' + ico(LAB[id].ic) + 'Песочница</a>' : '') + '</div></section>';
  h += lessonsHtml(id);
  [[1, 'База', 'то, на чём держится всё остальное'], [2, 'Уровень бревета', 'как на экзамене']].forEach(([l, nm, sub]) => {
    const ts = TOPICS.filter(t => t.ch === id && t.lvl === l); if (!ts.length) return;
    h += '<div class="sechead">' + nm + '<span class="secsub">' + sub + '</span></div><div class="skills">' + ts.map(t => topicRow(t)).join('') + '</div>';
  });
  const pbs = PROBLEMS.filter(p => p.ch === id);
  if (pbs.length) h += '<div class="sechead">Задачи Partie 2<span class="secsub">с контекстом и обоснованиями</span></div><div class="skills">' + pbs.map(p => probRow(p)).join('') + '</div>';
  shell(h);
}
/* ---------- the official list of automatismes (Partie 1): each skill with the topics that train it ---------- */
const autoState = a => { const ts = (a.topics || []).filter(id => TP(id)); return !ts.length ? -1 : ts.every(isM) ? 2 : ts.some(id => DB.sk[id] && DB.sk[id].a) ? 1 : 0; };
const autosDone = () => AUTOS.filter(a => autoState(a) === 2).length + ' из ' + AUTOS.length;
let OFFTR = false;
function viewOfficiel() {
  chrome({ title: 'Автоматизмы', back: '#/prog', tab: 1, words: true, tr: true, trOn: OFFTR, onTr: on => { OFFTR = on; } });
  let h = '<section class="card"><p class="muted" style="margin:0">Partie 1 бревета — 9 коротких вопросов без калькулятора, 20 минут, 6 баллов. Министерство опубликовало ориентировочный список того, что там спрашивают: ' + AUTOS.length + ' умений. Ниже — каждое из них и темы приложения, которые его тренируют. Освоено: <b>' + autosDone() + '</b>.</p></section>';
  const sec = a => a.sec || CH(a.dom).fr, doms = []; AUTOS.forEach(a => { if (!doms.includes(sec(a))) doms.push(sec(a)); });
  doms.forEach(dm => {
    h += '<div class="sechead" lang="fr">' + esc(dm) + '</div><div class="lst">' + AUTOS.filter(a => sec(a) === dm).map(a => {
      const st = autoState(a), ts = (a.topics || []).map(TP).filter(Boolean);
      return '<div class="card auto' + (st === 2 ? ' ok' : '') + '"><div class="autoh"><span class="lic num">' + a.n + '</span><div class="instr">' + bt({ fr: a.fr, ru: a.ru }) + '</div>' + (st === 2 ? '<span class="pill g">освоено</span>' : st === 1 ? '<span class="pill y">в работе</span>' : '') + '</div><div class="autot">' + ts.map(t => '<a class="tlink" href="#/t/' + t.id + '">' + esc(t.ru) + dotsHtml(skOf(t.id)) + '</a>').join('') + '</div></div>';
    }).join('') + '</div>';
  });
  shell(h, 'officiel');
}

/* ---------- mock exams ---------- */
function viewExam() {
  chrome({ title: 'Пробники', tab: 2 });
  let h = '';
  if (DB.cur) { const md = MODES[DB.cur.mode]; h += '<a class="card rcard late" href="#/exam/run"><span class="lic">' + ico('timer') + '</span><span class="lt"><b>Продолжить: ' + esc(md.ru) + '</b><span class="muted">Ответы сохранены. ' + (DB.cur.parts[DB.cur.part].end ? 'Осталось ' + mmss((DB.cur.parts[DB.cur.part].end - Date.now()) / 1000) : '') + '</span></span></a>'; }
  h += '<div class="lst">' + ['p1', 'p2', 'blanc', 'quick', 'diag'].map(k => { const md = MODES[k]; return '<button class="lrow" data-mode="' + k + '"><span class="lic big">' + ico(md.ic) + '</span><span class="lt"><b>' + md.ru + '</b><span class="frn" lang="fr">' + md.fr + '</span><span class="muted">' + md.sub + '</span></span>' + ico('play') + '</button>'; }).join('') + '</div>';
  const hist = DB.exams.slice().reverse();
  if (hist.length) h += '<div class="sechead">История</div><div class="lst">' + hist.slice(0, 15).map((e, i) => '<' + (i === 0 && DB.last ? 'a href="#/exam/res"' : 'div') + ' class="lrow"><span class="lic num">' + (e.mode === 'diag' ? e.ok + '/' + e.n : n20(e.note)) + '</span><span class="lt"><b>' + esc(MODES[e.mode] ? MODES[e.mode].ru : e.mode) + '</b><span class="muted">' + new Date(e.t0).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + (e.mode === 'diag' ? '' : ' · ' + n20(e.note) + ' из ' + e.max) + '</span></span>' + (i === 0 && DB.last ? ico('eye') : '') + '</' + (i === 0 && DB.last ? 'a' : 'div') + '>').join('') + '</div>';
  shell(h);
  $$('[data-mode]').forEach(b => b.onclick = () => {
    const k = b.dataset.mode, md = MODES[k];
    const start = () => { newExam(k); go('#/exam/run'); };
    if (DB.cur) return confirmSheet('Начать новый пробник?', 'Незаконченный пробник «' + esc(MODES[DB.cur.mode].ru) + '» будет закрыт без оценки.', 'Начать новый', start, true);
    confirmSheet(md.ru, md.sub + '. ' + (k === 'diag' ? 'Подсказок нет; результат покажет, какие темы повторить.' : 'Таймер запустится сразу; перевода в пробнике нет. Если закрыть приложение, время продолжит идти.'), 'Начать', start);
  });
}

/* ---------- Me ---------- */
function viewMe() {
  chrome({ title: 'Я', tab: 3 });
  const r = ready(), tt = totalTasks(), dl = readyDelta(7), words = vcList().length, wd = vcDue().length, days = Math.max(0, daysTo(APP.exam));
  let h = '<section class="card mehero"><span class="lic big">' + esc((DB.name || '?')[0].toUpperCase()) + '</span><span class="lt"><span class="mename">' + esc(DB.name) + '</span><span class="muted">до бревета ' + dn(days) + ' · ' + esc(APP.examLabel) + '</span></span></section>';
  h += '<section class="card"><div class="pstats"><div><b>' + tt + '</b><span>заданий решено</span></div><div><b>' + r.m + '</b><span>тем освоено из ' + r.n + '</span></div><button type="button" id="bReady" aria-expanded="false"><b>' + r.p + '%</b><span><u>готовность</u>' + (dl ? ' · ' + (dl > 0 ? '+' : '−') + Math.abs(dl) + ' за неделю' : '') + '</span></button></div>' +
    '<p class="meta" id="rdHow" hidden>Готовность = 50 % темы + 25 % задачи Partie 2 + 25 % последний пробник (' + (r.ex == null ? 'ещё не было' : r.ex + '%') + '). Тема освоена после ' + MASTER_N + ' верных ответов подряд.</p>' + weekChart() + '</section>';
  /* connected to the cloud: the code is only a spare way — at the very bottom */
  const cloud = !!cloudOf(DB.id);
  const codeCard = '<section class="card" id="codes"><h3>' + (cloud ? 'Запасной код' : 'Код прогресса') + '</h3><p class="muted">' + (cloud ? 'Прогресс хранится на этом устройстве и в облаке. Код можно отправить и вставить, как раньше. ' : 'Прогресс только на этом устройстве. ') + (DB.bk.at ? 'Код отправлен ' + new Date(DB.bk.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + '.' : 'Код ещё не отправлялся.') + '</p><div class="row codebtns"><button class="btn primary big" id="bCode">' + ico('share') + 'Отправить код</button><button class="btn big" id="bPaste">' + ico('load') + 'Вставить код</button></div></section>';
  h += (cloud ? '' : codeCard) + '<section class="card" id="cloud">' + cloudHtml() + '</section>';
  h += '<div class="lst">' + [['#/mots', 'dico', 'Мои слова', words ? words + ' ' + plural(words, 'слово', 'слова', 'слов') + (wd ? ' · повторить: ' + wd : '') : 'слова из заданий, которые стоит выучить'],
    ['#/pr', 'save', 'Печать и PDF', 'лист по теме, вариант Partie 1, задача, Brevet blanc — файлом PDF'],
    ['#/settings', 'gear', 'Настройки', 'имя, PIN, клавиатура, тема, копии']].map(([href, ic, t, s]) => '<a class="lrow" href="' + href + '"><span class="lic">' + ico(ic) + '</span><span class="lt"><b>' + t + '</b><span class="muted">' + esc(s) + '</span></span></a>').join('') + '</div>';
  h += '<div class="row"><button class="btn" id="bSwitch">' + ico('swap') + 'Сменить ученика</button></div>' + (cloud ? codeCard : '');
  shell(h);
  $('#bSwitch').onclick = () => { signOut(); go('#/login'); };
  $('#bCode').onclick = sendCode; $('#bPaste').onclick = pasteCode; cloudWire();
  $('#bReady').onclick = () => { const x = $('#rdHow'); x.hidden = !x.hidden; $('#bReady').setAttribute('aria-expanded', String(!x.hidden)); };
}
/* ---------- «Облако»: the personal code of this student ---------- */
function cloudHtml() {
  const c = cloudOf(DB.id), U = CLOUD_UI;
  let h = '<h3>Облако' + (c ? ' <span class="pill ' + (c.err ? 'r' : 'g') + '">' + (c.err ? 'не сохранено' : 'подключено') + '</span>' : '') + '</h3>';
  if (U.edit) return h + '<p class="muted">Введи личный код — его даёт репетитор. У каждого ученика свой код.</p>' + codeInput('clCode', U.text) + (U.err ? '<div class="fb bad" id="clErr" role="alert">' + esc(U.err) + '</div>' : '') +
    '<div class="row"><button class="btn primary" id="clGo"' + (U.busy ? ' disabled' : '') + '>' + (U.busy ? 'Проверяю…' : 'Подключить') + '</button><button class="btn ghost" id="clNo"' + (U.busy ? ' disabled' : '') + '>Отмена</button></div>';
  if (!c) return h + '<p class="muted">Если репетитор дал личный код, прогресс будет сохраняться ещё и в облаке, без имени, и откроется на любом твоём устройстве.</p><div class="row"><button class="btn" id="clEdit">Ввести личный код</button></div>';
  return h + '<p class="muted">' + (c.at ? 'Сохранено ' + new Date(c.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : 'Ещё не сохранено.') + (c.dirty && !c.err ? ' Новые ответы отправятся сами.' : '') + ' Чтобы продолжить на другом устройстве, введи там тот же код.</p>' +
    (c.err ? '<div class="fb near" id="clErr">' + esc(cloudErr(c.err)) + '</div>' : '') + (U.show ? '<p>Личный код: <b id="clMine">' + showCloudCode(c.code) + '</b></p>' : '') +
    '<div class="row"><button class="btn" id="clNow">Сохранить сейчас</button>' + (U.show ? '' : '<button class="btn" id="clShow">Показать код</button>') + '<button class="btn" id="clEdit">Другой код</button><button class="btn danger" id="clOff">Отключить</button></div>';
}
function cloudDraw() { const el = $('#cloud'); if (el && DB) { el.innerHTML = cloudHtml(); cloudWire(); } }
function cloudWire() {
  const U = CLOUD_UI, on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  on('clEdit', () => { Object.assign(U, { edit: true, text: '', err: '' }); cloudDraw(); $('#clCode').focus(); });
  on('clNo', () => { U.edit = false; cloudDraw(); });
  on('clShow', () => { U.show = true; cloudDraw(); });
  on('clGo', cloudConnect);
  on('clNow', () => { const id = DB.id; cloudSync(id, 'force').then(() => { const c = cloudOf(id); if (c && !c.err) toast(c.dirty ? 'Отправляю…' : 'Сохранено в облаке'); }); });
  on('clOff', () => confirmSheet('Отключить облако?', 'Прогресс останется на этом устройстве, новые ответы в облако уходить не будут. Подключиться снова можно тем же кодом.', 'Отключить', () => { cloudDrop(); viewMe(); }));
  const i = $('#clCode'); if (!i) return;
  i.addEventListener('input', () => { U.text = i.value; });
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); cloudConnect(); } });
}
async function cloudConnect() {
  const U = CLOUD_UI, id = DB.id, was = cloudOf(id); if (U.busy) return;
  if (was && normCloudCode(U.text) === was.code) { U.edit = false; cloudDraw(); return void cloudSync(id, 'force'); }
  U.busy = true; U.err = ''; cloudDraw();
  let r; try { r = await cloudAsk(U.text, id); } finally { U.busy = false; }
  if (!DB || DB.id !== id || !U.edit) return;
  if (r.err) { U.err = r.err; return cloudDraw(); }
  const link = () => { U.edit = U.show = false; closeSheet(); cloudLink(r.c, r.inc); toast('Личный код подключён'); if (location.hash === '#/me') viewMe(); };
  cloudDraw();
  /* there is progress both here and on the server: first the student sees what will change */
  if (r.inc && hasWork(DB) && hasWork(r.inc) && cloudSum(r.inc) !== cloudSum(DB)) return previewRestore(r.inc, { col: 'В облаке', go: link });
  link();
}
/* the server has answered: the lists and «Я» show the new state; a task on screen, a sheet and a field being typed in are left alone */
cloudShown = (id, changed) => {
  if (!DB || DB.id !== id || $('#sheet') || $('#clCode')) return;
  const a = document.activeElement;
  if (changed && /^(#\/?|#\/prog|#\/me|#\/ch\/[\w.-]+|#\/officiel)?$/.test(location.hash) && !(a && a.matches('input, textarea, select')) && !($('#pq') && $('#pq').value)) { const y = window.scrollY; route(); window.scrollTo(0, y); }
  else if (location.hash === '#/me') cloudDraw();
};
function weekChart() {
  const days = []; const d = today0(); d.setDate(d.getDate() - 13);
  for (let i = 0; i < 14; i++) { days.push(ymd(d)); d.setDate(d.getDate() + 1); }
  const mx = Math.max(10, ...days.map(k => DB.days[k] || 0));
  return '<div class="bplot">' + days.map(k => '<div class="bcol' + ((DB.days[k] || 0) > 0 ? ' ok' : '') + '"><i style="height:' + Math.round(100 * (DB.days[k] || 0) / mx) + '%"></i></div>').join('') + '</div><div class="blab">' + days.map((k, i) => '<span' + (i === 13 ? ' class="now"' : '') + '>' + (i % 2 === 1 ? '' : +k.slice(8)) + '</span>').join('') + '</div>';
}

/* ---------- settings ---------- */
function viewSettings() {
  chrome({ title: 'Настройки', back: '#/me', tab: 3 });
  const opt = (on, lab, act) => '<button class="btn small' + (on ? ' primary' : '') + '" data-act="' + act + '">' + lab + '</button>';
  const p = profOf(DB.id) || {}, sn = snaps(DB.id);
  let h = '<section class="card"><div class="ansbox"><label for="stName"><b>Имя</b></label><div class="row nowrap"><input class="inp plain" id="stName" value="' + esc(DB.name || '') + '" maxlength="30" autocomplete="given-name"><button class="btn primary" id="stSave">Сохранить</button></div></div></section>';
  h += '<section class="card setl"><div class="setr"><b>PIN</b><div class="row">' + (p.pin ? '<button class="btn small" id="stPin">Сменить PIN</button><button class="btn small danger" id="stPinOff">Убрать PIN</button>' : '<button class="btn small primary" id="stPin">Поставить PIN</button>') + '</div>' + (p.pin ? '<div class="row">' + opt(DB.pinAsk !== false, 'Спрашивать при каждом запуске', 'pinAsk:1') + opt(DB.pinAsk === false, 'Только при смене ученика', 'pinAsk:0') + '</div>' : '') + '<span class="meta">PIN защищает от случайного входа под чужим именем на этом устройстве.</span></div>';
  h += '<div class="setr"><b>Клавиатура для ответов</b><div class="row">' + opt(!DB.kbd, 'Математическая', 'kbd:0') + opt(!!DB.kbd, 'Обычная', 'kbd:1') + '</div></div>';
  if (navigator.vibrate) h += '<div class="setr"><b>Вибрация</b><div class="row">' + opt(DB.vib !== false, 'Включена', 'vib:1') + opt(DB.vib === false, 'Выключена', 'vib:0') + '</div></div>';
  h += '<div class="setr"><b>Тема оформления</b><div class="row">' + THEMES.map(t => opt(LS.get('theme', 'auto') === t, THEME_RU[t][0].toUpperCase() + THEME_RU[t].slice(1), 'theme:' + t)).join('') + '</div></div></section>';
  h += '<section class="card"><b>Копии прогресса</b><p class="muted">Приложение само делает копию раз в день и перед каждой загрузкой кода.</p><div class="row">' + (sn.length ? '<button class="btn small" id="dSnaps">' + ico('redo') + 'Вернуть копию</button>' : '') + '<button class="btn small" id="dSave">' + ico('save') + 'Сохранить файл</button><label class="btn small" for="dFile">' + ico('load') + 'Загрузить файл</label><input type="file" id="dFile" accept=".json,application/json" hidden></div><div class="lst" id="dList" hidden>' +
    sn.map((s, i) => '<button class="lrow" data-snap="' + i + '"><span class="lt"><b>' + new Date(s.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '</b><span class="muted">' + esc(s.why || '') + ' · заданий: ' + dbSummary(s.db).tasks + '</span></span></button>').join('') + '</div></section>';
  h += '<section class="card"><b>О приложении</b><p class="meta" style="margin:4px 0 8px">' + 'Версия ' + esc(VERSION) + ' · ' + (navigator.serviceWorker && navigator.serviceWorker.controller ? 'работает без интернета' : 'нужен интернет при первом запуске') + '</p><button class="btn small" id="stUpd">Проверить обновление</button></section>';
  shell(h);
  $('#stSave').onclick = () => { renameProfile($('#stName').value); toast('Сохранено'); viewSettings(); };
  $$('[data-act]').forEach(b => b.onclick = () => {
    const [k, v] = b.dataset.act.split(':');
    if (k === 'kbd') DB.kbd = v === '1';
    if (k === 'vib') { DB.vib = v === '1'; vib(20); }
    if (k === 'pinAsk') DB.pinAsk = v === '1';
    if (k === 'theme') { DB.th = v; setTheme(v); }
    save(); viewSettings();
  });
  $('#stPin').onclick = () => pinSheet('Новый PIN', async pin => { await setPin(pin); closeSheet(); toast('PIN сохранён'); viewSettings(); return true; });
  if ($('#stPinOff')) $('#stPinOff').onclick = () => confirmSheet('Убрать PIN?', 'Войти в профиль на этом устройстве сможет любой.', 'Убрать', async () => { await setPin(null); viewSettings(); }, true);
  $('#stUpd').onclick = updManual;
  $('#dSave').onclick = exportFile;
  $('#dFile').onchange = e => loadFile(e.target.files[0]);
  if ($('#dSnaps')) $('#dSnaps').onclick = () => { $('#dList').hidden = !$('#dList').hidden; };
  $$('[data-snap]').forEach(b => b.onclick = () => {
    const s = sn[+b.dataset.snap];
    confirmSheet('Вернуть это состояние?', 'Прогресс станет таким, каким был ' + new Date(s.at).toLocaleString('ru-RU') + '. Текущее состояние сохранится копией — его тоже можно будет вернуть.' + (cloudOf(DB.id) ? ' То, что уже сохранено в облаке, добавится снова.' : ''), 'Вернуть', () => {
      snapshot('перед возвратом'); const keep = { id: DB.id, name: DB.name, snapDay: DB.snapDay, th: DB.th || '' }; DB = Object.assign(migrate(JSON.parse(JSON.stringify(s.db))), keep); save(); toast('Готово'); go('#/');
    });
  });
}

function copyText(t) {
  const done = () => toast('Скопировано');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => fallbackCopy(t, done)); else fallbackCopy(t, done);
}
function fallbackCopy(t, cb) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); cb(); } catch (e) { /* not supported */ } a.remove(); }

/* ---------- cheat sheets and the dictionary ---------- */
function viewFiche(ch) {
  const c = CH(ch); if (!c) return go('#/prog');
  chrome({ title: 'Шпаргалка', back: '#/ch/' + ch, tab: 1, words: true });
  const fs = FICHES.filter(f => f.ch === ch);
  /* the formulas of a closed section are drawn when it is opened: the screen appears at once */
  const inner = f => (f.body || []).map(p => '<p>' + rt(p) + '</p>').join('') +
    (f.ex && f.ex.length ? '<div class="ex">' + f.ex.map(e => '<div><span class="muted">' + rt(e[0]) + '</span>' + (e[1] ? '<div class="mth">' + K(mi(e[1])) + '</div>' : '') + '</div>').join('') + '</div>' : '') +
    (f.frs && f.frs.length ? '<div class="redac"><div class="chl">По-французски — как писать на экзамене</div><div class="redtx frtx" lang="fr">' + f.frs.map(t => '<p>' + rt(frTypo(t)) + '</p>').join('') + '</div></div>' : '');
  shell('<section class="card theory"><span class="chnum">' + esc(c.ru) + '</span>' + fs.map((f, i) => '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.ru) + ' <span class="frn" lang="fr">' + esc(f.fr) + '</span></summary><div class="fbody">' + (i === 0 ? inner(f) : '') + '</div></details>').join('') + '</section>');
  $$('#app .theory details').forEach((d, i) => {
    const fill = () => { const b = d.querySelector('.fbody'); if (!b.firstChild) { b.innerHTML = inner(fs[i]); wrapWords(b); } };
    d.querySelector('summary').addEventListener('click', fill);      /* before the section opens — nothing blinks */
    d.addEventListener('toggle', () => { if (d.open) fill(); });     /* opened by the app itself (the screen after an update) */
  });
}
/* ---------- how to add the app to the home screen ---------- */
function viewInstall(first) {
  chrome({ title: 'Установка', back: first ? null : '#/me', tab: -1 });
  let h = '<section class="card login"><div class="logo">' + LOGO + '</div><h2>Сначала — на экран «Домой»</h2><p class="muted">На iPhone приложение с экрана «Домой» хранит прогресс отдельно от Safari и надёжнее: Safari стирает данные сайтов, которые не открывали неделю. Поэтому лучше сразу установить и заниматься только через иконку.</p></section>';
  h += '<section class="card"><h3>iPhone и iPad (Safari)</h3><ol class="gsteps"><li>Нажми кнопку «Поделиться» ' + ico('share') + ' внизу (на iPad — вверху).</li><li>Выбери «На экран „Домой“». Если не видно — прокрути список вниз.</li><li>Нажми «Добавить» и открой Brevet с новой иконки.</li></ol></section>';
  h += '<section class="card"><h3>Android (Chrome)</h3><ol class="gsteps"><li>Меню ⋮ справа вверху.</li><li>«Добавить на главный экран» → «Установить».</li></ol></section>';
  if (first) h += '<button class="btn ghost" id="bSafari">Продолжить в браузере</button>';
  shell(h);
  if ($('#bSafari')) $('#bSafari').onclick = () => { SS.set('safari', '1'); viewLogin(); };
}

/* ---------- routes ---------- */
ROUTES.push(
  [/^#\/?$/, () => viewToday()],
  [/^#\/officiel$/, () => viewOfficiel()],
  [/^#\/login/, () => { if (DB) signOut(); viewLogin(); }],
  [/^#\/install/, () => viewInstall(!DB)],
  [/^#\/prog$/, () => viewProg()],
  [/^#\/ch\/([\w.-]+)$/, m => viewChapter(m[1])],
  [/^#\/t\/([\w.:-]+)$/, m => viewPractice(m[1])],
  [/^#\/pb\/([\w.-]+)$/, m => viewProblem(m[1])],
  [/^#\/exam$/, () => viewExam()],
  [/^#\/exam\/run$/, () => viewExamRun()],
  [/^#\/exam\/res$/, () => viewExamResult()],
  [/^#\/me$/, () => { if (!CLOUD_UI.busy) Object.assign(CLOUD_UI, { edit: false, show: false }); viewMe(); }],
  [/^#\/settings$/, () => viewSettings()],
  [/^#\/data$/, () => go('#/settings')],
  [/^#\/fiche\/([\w.-]+)$/, m => viewFiche(m[1])]
);
const LOGO = '<svg viewBox="0 0 120 120" aria-hidden="true"><clipPath id="lgc"><rect width="120" height="120" rx="27"/></clipPath><g clip-path="url(#lgc)"><rect width="120" height="120" fill="#1F3558"/><path d="M0 0H120V46C80 58 40 58 0 46Z" fill="#294672"/></g><path d="M16 67L27 60L42 96L56 25H106" fill="none" stroke="#E3A94B" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><text x="79" y="95" text-anchor="middle" font-family="Lora B,Georgia,serif" font-weight="600" font-size="72" fill="#FBFAF7">B</text></svg>';
