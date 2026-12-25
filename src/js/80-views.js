/* ===================== SCREENS ===================== */

/* ---------- sign in: who studies (+ PIN, for those who set one before version 19) ---------- */
let PINTRY = { n: 0, until: 0 };
function viewLogin() {
  chrome({ title: 'Brevet', tab: -1 }); document.documentElement.classList.add('nologin');
  const ps = profiles().sort((a, b) => b.at - a.at);
  if (isIOS() && !isStandalone() && !ps.length && !SS.get('safari')) return viewInstall(true);
  if (!ps.length) return viewEntry();                       /* 81-entry.js */
  let h = '<section class="card login"><div class="logo">' + LOGO + '</div><h2>Brevet · математика</h2><p class="muted">Подготовка к бревету 2027: ' + esc(APP.examLabel) + '.</p></section>';
  h += '<section class="card"><h3>Кто занимается?</h3><div class="lst">' + studentGroups([]).map(([p, ...more]) => '<button class="lrow" data-prof="' + p.id + '"><span class="lic">' + esc((p.name || '?')[0].toUpperCase()) + '</span><span class="lt"><b>' + esc(p.name) + '</b><span class="muted">' + [p, ...more].filter(x => accOf(x.id)).map(x => accName(x.id)).concat(p.pin ? ['вход по PIN'] : []).join(' · ') + '</span></span>' + (p.pin ? ico('lock') : '') + '</button>').join('') + '</div></section>';
  h += '<div class="row"><button class="btn" id="bNew">' + ico('plus') + 'Новый ученик</button><button class="btn ghost" id="bMove">' + ico('load') + SET_T.movePaste + '</button></div>';
  shell(h);
  $$('[data-prof]').forEach(b => b.onclick = () => enterProfile(b.dataset.prof));
  $('#bNew').onclick = () => { shell('<section class="card morec"><h3>' + SET_T.add + '</h3><p>' + SET_T.addWhat + '</p>' + addField() + '</section><button class="btn ghost" id="bNoNew">' + ENTRY_T.back + '</button>'); addWire(); $('#bNoNew').onclick = route; };
  $('#bMove').onclick = pasteCode;
}
function enterProfile(id) {
  const p = profOf(id); if (!p) return;
  if (DB && DB.id !== id && !p.pin) return switchTo(id);
  if (!p.pin) { openProfile(id); document.documentElement.classList.remove('nologin'); return go(loginNext()); }
  pinSheet(p.name, async pin => {
    if (Date.now() < PINTRY.until) { toast('Подожди немного и попробуй снова'); return false; }
    if (await pinOk(p, pin)) { PINTRY.n = 0; closeSheet(); if (DB) signOut(); openProfile(id); document.documentElement.classList.remove('nologin'); go(loginNext()); return true; }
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
    const kin = cloudKin(p.id), ps = profiles(); ps.forEach(x => { if (kin.includes(x.id)) { x.pin = null; x.pinReset = Date.now(); } }); saveProfiles(ps);
    closeSheet(); if (DB) signOut(); openProfile(p.id); document.documentElement.classList.remove('nologin'); toast('PIN сброшен'); go('#/');
  };
}

/* ---------- the progress code: the student sends it to the tutor, the tutor sends it back ----------
   The code carries all of the progress: the tutor pastes it on his device,
   continues with the student at the lesson, then sends his code back — the student pastes it and goes on.
   A code always finds «its» student by the id (or the name) and only adds to the progress, never wipes it. */
function codeText() { return 'Brevet · ' + DB.name + ' · ' + new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + '\n' + (accOf(DB.id) ? ACC_T.report(accOf(DB.id)) + '\n' : '') + progressCode(); }
/* the account is written in the message in words, the code itself has not changed: so the code finds the profile of the same account */
const accInText = t => ACCS.find(a => String(t).includes(ACC_T.report(a))) || 0;
/* «Отправить код» — one tap: the share menu of the device (Telegram, WhatsApp…); where there is none (a computer) the text is copied */
function sendCode() {
  if (!DB) return;
  const text = codeText(), done = msg => { DB.bk = { at: Date.now(), n: totalTasks() }; cloudShared(DB); save(); toast(msg, 3500); route(); };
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
async function loadCode(txt) {
  let inc; try { inc = await readCode(txt); } catch (e) { return toast(normCloudCode(txt) ? ENTRY_T.isPersonal : e.message || 'Код не читается', 5000); }
  inc.acc = accInText(txt); takeProgress(inc);
}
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
/* which student the progress belongs to: this one, another one on this device, or a new one. The progress of different accounts is never mixed:
   the message names the account; an old message or the code alone does not — then the student chooses among the profiles that fit */
function takeProgress(inc) {
  closeSheet();
  const fits = p => !accOf(p.id) || !inc.acc || accOf(p.id) === inc.acc, all = profiles().filter(fits), nm = String(inc.name).toLowerCase();
  const byId = inc.src && all.find(p => p.id === inc.src), named = all.filter(p => p.name.toLowerCase() === nm), exact = inc.acc ? named.filter(p => accOf(p.id) === inc.acc) : [];
  const list = byId && (!inc.acc || accOf(byId.id) === inc.acc || !exact.length) ? [byId] : exact.length ? exact : named;
  if (list.length > 1) {
    const sh = openSheet('<h3>' + esc(inc.name) + ': ' + tasksWord(dbSummary(inc).tasks) + '</h3><p class="muted">С каким аккаунтом объединить прогресс из кода?</p><div class="accs">' + list.map(p => '<button type="button" class="btn wide accr" data-to="' + p.id + '"><span>' + esc(p.name) + (accOf(p.id) ? ' · ' + accName(p.id) : '') + '</span><span class="meta">' + tasksWord(cnt1(p.id)) + '</span></button>').join('') + '</div><button type="button" class="btn ghost wide" onclick="closeSheet()">Отмена</button>');
    return void $$('[data-to]', sh).forEach(b => { b.onclick = () => { closeSheet(); takeInto(profOf(b.dataset.to), inc, true); }; });
  }
  if (list.length) return takeInto(list[0], inc);
  const full = inc.name + (inc.acc ? ' · ' + ACC_NAMES[inc.acc] : '');
  confirmSheet('Новый ученик: ' + full, 'На этом устройстве ещё нет ученика «' + esc(full) + '». Добавить его вместе с прогрессом из кода?' + (DB ? ' Профиль «' + esc(DB.name) + '» останется как был.' : ''), 'Добавить', async () => {
    if (DB) signOut(); else if (!profiles().length) entryEnd();
    await createProfile(inc.name, null, inc.src); if (inc.acc) LS.set('off:' + DB.id, { acc: inc.acc, tag: -1, dev: null });
    applyIncoming(inc, 'прогресс из кода'); enterApp(); toast('Добавлен ученик «' + inc.name + '»'); go('#/');
  });
}
function takeInto(target, inc, sure) {
  if (DB && target.id === DB.id) return previewRestore(inc);
  const open = () => { if (DB) signOut(); openProfile(target.id); enterApp(); previewRestore(inc); };
  if (target.pin) return pinSheet(target.name, async pin => { if (await pinOk(target, pin)) { closeSheet(); open(); return true; } return false; });
  if (sure) return open();
  confirmSheet('Код ученика «' + target.name + '»', 'Это прогресс ученика «' + esc(target.name) + '». Открыть его профиль и добавить прогресс из кода?', 'Открыть', open);
}
/* two copies side by side: what is here and what comes */
function sumTable(x, y, col) {
  const a = dbSummary(x), b = dbSummary(y), row = (t, p, q) => '<tr><td>' + t + '</td><td>' + p + '</td><td>' + q + '</td></tr>';
  return '<table class="tbl"><tr><th></th><th>Сейчас</th><th>' + col + '</th></tr>' + row('Заданий решено', a.tasks, b.tasks) + row('Тем освоено', a.topics, b.topics) + row('Задач Partie 2', a.probs, b.probs) + row('Пробников', a.exams, b.exams) + '</table>';
}
/* before anything is changed: what is here now and what the copy holds */
function previewRestore(inc) {
  const sh = openSheet('<h3>' + esc(DB.name) + ': добавить прогресс?</h3>' + sumTable(DB, inc, 'В коде') +
    '<p class="muted">Ничего не сотрётся: прогресс объединится, а нынешний сохранится копией в «Настройках».</p><div class="row"><button class="btn primary" id="rsGo">Объединить</button><button class="btn ghost" id="rsNo">Отмена</button></div>');
  $('#rsGo', sh).onclick = () => { applyIncoming(inc, 'перед загрузкой кода'); closeSheet(); toast('Готово: прогресс объединён'); go('#/'); route(); };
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
  let h = '<div class="hello"><div class="hi">' + greet() + ', ' + esc(DB.name) + '!' + (accOf(DB.id) ? ' ' + accPill(accOf(DB.id)) : '') + '</div><div class="muted">' + WDAY[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()] + '</div></div>';
  /* only what matters, and only when it is needed: the progress can be lost, a mock exam is running, the app is not on the home screen */
  h += warnHtml();
  if (DB.cur) { const md = MODES[DB.cur.mode]; h += '<a class="card rcard late" href="#/exam/run"><span class="lic">' + ico('timer') + '</span><span class="lt"><b>Продолжить: ' + esc(md.ru) + '</b><span class="muted">' + (DB.cur.parts[DB.cur.part].end ? 'Время идёт: осталось ' + mmss((DB.cur.parts[DB.cur.part].end - Date.now()) / 1000) : 'Без таймера') + '</span></span></a>'; }
  h += contHtml() + hintCard();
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
  hintWire();
}
/* the reminder: first after 10 answers, then once a week if 30 more answers were added */
function backupDue() { const n = totalTasks(); return DB.bk.at ? n - (DB.bk.n || 0) >= 30 && Date.now() - DB.bk.at > 7 * 864e5 : n >= 10; }
function warnHtml() { return SAVE_FAIL ? '<section class="card warnc"><b>Не получается сохранить прогресс</b><p class="muted">Память браузера переполнена. Сохрани копию файлом («Настройки → Дополнительно → Вернуть копию») и освободи место на устройстве.</p></section>' : ''; }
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

/* ---------- «Я» — 83-me.js ---------- */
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
  const p = profOf(DB.id) || {};
  /* a PIN is no longer offered; who has one keeps it, and here it can be taken away */
  let h = '<section class="card setl">';
  if (p.pin) h += '<div class="setr"><b>PIN</b><div class="row"><button class="btn small" id="stPin">Сменить PIN</button><button class="btn small danger" id="stPinOff">Убрать PIN</button></div><div class="row">' + opt(DB.pinAsk !== false, 'Спрашивать при каждом запуске', 'pinAsk:1') + opt(DB.pinAsk === false, 'Только при смене ученика', 'pinAsk:0') + '</div><span class="meta">PIN защищает от случайного входа под чужим именем на этом устройстве.</span></div>';
  h += '<div class="setr"><b>Клавиатура для ответов</b><div class="row">' + opt(!DB.kbd, 'Математическая', 'kbd:0') + opt(!!DB.kbd, 'Обычная', 'kbd:1') + '</div></div>';
  if (navigator.vibrate) h += '<div class="setr"><b>Вибрация</b><div class="row">' + opt(DB.vib !== false, 'Включена', 'vib:1') + opt(DB.vib === false, 'Выключена', 'vib:0') + '</div></div>';
  h += '<div class="setr"><b>Тема оформления</b><div class="row">' + THEMES.map(t => opt(LS.get('theme', 'auto') === t, THEME_RU[t][0].toUpperCase() + THEME_RU[t].slice(1), 'theme:' + t)).join('') + '</div></div></section>';
  h += moreRows();
  h += '<section class="card"><b>О приложении</b><p class="meta" style="margin:4px 0 8px">' + 'Версия ' + esc(VERSION) + ' · ' + (navigator.serviceWorker && navigator.serviceWorker.controller ? 'работает без интернета' : 'нужен интернет при первом запуске') + '</p><button class="btn small" id="stUpd">Проверить обновление</button></section>';
  shell(h);
  $$('[data-act]').forEach(b => b.onclick = () => {
    const [k, v] = b.dataset.act.split(':');
    if (k === 'kbd') DB.kbd = v === '1';
    if (k === 'vib') { DB.vib = v === '1'; vib(20); }
    if (k === 'pinAsk') { DB.pinAsk = v === '1'; cloudKin(DB.id).forEach(id => { const d = id === DB.id ? null : LS.get('db:' + id, null); if (isObj(d)) { d.pinAsk = DB.pinAsk; LS.set('db:' + id, d); } }); }
    if (k === 'theme') { DB.th = v; setTheme(v); }
    save(); viewSettings();
  });
  if ($('#stPin')) $('#stPin').onclick = () => pinSheet('Новый PIN', async pin => { await setPin(pin); closeSheet(); toast('PIN сохранён'); viewSettings(); return true; });
  if ($('#stPinOff')) $('#stPinOff').onclick = () => confirmSheet('Убрать PIN?', 'Войти в профиль на этом устройстве сможет любой.', 'Убрать', async () => { await setPin(null); viewSettings(); }, true);
  $('#stUpd').onclick = updManual;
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
  [/^#\/me$/, () => meOpen()],
  [/^#\/settings\/(code|move|copies|add)$/, m => { Object.assign(MORE, { show: false, other: false, off: false }); if (!CLOUD_UI.busy) Object.assign(CLOUD_UI, { text: '', err: '' }); viewMore(m[1]); }],
  [/^#\/settings$/, () => viewSettings()],
  [/^#\/data$/, () => go('#/settings/copies')],
  [/^#\/fiche\/([\w.-]+)$/, m => viewFiche(m[1])]
);
const LOGO = '<svg viewBox="0 0 120 120" aria-hidden="true"><clipPath id="lgc"><rect width="120" height="120" rx="27"/></clipPath><g clip-path="url(#lgc)"><rect width="120" height="120" fill="#1F3558"/><path d="M0 0H120V46C80 58 40 58 0 46Z" fill="#294672"/></g><path d="M16 67L27 60L42 96L56 25H106" fill="none" stroke="#E3A94B" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><text x="79" y="95" text-anchor="middle" font-family="Lora B,Georgia,serif" font-weight="600" font-size="72" fill="#FBFAF7">B</text></svg>';
