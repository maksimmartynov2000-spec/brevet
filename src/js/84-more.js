/* ===================== «Настройки» → «Дополнительно» =====================
   Each line opens a screen of its own (#/settings/<page>): the personal code, the progress without the internet, the copies, one more student. */
const MORE = { show: false, other: false, off: false };
const moreCard = html => '<section class="card morec">' + html + '</section>';
const moreBtn = (id, text, cls) => '<button type="button" class="btn wide ' + (cls || '') + '" id="' + id + '">' + text + '</button>';
const SET_PAGES = {
  code: { title: SET_T.code, view() {
    const c = cloudOf(DB.id);
    if (!c) return moreCard('<p>' + SET_T.codeNone + '</p>' + moreBtn('mcEnter', SET_T.codeEnter, 'primary'));
    const code = showCloudCode(c.code);
    return moreCard('<p>' + SET_T.codeWhat + '</p>' + (MORE.show ? '<p><b id="myCode">' + code + '</b></p>' : moreBtn('mcShow', SET_T.codeShow)))
      + moreCard('<p>' + SET_T.otherWhat + '</p>' + (MORE.other ? '<div id="codeBox">' + codeField() + '</div>' : moreBtn('mcOther', SET_T.other)))
      + moreCard('<p>' + SET_T.offWhat + '</p>' + (MORE.off ? '<p>' + SET_T.offAgain(code) + '</p>' + moreBtn('mcOffYes', SET_T.offYes, 'danger') + moreBtn('mcOffNo', SET_T.offNo) : moreBtn('mcOff', SET_T.off, 'danger')));
  }, wire(on) {
    const set = (k, f) => () => { Object.assign(MORE, { show: false, other: false, off: false }); if (k) MORE[k] = true; viewMore('code'); if (f) f(); };
    on('mcEnter', codeEnter); on('mcShow', set('show')); on('mcOff', set('off')); on('mcOffNo', set());
    on('mcOther', set('other', () => $('#inCloud').focus()));
    on('mcOffYes', () => { cloudDrop(); set()(); toast(SET_T.offDone, 3500); });
    codeWire();
  } },
  move: { title: SET_T.move, view: () => moreCard('<p>' + SET_T.moveOut + '</p>' + moreBtn('bCode', ico('share') + SET_T.moveSend) + (DB.bk.at ? '<p class="meta">Код отправлен ' + new Date(DB.bk.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + '.</p>' : ''))
    + moreCard('<p>' + SET_T.moveIn('BRV3.') + '</p>' + moreBtn('bPaste', ico('load') + SET_T.movePaste)), wire(on) { on('bCode', sendCode); on('bPaste', pasteCode); } },
  copies: { title: SET_T.copies, view() {
    const sn = snaps(DB.id);
    return moreCard('<p>' + SET_T.copiesWhat + '</p>' + (sn.length ? '<div class="lst" id="dList">' + sn.map((s, i) => '<button type="button" class="lrow" data-snap="' + i + '"><span class="lt"><b>' + new Date(s.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '</b><span class="muted">' + esc(s.why || '') + ' · заданий: ' + dbSummary(s.db).tasks + '</span></span></button>').join('') + '</div>' : '<p>Копий пока нет.</p>'))
      + moreCard('<div class="row"><button type="button" class="btn small" id="dSave">' + ico('save') + 'Сохранить файл</button><label class="btn small" for="dFile">' + ico('load') + 'Загрузить файл</label><input type="file" id="dFile" accept=".json,application/json" hidden></div>');
  }, wire(on) {
    on('dSave', exportFile); $('#dFile').onchange = e => loadFile(e.target.files[0]);
    const sn = snaps(DB.id);
    $$('[data-snap]').forEach(b => { b.onclick = () => {
      const s = sn[+b.dataset.snap];
      confirmSheet('Вернуть это состояние?', 'Прогресс станет таким, каким был ' + new Date(s.at).toLocaleString('ru-RU') + '. Текущее состояние сохранится копией — его тоже можно будет вернуть.' + (cloudOf(DB.id) ? ' То, что уже сохранено в облаке, добавится снова.' : ''), 'Вернуть', () => {
        snapshot('перед возвратом'); const keep = { id: DB.id, name: DB.name, snapDay: DB.snapDay, th: DB.th || '' }; DB = Object.assign(migrate(JSON.parse(JSON.stringify(s.db))), keep); save(); cloudSync(DB.id, 'force'); toast('Готово'); go('#/');
      });
    }; });
  } },
  add: { title: SET_T.add, view: () => moreCard('<p>' + SET_T.addWhat + '</p>' + addField()), wire: addWire }
};
function viewMore(page) {
  const p = SET_PAGES[page], y = VIEW.title === p.title ? scrollY : 0;
  chrome({ title: p.title, back: '#/settings', tab: 3 }); shell('<div class="more">' + p.view() + '</div>');
  p.wire((id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; }); window.scrollTo(0, y);
}
const moreRows = () => '<section class="card"><b>' + SET_T.more + '</b><div class="lst morel">' + Object.keys(SET_PAGES).map(k => '<a class="lrow" href="#/settings/' + k + '"><span class="lt"><b>' + SET_PAGES[k].title + '</b></span><span class="meta" aria-hidden="true">›</span></a>').join('') + '</div></section>';

/* one more student: only the name; the code can be typed later (here and on «Кто занимается?») */
const addField = () => '<div class="row nowrap codef"><input class="inp plain" id="inNew" type="text" aria-label="Имя ученика" maxlength="30" enterkeyhint="done" autocomplete="off" placeholder="Имя ученика"><button type="button" class="btn primary" id="addOk">Добавить</button></div>';
function addWire() {
  const i = $('#inNew'), ok = async () => {
    const nm = normName(i.value); if (!nm) { i.focus(); return toast('Напишите имя'); }
    if (profiles().some(p => p.name.toLowerCase() === nm.toLowerCase())) return toast('Такое имя уже есть на этом устройстве');
    if (DB) signOut();
    await createProfile(nm); enterApp(); go(loginNext()); toast('Добавлен ученик ' + nm);
  };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
  $('#addOk').onclick = ok;
}
