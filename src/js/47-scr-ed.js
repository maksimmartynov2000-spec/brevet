/* ===================== SCRATCH ON THE SCREEN: the editor, the stage, running block by block =====================
   Editing works by taps on every device: tap a block of the script — the next block from the palette goes after it
   (tap the top of a loop — inside the loop, its bottom edge — after the loop); tap a white field of a block — type a
   number or put a reporter into it (réponse, x, opérateurs…). On a tablet and a computer blocks can also be dragged.
   The stage runs the script: «▶» at the chosen speed, «Шаг» one block at a time with the block lit up in the script.
   The model, the interpreter and the pictures of blocks are src/js/22-scr.js. */

const SX = {};               /* id → the state of an editor on the screen */
let SX_CLIP = null;

/* ---------- paths: 's' (main script), 's.2.b' (the body of its 3rd block), 's.2.e' (sinon), 'd.0.b' (a definition) ---------- */
function sxListAt(prog, L) {
  const t = String(L).split('.');
  let x, k;
  if (t[0] === 'd') { x = prog.d[+t[1]].b; k = 3; } else { x = prog.s; k = 1; }
  for (; k < t.length; k += 2) x = x[+t[k]][t[k + 1]];
  return x;
}
/* the list a block id is in, and its index: 's.2.b.0' → ['s.2.b', 0] */
const sxSplit = bid => { const i = bid.lastIndexOf('.'); return [bid.slice(0, i), +bid.slice(i + 1)]; };
const sxBlock = (prog, bid) => { const [L, i] = sxSplit(bid); return sxListAt(prog, L)[i]; };
/* the block whose body a list is: 's.2.b' → { bid: 's.2', br: 'b' }; null for 's' and 'd.0.b' */
function sxParent(L) { const t = L.split('.'); if (t.length < 3 || (t[0] === 'd' && t.length < 4)) return null; return { bid: t.slice(0, -1).join('.'), br: t[t.length - 1] }; }
const sxIsC = b => !!b && !!SCR_OPS[b.o] && /^(c|e|cap)$/.test(SCR_OPS[b.o].s || '');
/* an input inside a block: 'a.0' or 'a.0.a.1' (a reporter in a reporter) */
function sxArgGet(b, ap) { const t = ap.split('.'); let x = b; for (let k = 0; k < t.length; k += 2) { if (!x || !x.a) return undefined; x = x.a[+t[k + 1]]; } return x; }
function sxArgSet(b, ap, v) { const t = ap.split('.'); let x = b; for (let k = 0; k < t.length - 2; k += 2) x = x.a[+t[k + 1]]; x.a[+t[t.length - 1]] = v; }

/* ---------- what kind of value an input takes ---------- */
const SX_TEXT = { say: [0], sayt: [0], ask: [0], join: [0, 1], set: [1], eq: [0, 1] };
const SX_BOOL = { if: [0], ifelse: [0], until: [0], and: [0, 1], or: [0, 1], not: [0] };
function sxSlotKind(owner, k) {
  if (!owner) return 'n';
  if ((owner.o === 'set' && k === 0) || (owner.o === 'change' && k === 1)) return 'v';
  if (owner.o === 'pcol') return 'c';
  if ((SX_BOOL[owner.o] || []).includes(k)) return 'b';
  if ((SX_TEXT[owner.o] || []).includes(k)) return 's';
  return 'n';
}
/* new blocks: the default values of Scratch 3 (French) */
const SX_NEW = {
  flag: () => SB.flag(), move: () => SB.move(10), turnR: () => SB.turnR(15), turnL: () => SB.turnL(15), point: () => SB.point(90),
  goto: () => SB.goto(0, 0), glide: () => SB.glide(1, 0, 0), chx: () => SB.chx(10), setx: () => SB.setx(0), chy: () => SB.chy(10), sety: () => SB.sety(0),
  say: () => SB.say('Bonjour !'), sayt: () => SB.say('Bonjour !', 2), show: () => SB.show(), hide: () => SB.hide(),
  clear: () => SB.clear(), pd: () => SB.pd(), pu: () => SB.pu(), pcol: () => SB.pcol('#2F6FDE'), psize: () => SB.psize(1),
  wait: () => SB.wait(1), repeat: () => SB.repeat(10, []), forever: () => SB.forever([]), if: () => SB.if(null, []), ifelse: () => SB.ifelse(null, [], []),
  until: () => SB.until(null, []), stop: () => SB.stop(), ask: () => SB.ask('Quel est ton nom ?'),
  set: v => SB.set(v || 'x', 0), change: v => SB.change(v || 'x', 1),
  answer: () => SB.ans(), xpos: () => SB.xpos(), ypos: () => SB.ypos(), dir: () => SB.dir(),
  add: () => SB.add('', ''), sub: () => SB.sub('', ''), mul: () => SB.mul('', ''), div: () => SB.div('', ''),
  rand: () => SB.rand(1, 10), mod: () => SB.mod('', ''), round: () => SB.round(''), sqrt: () => SB.sqrt(''), join: () => SB.join('pomme ', 'banane'),
  gt: () => SB.gt('', 50), lt: () => SB.lt('', 50), eq: () => SB.eq('', 50), and: () => SB.and(null, null), or: () => SB.or(null, null), not: () => SB.not(null)
};
const SX_CATS = ['events', 'motion', 'looks', 'pen', 'control', 'sensing', 'variables', 'myblocks'];
const SX_ALL = ['flag', 'move', 'turnR', 'turnL', 'point', 'goto', 'glide', 'chx', 'setx', 'chy', 'sety', 'say', 'sayt', 'show', 'hide', 'clear', 'pd', 'pu', 'pcol', 'psize',
  'wait', 'repeat', 'forever', 'if', 'ifelse', 'until', 'stop', 'ask', 'set', 'change', 'answer', 'xpos', 'ypos', 'dir', 'add', 'sub', 'mul', 'div', 'rand', 'mod', 'round', 'sqrt', 'join', 'gt', 'lt', 'eq', 'and', 'or', 'not'];
const SX_REPS = ['answer', 'xpos', 'ypos', 'dir', 'add', 'sub', 'mul', 'div', 'rand', 'mod', 'round', 'sqrt', 'join'];
const SX_BOOLS = ['gt', 'lt', 'eq', 'and', 'or', 'not'];
const SX_PENC = ['#2F6FDE', '#1C2330', '#D23B3B', '#2F9E57', '#E3A94B', '#8E44AD'];
/* the Russian meaning of each block, for «Перевод» and the lessons */
const SX_RU = {
  flag: 'когда нажат зелёный флажок', move: 'пройти … шагов', turnR: 'повернуть по часовой на … градусов', turnL: 'повернуть против часовой на … градусов',
  point: 'повернуться в направлении …', goto: 'перейти в точку x: … y: …', glide: 'плыть … секунд к точке x: … y: …', chx: 'изменить x на …', setx: 'установить x равным …',
  chy: 'изменить y на …', sety: 'установить y равным …', say: 'сказать …', sayt: 'говорить … в течение … секунд', show: 'показаться', hide: 'спрятаться',
  clear: 'стереть всё', pd: 'опустить перо (рисовать)', pu: 'поднять перо (не рисовать)', pcol: 'цвет пера …', psize: 'толщина пера …', wait: 'ждать … секунд',
  repeat: 'повторить … раз', forever: 'повторять всегда', if: 'если …, то', ifelse: 'если …, то … иначе', until: 'повторять, пока не …', stop: 'остановить всё',
  ask: 'спросить … и ждать ответа', set: 'задать переменной значение', change: 'изменить переменную на …', call: 'свой блок'
};

/* ---------- blocks as HTML ---------- */
function sxArgHtml(a, path, owner, k, ctx) {
  const kind = sxSlotKind(owner, k), dIn = ctx.ro ? '' : ' data-in="' + path + '"';
  if (kind === 'v') return '<span class="sdd"' + dIn + '>' + esc(a && a.q != null ? '…' : a) + '<i>▾</i></span>';
  if (kind === 'c' && typeof a === 'string' && a[0] === '#') return '<span class="scol"' + dIn + '><i style="background:' + esc(a) + '"></i></span>';
  if (a == null || a === '') return kind === 'b' ? '<span class="sbo empty"' + dIn + '></span>' : '<span class="si empty"' + dIn + '></span>';
  if (typeof a !== 'object') return '<span class="si"' + dIn + '>' + esc(scrNumS(a)) + '</span>';
  if (a.q != null) return '<span class="si q">' + esc(ctx.blankLab ? ctx.blankLab(a) : '…') + '</span>';
  if (a.v != null) return '<span class="sr cat-variables"' + dIn + '>' + esc(a.v) + '</span>';
  if (a.p != null) return '<span class="sr cat-myblocks"' + dIn + '>' + esc(a.p) + '</span>';
  const op = SCR_OPS[a.o]; if (!op) return '<span class="si">?</span>';
  const inner = sxLabelHtml(a, op.l, path, ctx);
  return op.s === 'bool' ? '<span class="sbo cat-' + op.c + '"' + dIn + '>' + inner + '</span>' : '<span class="sr cat-' + op.c + '"' + dIn + '>' + inner + '</span>';
}
const SX_FLAG = '<svg class="sflag" viewBox="0 0 20 22" aria-label="drapeau vert"><path d="M3 2v18" style="fill:none;stroke:#45993D;stroke-width:2.4;stroke-linecap:round"/><path d="M4 2.5c4.5-2.5 9 2.5 14 0v10c-5 2.5-9.5-2.5-14 0z" style="fill:#4CBF56;stroke:#45993D;stroke-width:1.2;stroke-linejoin:round"/></svg>';
function sxLabelHtml(b, l, path, ctx) {
  return String(l).split(/(%\d|%F|%M|%S)/).map(p => {
    if (!p) return '';
    if (p === '%F') return SX_FLAG;
    if (p === '%M') return '<span class="sdd">racine<i>▾</i></span>';
    if (p === '%S') return '<span class="sdd">tout<i>▾</i></span>';
    if (/^%\d$/.test(p)) { const k = +p[1] - 1; return sxArgHtml((b.a || [])[k], path + '.a.' + k, b, k, ctx); }
    return p.trim() ? '<span class="sl">' + esc(p.trim()) + '</span>' : '';
  }).join('');
}
function sxCallLabel(b, ctx) { const d = (ctx.defs || {})[b.n]; return d ? d.l : b.n + (b.a || []).map((_, i) => ' %' + (i + 1)).join(''); }
function sxBlockHtml(b, bid, ctx) {
  if (b.q != null && b.t === 'b') return '<div class="sb blank" data-b="' + bid + '"><span class="sl">' + esc(ctx.blankLab ? ctx.blankLab(b) : '…') + '</span></div>';
  const op = b.o === 'call' ? { c: 'myblocks', l: sxCallLabel(b, ctx) } : SCR_OPS[b.o];
  if (!op) return '<div class="sb" data-b="' + bid + '">?</div>';
  const cls = 'sb cat-' + op.c + (op.s === 'hat' ? ' hat' : '') + (op.s === 'end' || op.s === 'cap' ? ' end' : '') + (ctx.sel === bid ? ' on' : '') + (ctx.run === bid ? ' run' : '');
  const lab = sxLabelHtml(b, op.l, bid, ctx) + (ctx.ru && SX_RU[b.o] ? '<span class="sru">' + esc(SX_RU[b.o]) + '</span>' : '');
  if (!sxIsC(b)) return '<div class="' + cls + '" data-b="' + bid + '"><div class="sbh">' + lab + '</div></div>';
  let h = '<div class="' + cls + ' c" data-b="' + bid + '"><div class="sbh" data-part="in">' + lab + '</div>' + sxListHtml(b.b || [], bid + '.b', ctx);
  if (op.s === 'e') h += '<div class="sbh sbe" data-part="else"><span class="sl">sinon</span></div>' + sxListHtml(b.e || [], bid + '.e', ctx);
  return h + '<div class="sbf" data-part="after"></div></div>';
}
function sxListHtml(list, L, ctx) {
  const inBody = L !== 's' && !/^d\.\d+\.b$/.test(L);
  let h = '<div class="sbl' + (inBody ? ' body' : '') + '" data-l="' + L + '">';
  list.forEach((b, i) => { h += sxGap(L, i, ctx) + sxBlockHtml(b, L + '.' + i, ctx); });
  h += sxGap(L, list.length, ctx);
  if (inBody && !list.length) h += '<div class="sslot" data-l="' + L + '"></div>';
  return h + '</div>';
}
const sxGap = (L, i, ctx) => '<div class="sg' + (ctx.cur && ctx.cur.L === L && ctx.cur.i === i ? ' on' : '') + '" data-l="' + L + '" data-i="' + i + '"></div>';
function sxDefHtml(d, k, ctx) {
  const L = 'd.' + k + '.b';
  const proto = String(d.l).split(/(%\d)/).map(p => (/^%\d$/.test(p) ? '<span class="sr cat-myblocks">' + esc(d.p[+p[1] - 1]) + '</span>' : p.trim() ? '<span class="sl">' + esc(p.trim()) + '</span>' : '')).join('');
  return '<div class="sstack"><div class="sb cat-myblocks hat def" data-def="' + k + '"><div class="sbh"><span class="sl">définir</span><span class="sproto">' + proto + '</span></div></div>' + sxListHtml(d.b, L, ctx) + '</div>';
}
/* the whole program: definitions of «Mes Blocs», then the main script */
function sxProgHtml(prog, ctx) {
  ctx.defs = {}; (prog.d || []).forEach(d => { ctx.defs[d.n] = d; });
  return (prog.d || []).map((d, k) => sxDefHtml(d, k, ctx)).join('') + '<div class="sstack main">' + sxListHtml(prog.s, 's', ctx) + '</div>';
}
/* a block as plain text («avancer de 50 pas») — for answers and messages */
function scrBlockText(b) {
  if (!b) return '';
  const op = b.o === 'call' ? { l: b.n + (b.a || []).map((_, i) => ' %' + (i + 1)).join('') } : SCR_OPS[b.o]; if (!op) return '?';
  const arg = (a, k) => {
    if (a == null) return '…';
    if (typeof a !== 'object') return (b.o === 'set' && k === 0) || (b.o === 'change' && k === 1) ? String(a) : '(' + scrNumS(a) + ')';
    if (a.v != null) return '(' + a.v + ')'; if (a.p != null) return '(' + a.p + ')'; if (a.q != null) return '…';
    return '(' + scrBlockText(a) + ')';
  };
  return String(op.l).split(/(%\d|%F|%M|%S)/).map(p => (p === '%F' ? 'drapeau' : p === '%M' ? 'racine' : p === '%S' ? 'tout' : /^%\d$/.test(p) ? arg((b.a || [])[+p[1] - 1], +p[1] - 1) : p)).join('').replace(/\s+/g, ' ').trim();
}
/* a block or a few, drawn small (options of a «which block?» blank) */
function scrBlockSvg(bs) { const z = scrScrT(bs.map(b => scrTokB(b, {})), {}); return scrSvgFig(z.w + 4, Math.ceil(z.h), z.s, scrBlockText(bs[0])); }   /* the same size as in the script above */

/* a wide script scrolls sideways inside its frame (.scrx, see scrSvgFig): the right edge fades while there is more to the right */
function scrxMark(root) {
  (root || document).querySelectorAll('.scrx').forEach(x => {
    const upd = () => x.classList.toggle('more', x.scrollWidth - x.clientWidth - x.scrollLeft > 2);
    upd();
    if (!x.dataset.sx) { x.dataset.sx = '1'; x.addEventListener('scroll', upd, { passive: true }); }
  });
}
function scrxWatch() {
  const app = $('#app'); if (!app || !window.MutationObserver) return;
  let t = 0;
  new MutationObserver(() => { if (!t) t = requestAnimationFrame(() => { t = 0; scrxMark(app); }); }).observe(app, { childList: true, subtree: true });
  addEventListener('resize', () => scrxMark(app), { passive: true });
}

/* ---------- a script with blanks ①②③ and a field for each (the answer kind 'scratch', mode 'fill') ---------- */
function scrFillHtml(sp, id, val, st) {
  const lab = scrBlankLab(sp.prog), v = jsonOr(val, {}), lock = st && st.lock, mark = st && st.mark ? (st.mark === 'ok' ? ' ok' : ' bad') : '';
  let h = '<div class="figw">' + scrFig(sp.prog, { blankLab: lab, num: sp.num }) + '</div><div class="sfill">';
  scrBlanks(sp.prog).forEach(b => {
    if (b.t === 'b') {
      h += '<div class="sfrow blk"><span class="sfl">' + lab(b) + '</span><div class="opts sopts" role="radiogroup">' + b.opts.map((o, k) => {
        const on = v[b.q] != null && v[b.q] !== '' && +v[b.q] === k;
        let c = 'opt' + (on ? ' on' : ''); if (st && st.reveal && +sp.key[b.q] === k) c += ' right'; else if (st && st.reveal && on) c += ' wrong';
        return '<button type="button" class="' + c + '" role="radio" aria-checked="' + on + '" data-sopt="' + k + '" data-sub="' + b.q + '" data-for="' + id + '"' + (lock ? ' disabled' : '') + '><span class="l">' + 'ABCD'[k] + '</span>' + scrBlockSvg([o]) + '</button>';
      }).join('') + '</div></div>';
    } else {
      h += '<label class="sfrow"><span class="sfl">' + lab(b) + '</span><input class="inp sfin' + mark + '" id="' + id + '-' + b.q + '" data-field="' + id + '" data-sub="' + b.q + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" inputmode="' + (ownKb() ? 'none' : (b.t === 's' ? 'text' : 'decimal')) + '" value="' + esc(v[b.q] == null ? '' : v[b.q]) + '"' + (lock ? ' readonly' : '') + ' aria-label="пропуск ' + lab(b) + '"></label>';
    }
  });
  return h + '</div>';
}

/* ===================== the stage ===================== */
/* o: { start: { x, y, d }, grid: true } */
function stgHtml(id, o) {
  o = o || {};
  let g = '', n = '';
  /* the numbers are HTML, not SVG: 12 px on every screen. On a narrow stage every other number of the x axis is put away (.sm) */
  const num = (v, x, y, c) => '<span class="' + c + '" style="left:' + fx((x + 240) / 4.8, 2) + '%;top:' + fx((180 - y) / 3.6, 2) + '%">' + v + '</span>';
  if (o.grid !== false) {
    for (let v = -200; v <= 200; v += 40) if (v) n += num(nf(v), v, 0, 'nx' + (v % 80 ? ' sm' : ''));
    for (let v = -160; v <= 160; v += 40) if (v) n += num(nf(v), 0, v, 'ny');
    n = '<div class="stnum" aria-hidden="true"><div>' + n + num('0', 0, 0, 'n0') + num('x', 240, 0, 'nax') + num('y', 0, 180, 'nay') + '</div></div>';
    for (let x = -240; x <= 240; x += 20) g += '<line x1="' + x + '" y1="-180" x2="' + x + '" y2="180" class="' + (x === 0 ? 'stax' : x % 40 === 0 ? 'stg2' : 'stg1') + '"/>';
    for (let y = -180; y <= 180; y += 20) g += '<line x1="-240" y1="' + y + '" x2="240" y2="' + y + '" class="' + (y === 0 ? 'stax' : y % 40 === 0 ? 'stg2' : 'stg1') + '"/>';
  }
  return '<div class="stage" data-stg="' + id + '"><svg class="stsvg" viewBox="-240 -180 480 360" aria-label="scène"><rect x="-240" y="-180" width="480" height="360" class="stbg"/>' + g + '</svg>' + n +
    '<svg class="stsvg top" viewBox="-240 -180 480 360" aria-hidden="true"><g class="stpen"></g><g class="stspr">' + STG_SPRITE + '</g></svg><div class="stvars"></div><div class="stbub" hidden></div>' +
    '<form class="stask" hidden><span class="stq"></span><span class="strow"><input class="stin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="ответ спрайту"><button class="btn small primary" type="submit">OK</button></span></form></div>' +
    '<div class="stinfo"><span>x: <b data-sti="x">0</b></span><span>y: <b data-sti="y">0</b></span><span>direction: <b data-sti="d">90</b></span><span class="stlap" data-sti="lap"></span></div>';
}
/* our own sprite (seen from above, it looks where it goes): a round bird with a beak */
const STG_SPRITE = '<g class="sprb"><ellipse cx="-2" cy="0" rx="15" ry="13" style="fill:#E3A94B;stroke:#9A6A00;stroke-width:1.5"/><path d="M-14,-6 Q-22,0 -14,6" style="fill:#C98A2E;stroke:#9A6A00;stroke-width:1.2"/>' +
  '<path d="M11,-5 L23,0 L11,5 Z" style="fill:#D9622B;stroke:#A0441A;stroke-width:1.2;stroke-linejoin:round"/><circle cx="5" cy="-6" r="3.6" style="fill:#fff"/><circle cx="6.2" cy="-6" r="1.8" style="fill:#1C2330"/>' +
  '<circle cx="5" cy="6" r="3.6" style="fill:#fff"/><circle cx="6.2" cy="6" r="1.8" style="fill:#1C2330"/></g>';
function stgDraw(root, S, lap) {
  if (!root) return;
  const pen = root.querySelector('.stpen'), spr = root.querySelector('.stspr');
  if (pen) {
    if (pen._arr !== S.lines || S.lines.length < pen.childNodes.length) { pen.innerHTML = ''; pen._arr = S.lines; }
    let s = ''; for (let k = pen.childNodes.length; k < S.lines.length; k++) { const l = S.lines[k]; s += '<line x1="' + fx(l[0], 2) + '" y1="' + fx(-l[1], 2) + '" x2="' + fx(l[2], 2) + '" y2="' + fx(-l[3], 2) + '" style="stroke:' + esc(l[4]) + ';stroke-width:' + fx(Math.max(2.2, l[5] * 1.6), 1) + 'px"/>'; }
    if (s) pen.insertAdjacentHTML('beforeend', s);
  }
  if (spr) spr.style.display = S.vis ? '' : 'none';
  const bub = root.querySelector('.stbub');
  if (bub) { bub.hidden = !(S.bub != null && S.vis); if (!bub.hidden) bub.textContent = S.bub; }
  const vars = root.querySelector('.stvars');
  if (vars) vars.innerHTML = Object.keys(S.vars).map(k => '<span class="stv"><i>' + esc(k) + '</i><b>' + esc(scrStr(S.vars[k])) + '</b></span>').join('') + (S.asked ? '<span class="stv"><i>réponse</i><b>' + esc(scrStr(S.ans)) + '</b></span>' : '');
  const box = root.parentNode;
  const e = box && box.querySelector('[data-sti="lap"]'); if (e) e.textContent = lap || '';
  stgPose(root, S.x, S.y, S.d, 1);
}
/* where the sprite is seen, with its bubble and the numbers under the stage; k — its size (a jump: it shrinks and grows);
   going — on its way: the numbers are whole, the exact ones come at the end of the move */
function stgPose(root, x, y, d, k, going) {
  const spr = root.querySelector('.stspr'), bub = root.querySelector('.stbub'), box = root.parentNode;
  if (spr) spr.setAttribute('transform', 'translate(' + fx(x, 2) + ',' + fx(-y, 2) + ') rotate(' + fx(d - 90, 2) + ')' + (k === 1 ? '' : ' scale(' + fx(k, 3) + ')'));
  if (bub && !bub.hidden) {
    const px = (Math.max(-240, Math.min(240, x)) + 240) / 480, py = (180 - Math.max(-180, Math.min(180, y))) / 360;
    bub.style.left = (px * 100) + '%'; bub.style.top = (py * 100) + '%'; bub.classList.toggle('left', px > 0.6); bub.classList.toggle('below', py < 0.28);
  }
  [['x', x], ['y', y], ['d', scrWrap(d)]].forEach(([n, v]) => { const e = box && box.querySelector('[data-sti="' + n + '"]'); if (e) e.textContent = nf(going ? Math.round(v) : scrSnap(v)); });
}

/* ===================== running: «▶» and «Шаг» ===================== */
/* a player for one stage. o: { prog: () => program, start, onHl(block | null), onEnd(S) } */
/* How long a block lasts, ms. v — steps a second, w — degrees a second (never quicker than min, never longer than max);
   gap — a moving block is lit before it moves; block — a block that does not move the sprite; jump — «aller à», «mettre x à» */
const SX_PACE = {
  slow: { v: 80, w: 90, min: 700, max: 3000, gap: 400, block: 900, jump: 900 },
  mid: { v: 200, w: 240, min: 280, max: 1200, gap: 90, block: 320, jump: 420 },
  fast: { v: 1600, w: 2400, min: 35, max: 110, gap: 0, block: 20, jump: 60 }
};
const SX_MOVES = ['move', 'glide', 'chx', 'chy', 'turnR', 'turnL', 'point', 'goto', 'setx', 'sety'], SX_JUMPS = ['goto', 'setx', 'sety'];
/* a long script gets quicker as it goes, so that a loop of 200 laps does not take ages; «медленно» stays slow to the end */
const sxHaste = (speed, n) => (speed === 'fast' ? Math.min(1, (20 / n) ** 2) : speed === 'mid' ? Math.max(0.2, Math.min(1, 60 / n)) : 1);
function sxPlayer(box, o) {
  /* act — what is going on now: { dur, left, draw(part from 0 to 1), then() }; cur — the block that is lit: it is the next to be done */
  const P1 = { S: null, it: null, raf: 0, last: 0, act: null, cur: null, mode: 'idle', speed: o.speed || 'mid' };
  const stage = () => box.querySelector('.stage'), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const halt = () => { cancelAnimationFrame(P1.raf); P1.raf = 0; P1.act = null; };
  P1.reset = () => { halt(); P1.S = scrState(Object.assign({}, o.start || {})); P1.it = null; P1.cur = null; P1.mode = 'idle'; o.onHl(null); const pen = stage() && stage().querySelector('.stpen'); if (pen) pen.innerHTML = ''; stgDraw(stage(), P1.S); P1.ask(false); P1.ui(); };
  P1.begin = () => { P1.reset(); P1.it = scrRun(o.prog(), P1.S); };
  P1.ui = () => {
    const r = box.querySelector('[data-sp="run"]'), s = box.querySelector('[data-sp="stop"]');
    if (r) { r.classList.toggle('on', P1.mode === 'run'); }
    if (s) s.disabled = P1.mode === 'idle' && !P1.it;
  };
  /* the lit block is done: the sprite goes to its new place before the eyes, and only then the next block is lit */
  P1.adv = () => {
    if (!P1.it) P1.begin();
    const S = P1.S, b = P1.cur, was = { x: S.x, y: S.y, d: S.d, arr: S.lines, n: S.lines.length }, st = P1.it.next(), root = stage();
    const then = () => {
      if (st.done || S.err) return P1.end();
      const v = st.value || {}, pc = SX_PACE[P1.speed], k = sxHaste(P1.speed, S.n);
      P1.cur = v.b || null; o.onHl(P1.cur);
      const lap = box.querySelector('[data-sti="lap"]'); if (lap) lap.textContent = v.it ? 'tour ' + v.it : '';
      if (v.ask != null) return P1.ask(true, v.ask);
      if (P1.mode !== 'run') return;
      const ms = v.wait != null ? Math.min(2000, v.wait * 1000) * (P1.speed === 'fast' ? 0.1 : 1) : (v.b && !v.it && SX_MOVES.includes(v.b.o) ? pc.gap : pc.block) * k;
      P1.act = { dur: ms, left: ms };
    };
    stgDraw(root, S);
    const move = b && SX_MOVES.includes(b.o) && root ? P1.motion(b, was, root) : null;
    if (!move) return then();
    move.draw(0); P1.act = { dur: move.dur, left: move.dur, draw: move.draw, then };
  };
  /* how the block b is seen: { dur, draw } or null — nothing has moved */
  P1.motion = (b, was, root) => {
    const S = P1.S, pc = SX_PACE[P1.speed], dist = Math.hypot(S.x - was.x, S.y - was.y), jump = SX_JUMPS.includes(b.o);
    let turn = ((S.d - was.d) % 360 + 360) % 360; if (b.o === 'turnL') turn = turn ? turn - 360 : 0; else if (b.o === 'point' && turn > 180) turn -= 360;
    if (!dist && !turn) return null;
    const lim = ms => Math.max(pc.min, Math.min(pc.max, ms)), pen = root.querySelector('.stpen');
    let dur = jump ? pc.jump : dist ? lim(dist / pc.v * 1000) : lim(Math.abs(turn) / pc.w * 1000);
    if (b.o === 'glide' && P1.speed !== 'fast') dur = Math.max(dur, Math.min(pc.max, scrNum(b.a[0]) * 1000 || 0));
    /* the line this very block has drawn grows behind the sprite */
    const ln = pen && S.lines === was.arr && S.lines.length > was.n ? pen.lastChild : null, at = { x: S.x, y: S.y, d: S.d };
    return { dur: dur * sxHaste(P1.speed, S.n), draw: p => {
      if (calm() || p >= 1) p = 1;
      const e = P1.speed === 'fast' || b.o === 'glide' ? p : (1 - Math.cos(Math.PI * p)) / 2;
      let x = was.x + (at.x - was.x) * e, y = was.y + (at.y - was.y) * e, k = 1;
      if (jump) { const there = p >= 0.5; x = there ? at.x : was.x; y = there ? at.y : was.y; k = p === 1 ? 1 : 0.15 + 0.85 * Math.abs(Math.cos(Math.PI * p)); }
      if (ln) { ln.setAttribute('x2', fx(x, 2)); ln.setAttribute('y2', fx(-y, 2)); }
      stgPose(root, x, y, p === 1 ? at.d : was.d + turn * e, k, p < 1);
    } };
  };
  P1.finish = () => { const a = P1.act; P1.act = null; if (a.draw) a.draw(1); if (a.then) a.then(); };
  P1.end = () => {
    halt(); P1.mode = 'done'; P1.cur = null; o.onHl(null); stgDraw(stage(), P1.S); P1.it = null; P1.ui();
    const msg = box.querySelector('.stmsg');
    if (msg) msg.innerHTML = P1.S.err === 'limit' ? '<span class="err">Скрипт не заканчивается: цикл повторяется бесконечно. Нажми «Стоп» и проверь условие.</span>'
      : P1.S.err === 'blank' ? '<span class="err">В скрипте остался незаполненный пропуск.</span>' : 'Скрипт закончился.';
    if (o.onEnd) o.onEnd(P1.S);
  };
  /* one frame of the screen: its time is shared out among the blocks — one part of a long move, or many quick blocks (8 ms of work at most) */
  P1.frame = now => {
    P1.raf = 0; if (!box.isConnected) return halt();
    let time = Math.min(50, Math.max(0, now - P1.last)); P1.last = now;
    const t0 = performance.now();
    do {
      if (!P1.act) { if (P1.mode !== 'run' || P1.asking) break; P1.adv(); continue; }
      const a = P1.act, use = Math.min(time, a.left); a.left -= use; time -= use;
      if (a.left > 0) { if (a.draw) a.draw(1 - a.left / a.dur); break; }
      P1.finish();
    } while (performance.now() - t0 < 8);
    if (P1.act || (P1.mode === 'run' && !P1.asking)) P1.raf = requestAnimationFrame(P1.frame);
  };
  P1.play = () => { if (P1.raf) return; P1.last = performance.now(); P1.raf = requestAnimationFrame(P1.frame); };
  const hush = () => { const msg = box.querySelector('.stmsg'); if (msg) msg.innerHTML = ''; };
  P1.run = () => { hush(); if (P1.mode !== 'step') P1.begin(); P1.mode = 'run'; P1.ui(); P1.play(); };
  /* «Шаг»: the lit block is done, the next one is lit. A tap during a move ends that move at once */
  P1.step = () => { hush(); if (P1.asking) { P1.mode = 'step'; return P1.ui(); } if (P1.mode === 'done') P1.begin(); P1.mode = 'step'; P1.ui(); if (P1.act) P1.finish(); if (P1.mode !== 'step' || P1.asking) return; P1.adv(); if (P1.act) P1.play(); };
  P1.stop = () => { P1.ask(false); P1.reset(); };
  P1.ask = (on, q) => {
    const f = stage() && stage().querySelector('.stask'); if (!f) return;
    P1.asking = !!on; f.hidden = !on;
    if (on) {
      f.querySelector('.stq').textContent = q; const inp = f.querySelector('.stin'); inp.value = '';
      setTimeout(() => inp.focus({ preventScroll: true }), 30);
      f.onsubmit = e => {
        e.preventDefault(); P1.S.ans = scrLit(inp.value); P1.ask(false); inp.blur();
        stgDraw(stage(), P1.S);
        if (P1.mode === 'run') P1.play();
      };
    }
  };
  P1.reset();
  return P1;
}
function sxCtlHtml(speed) {
  return '<div class="stctl"><button type="button" class="btn small primary" data-sp="run">' + SX_FLAG + 'Запустить</button><button type="button" class="btn small" data-sp="step">Шаг</button><button type="button" class="btn small ghost" data-sp="stop">Стоп</button>' +
    '<span class="sspd" role="group" aria-label="скорость">' + [['slow', 'медленно'], ['mid', 'средне'], ['fast', 'быстро']].map(([k, l]) => '<button type="button" class="' + (speed === k ? 'on' : '') + '" data-spd="' + k + '">' + l + '</button>').join('') + '</span></div><div class="stmsg" role="status"></div>';
}
function sxWireCtl(box, pl) {
  box.querySelectorAll('[data-sp]').forEach(b => b.addEventListener('click', () => { hideKb(); pl[b.dataset.sp](); }));
  box.querySelectorAll('[data-spd]').forEach(b => b.addEventListener('click', () => { pl.speed = b.dataset.spd; box.querySelectorAll('[data-spd]').forEach(x => x.classList.toggle('on', x === b)); try { localStorage.setItem('brevet:spd', pl.speed); } catch (e) { /* private mode */ } }));
}
const sxSpeed = () => { try { return localStorage.getItem('brevet:spd') || 'mid'; } catch (e) { return 'mid'; } };

/* ===================== the editor ===================== */
/* o: { prog, spec?: the task, pal: [blocks of the palette] | null (all), vars: [names], start, lock (read-only, can still run),
        free (sandbox: new variables), stage: true, ru: show the Russian meaning, sig, onChange(prog) } */
function sxMount(el, id, o) {
  const prev = SX[id], keep = prev && prev.sig != null && prev.sig === o.sig;
  if (prev && prev.pl) prev.pl.stop();
  const sp = o.spec || {};
  const st = SX[id] = Object.assign({ cat: null, sel: null, cur: null, hist: [], ru: false }, keep ? { cat: prev.cat, sel: prev.sel, cur: prev.cur, hist: prev.hist, ru: prev.ru } : {}, o, { el, id });
  st.pal = o.pal || sp.pal || null;
  st.vars = (o.vars || sp.vars || []).slice();
  sxVarsOf(st);
  st.start = o.start || sp.start || {};
  if (!st.cur) st.cur = { L: 's', i: st.prog.s.length };
  el.innerHTML = '<div class="sxw' + (o.stage === false ? ' nost' : '') + '"><div class="sxl"><div class="sxs"></div>' + (st.lock ? '' : '<div class="sxt"></div><div class="sxp"></div>') + '</div>' +
    (o.stage === false ? '' : '<div class="sxr">' + stgHtml(id, { grid: o.grid !== false }) + sxCtlHtml(sxSpeed()) + '</div>') + '</div>';
  if (o.stage !== false) {
    const box = el.querySelector('.sxr');
    st.pl = sxPlayer(box, { prog: () => st.prog, start: st.start, speed: sxSpeed(), onHl: b => sxHl(id, b) });
    sxWireCtl(box, st.pl);
  }
  sxRender(id);
}
function sxIds(prog) {
  const m = new Map();
  const walk = (list, L) => list.forEach((b, i) => { const bid = L + '.' + i; m.set(b, bid); if (b.b) walk(b.b, bid + '.b'); if (b.e) walk(b.e, bid + '.e'); });
  walk(prog.s, 's'); (prog.d || []).forEach((d, k) => walk(d.b, 'd.' + k + '.b'));
  return m;
}
function sxHl(id, b) {
  const st = SX[id]; if (!st || !st.el.isConnected) return;
  st.el.querySelectorAll('.sb.run').forEach(x => x.classList.remove('run'));
  if (!b) return;
  const bid = (st.ids || (st.ids = sxIds(st.prog))).get(b);
  const e = bid && st.el.querySelector('[data-b="' + bid + '"]');
  if (e) e.classList.add('run');
}
function sxRender(id) {
  const st = SX[id]; if (!st || !st.el.isConnected) return;
  st.ids = sxIds(st.prog);
  const ctx = { sel: st.sel, cur: st.lock ? null : st.cur, ro: st.lock, ru: st.ru };
  const sx = st.el.querySelector('.sxs');
  sx.innerHTML = sxProgHtml(st.prog, ctx);
  sx.classList.toggle('ro', !!st.lock);
  if (!st.lock) { sxToolsRender(id); sxPalRender(id); }
  sxWire(id);
}
function sxToolsRender(id) {
  const st = SX[id], t = st.el.querySelector('.sxt'); if (!t) return;
  const b = st.sel ? sxBlock(st.prog, st.sel) : null, hat = b && b.o === 'flag';
  t.innerHTML = '<button type="button" class="btn small ghost" data-sxa="up" aria-label="Выше"' + (b && !hat ? '' : ' disabled') + '>↑</button>' +
    '<button type="button" class="btn small ghost" data-sxa="down" aria-label="Ниже"' + (b && !hat ? '' : ' disabled') + '>↓</button>' +
    '<button type="button" class="btn small ghost" data-sxa="dup"' + (b && !hat ? '' : ' disabled') + '>Копия</button>' +
    '<button type="button" class="btn small ghost" data-sxa="del"' + (b ? '' : ' disabled') + '>' + ico('trash') + 'Удалить</button>' +
    '<button type="button" class="btn small ghost" data-sxa="undo"' + (st.hist.length ? '' : ' disabled') + '>↶ Отменить</button>' +
    '<button type="button" class="btn small ghost' + (st.ru ? ' on' : '') + '" data-sxa="ru" aria-pressed="' + st.ru + '">Что значат блоки</button>';
}
function sxPalOps(st) {
  const all = st.pal || SX_ALL;
  return all.filter(o => SCR_OPS[o] && SCR_OPS[o].s !== 'rep' && SCR_OPS[o].s !== 'bool');
}
function sxPalRender(id) {
  const st = SX[id], p = st.el.querySelector('.sxp'); if (!p) return;
  const ops = sxPalOps(st), defs = st.prog.d || [];
  const cats = SX_CATS.filter(c => (c === 'myblocks' ? defs.length : ops.some(o => SCR_OPS[o].c === c)));
  if (!cats.includes(st.cat)) st.cat = cats.includes('motion') ? 'motion' : cats[0];
  let h = '<div class="spt" role="tablist">' + cats.map(c => '<button type="button" role="tab" class="cat-' + c + (st.cat === c ? ' on' : '') + '" data-cat="' + c + '" aria-selected="' + (st.cat === c) + '"><i></i>' + SCR_CAT[c] + '</button>').join('') + '</div><div class="spb">';
  const ctx = { ro: true, ru: st.ru };
  if (st.cat === 'myblocks') defs.forEach((d, k) => { h += '<div class="spi" data-pal="call:' + k + '">' + sxBlockHtml({ o: 'call', n: d.n, a: d.p.map(() => 10) }, 'p', Object.assign({ defs: { [d.n]: d } }, ctx)) + '</div>'; });
  else ops.filter(o => SCR_OPS[o].c === st.cat).forEach(o => { h += '<div class="spi" data-pal="' + o + '">' + sxBlockHtml(SX_NEW[o](st.vars[0]), 'p', ctx) + '</div>'; });
  if (st.cat === 'variables') {
    h += '<div class="spv">' + st.vars.map(v => '<span class="sr cat-variables">' + esc(v) + '</span>').join('') + (st.free ? '<button type="button" class="btn small ghost" data-sxa="newvar">' + ico('plus') + 'Переменная</button>' : '') + '</div>';
  }
  if (st.cat === 'sensing' || st.cat === 'motion' || st.cat === 'variables') h += '<p class="sph">Значения вроде «réponse», «abscisse x», переменных и действий (+, −, *, /) вставляются в белое поле блока: коснись поля.</p>';
  p.innerHTML = h + '</div>';
}
/* ---------- changing the program ---------- */
function sxSave(id) { const st = SX[id]; st.hist.push(JSON.stringify(st.prog)); if (st.hist.length > 60) st.hist.shift(); }
function sxVarsOf(st) {
  scrAllBlocks(st.prog).forEach(b => { const v = b.o === 'set' ? b.a[0] : b.o === 'change' ? b.a[1] : null; if (typeof v === 'string' && v && !st.vars.includes(v)) st.vars.push(v); });
}
function sxChanged(id, keepRun) {
  const st = SX[id]; sxVarsOf(st); if (st.pl && !keepRun) st.pl.stop();
  sxRender(id); if (st.onChange) st.onChange(scrCopy(st.prog));
}
function sxInsert(id, blk) {
  const st = SX[id];
  if (blk.o === 'flag') {
    if (st.prog.s[0] && st.prog.s[0].o === 'flag') { sxFlash(id, 'Блок «quand … est cliqué» уже стоит в начале скрипта.'); return; }
    sxSave(id); st.prog.s.unshift(blk); st.sel = 's.0'; st.cur = { L: 's', i: 1 }; sxChanged(id); return;
  }
  sxSave(id);
  let { L, i } = st.cur;
  if (L === 's' && i === 0 && st.prog.s[0] && st.prog.s[0].o === 'flag') i = 1;     /* nothing goes above the hat */
  const list = sxListAt(st.prog, L); i = Math.min(i, list.length);
  list.splice(i, 0, blk);
  st.sel = L + '.' + i;
  st.cur = sxIsC(blk) ? { L: st.sel + '.b', i: 0 } : { L, i: i + 1 };
  sxChanged(id);
  const e = st.el.querySelector('[data-b="' + st.sel + '"]'); if (e) { e.classList.add('new'); setTimeout(() => e.classList.remove('new'), 500); }
  vib(6);
}
function sxRemove(prog, bid) { const [L, i] = sxSplit(bid); return sxListAt(prog, L).splice(i, 1)[0]; }
function sxAct(id, k) {
  const st = SX[id];
  if (k === 'undo') { const s = st.hist.pop(); if (s) { st.prog = JSON.parse(s); st.sel = null; st.cur = { L: 's', i: st.prog.s.length }; sxChanged(id); } return; }
  if (k === 'ru') { st.ru = !st.ru; sxRender(id); return; }
  if (k === 'newvar') return sxNewVar(id);
  if (!st.sel) return;
  const [L, i] = sxSplit(st.sel), list = sxListAt(st.prog, L), b = list[i];
  if (k === 'del') { sxSave(id); list.splice(i, 1); st.sel = null; st.cur = { L, i }; sxChanged(id); return; }
  if (k === 'dup') { sxSave(id); list.splice(i + 1, 0, scrCopy(b)); st.sel = L + '.' + (i + 1); st.cur = { L, i: i + 2 }; sxChanged(id); return; }
  if (k === 'up' || k === 'down') { const to = sxMoveStep(st.prog, st.sel, k); if (!to) return; sxSave(id); sxMoveTo(st, st.sel, to); sxChanged(id); }
}
/* where a block goes with ↑ / ↓: past its neighbour, into a loop, out of a loop */
function sxMoveStep(prog, bid, dir) {
  const [L, i] = sxSplit(bid), list = sxListAt(prog, L), par = sxParent(L);
  if (dir === 'down') {
    if (i + 1 < list.length) { const nx = list[i + 1]; return sxIsC(nx) ? { L: L + '.' + (i + 1) + '.b', i: 0, enter: true } : { L, i: i + 2 }; }
    if (!par) return null;
    const pb = sxBlock(prog, par.bid);
    if (par.br === 'b' && pb.o === 'ifelse') return { L: par.bid + '.e', i: 0 };
    const [PL, pi] = sxSplit(par.bid); return { L: PL, i: pi + 1 };
  }
  if (i > 0) {
    const pv = list[i - 1];
    if (L === 's' && i === 1 && pv.o === 'flag') return null;
    if (sxIsC(pv)) { const br = pv.o === 'ifelse' ? 'e' : 'b'; return { L: L + '.' + (i - 1) + '.' + br, i: (pv[br] || []).length }; }
    return { L, i: i - 1 };
  }
  if (!par) return null;
  if (par.br === 'e') { const pb = sxBlock(prog, par.bid); return { L: par.bid + '.b', i: (pb.b || []).length }; }
  const [PL, pi] = sxSplit(par.bid);
  if (PL === 's' && pi === 0) return null;
  return { L: PL, i: pi };
}
/* move the block bid to the position { L, i } (a position in the program BEFORE the block is taken out) */
function sxMoveTo(st, bid, to) {
  const prog = st.prog;
  if ((to.L + '.').startsWith(bid + '.')) return false;              /* not into itself */
  const [L, i] = sxSplit(bid);
  const tl = sxListAt(prog, to.L);
  const blk = sxListAt(prog, L)[i];
  /* taking the block out shifts the positions after it in the same list, and the paths that go through that list */
  let tL = to.L, ti = to.i;
  if (tL === L && ti > i) ti--;
  else if (tL.startsWith(L + '.')) { const rest = tL.slice(L.length + 1).split('.'); if (+rest[0] > i) { rest[0] = String(+rest[0] - 1); tL = L + '.' + rest.join('.'); } }
  sxListAt(prog, L).splice(i, 1);
  const tgt = sxListAt(prog, tL); void tl;
  tgt.splice(Math.min(ti, tgt.length), 0, blk);
  st.sel = tL + '.' + Math.min(ti, tgt.length - 1);
  st.cur = sxIsC(blk) ? { L: st.sel + '.b', i: (blk.b || []).length } : { L: tL, i: Math.min(ti, tgt.length - 1) + 1 };
  return true;
}
function sxFlash(id, msg) { const st = SX[id], m = st.el.querySelector('.stmsg') || st.el.querySelector('.sxt'); if (m && m.classList.contains('stmsg')) m.innerHTML = '<span class="err">' + esc(msg) + '</span>'; else toast(msg); }
function sxNewVar(id) {
  const st = SX[id];
  const sh = openSheet('<h3>Новая переменная</h3><p class="muted">Имя — одно короткое слово, например «n» или «total».</p><input class="inp" id="nvName" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="row"><button class="btn primary" id="nvOk">Создать</button><button class="btn ghost" id="nvNo">Отмена</button></div>');
  const inp = $('#nvName', sh); setTimeout(() => inp.focus(), 50);
  const ok = () => { const v = inp.value.trim().replace(/\s+/g, '_'); if (!v) return; if (!st.vars.includes(v)) st.vars.push(v); closeSheet(); st.cat = 'variables'; sxRender(id); };
  $('#nvOk', sh).onclick = ok; $('#nvNo', sh).onclick = closeSheet; inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
}
/* ---------- taps ---------- */
function sxWire(id) {
  const st = SX[id], el = st.el, sx = el.querySelector('.sxs');
  sx.onclick = e => {
    if (st.dragged) return;
    const inn = e.target.closest('[data-in]');
    if (inn && !st.lock) { const bEl = inn.closest('[data-b]'); if (bEl) { sxInputSheet(id, bEl.dataset.b, inn.dataset.in.slice(bEl.dataset.b.length + 1)); return; } }
    if (st.lock) return;
    const slot = e.target.closest('.sslot'); if (slot) { st.sel = null; st.cur = { L: slot.dataset.l, i: 0 }; sxRender(id); return; }
    const bEl = e.target.closest('[data-b]'); if (!bEl) return;
    const bid = bEl.dataset.b, [L, i] = sxSplit(bid), b = sxBlock(st.prog, bid);
    const part = e.target.closest('[data-part]'), pt = part && part.closest('[data-b]') === bEl ? part.dataset.part : null;
    st.sel = bid;
    if (sxIsC(b) && pt === 'in') st.cur = { L: bid + '.b', i: 0 };
    else if (sxIsC(b) && pt === 'else') st.cur = { L: bid + '.e', i: 0 };
    else st.cur = { L, i: i + 1 };
    sxRender(id);
  };
  const defs = sx.querySelectorAll('[data-def]'); defs.forEach(d => d.addEventListener('click', () => { if (st.lock) return; st.sel = null; st.cur = { L: 'd.' + d.dataset.def + '.b', i: 0 }; sxRender(id); }));
  if (st.lock) return;
  el.querySelectorAll('[data-sxa]').forEach(b => b.onclick = () => sxAct(id, b.dataset.sxa));
  el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { st.cat = b.dataset.cat; sxPalRender(id); sxWire(id); });
  el.querySelectorAll('[data-pal]').forEach(p => p.onclick = () => { if (st.dragged) return; sxInsert(id, sxPalNew(st, p.dataset.pal)); });
  sxDragWire(id);
}
function sxPalNew(st, k) {
  if (k.startsWith('call:')) { const d = st.prog.d[+k.slice(5)]; return { o: 'call', n: d.n, a: d.p.map(() => 10) }; }
  return SX_NEW[k](st.vars[0]);
}
/* ---------- a field of a block: a number, a text, a reporter, a condition, a variable ---------- */
function sxInputSheet(id, bid, ap) {
  const st = SX[id], blk = sxBlock(st.prog, bid); if (!blk) return;
  const t = ap.split('.'), k = +t[t.length - 1];
  const owner = t.length > 2 ? sxArgGet(blk, t.slice(0, -2).join('.')) : blk;
  const kind = sxSlotKind(owner, k), cur = sxArgGet(blk, ap);
  const inDef = bid.startsWith('d.') ? st.prog.d[+bid.split('.')[1]] : null;
  const allow = o => !st.pal || st.pal.includes(o);
  const chip = (o, lab) => '<button type="button" class="schip cat-' + SCR_OPS[o].c + '" data-ch="' + o + '">' + lab + '</button>';
  let h = '<h3>' + (kind === 'b' ? 'Условие' : kind === 'v' ? 'Переменная' : kind === 'c' ? 'Цвет пера' : 'Значение') + '</h3>';
  const set = v => { sxSave(id); sxArgSet(blk, ap, v); closeSheet(); sxChanged(id); };
  if (kind === 'v') {
    h += '<div class="schips">' + st.vars.map(v => '<button type="button" class="schip cat-variables" data-var="' + esc(v) + '">' + esc(v) + '</button>').join('') + '</div>';
    if (st.free) h += '<button type="button" class="btn small ghost" id="sxNv">' + ico('plus') + 'Новая переменная</button>';
  } else if (kind === 'c') {
    h += '<div class="schips">' + SX_PENC.map(c => '<button type="button" class="scolb" data-col="' + c + '" style="background:' + c + '" aria-label="цвет ' + c + '"></button>').join('') + '</div>';
  } else if (kind === 'b') {
    h += '<div class="schips">' + SX_BOOLS.filter(allow).map(o => chip(o, esc(SCR_OPS[o].l.replace(/%\d/g, '…')))).join('') + '</div>';
    if (cur != null && cur !== '') h += '<button type="button" class="btn small ghost" id="sxClr">Очистить поле</button>';
  } else {
    const lit = cur == null || typeof cur !== 'object' ? (cur == null ? '' : scrNumS(cur)) : '';
    const own = ownKb() && kind === 'n';
    h += '<div class="sval"><input class="inp" id="sxVal" value="' + esc(lit) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" inputmode="' + (own ? 'none' : kind === 'n' ? 'decimal' : 'text') + '" aria-label="значение"><button type="button" class="btn primary" id="sxOk">OK</button></div>';
    if (own) h += '<div class="smk">' + ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', ',', '0'].map(c => '<button type="button" class="k' + (/\d/.test(c) ? '' : ' op') + '" data-mk="' + c + '">' + c + '</button>').join('') + '</div>';
    const reps = [];
    if (allow('answer') && (allow('ask') || st.free)) reps.push(chip('answer', 'réponse'));
    st.vars.forEach(v => reps.push('<button type="button" class="schip cat-variables" data-v="' + esc(v) + '">' + esc(v) + '</button>'));
    if (inDef) inDef.p.forEach(p => reps.push('<button type="button" class="schip cat-myblocks" data-p="' + esc(p) + '">' + esc(p) + '</button>'));
    ['xpos', 'ypos', 'dir'].filter(o => allow(o) && (st.free || st.pal)).forEach(o => reps.push(chip(o, SCR_OPS[o].l)));
    ['add', 'sub', 'mul', 'div', 'mod', 'rand', 'round', 'sqrt'].concat(kind === 's' ? ['join'] : []).filter(o => allow(o) && (st.free || !st.pal || st.pal.includes(o))).forEach(o => reps.push(chip(o, esc(SCR_OPS[o].l.replace('%M', 'racine').replace(/%\d/g, '…')))));
    if (reps.length) h += '<p class="muted small">или вставить в поле:</p><div class="schips">' + reps.join('') + '</div>';
    if (cur != null && typeof cur === 'object') h += '<button type="button" class="btn small ghost" id="sxClr">Убрать из поля</button>';
  }
  const sh = openSheet(h, 'sxsheet');
  sh.querySelectorAll('[data-var]').forEach(b => b.onclick = () => set(b.dataset.var));
  sh.querySelectorAll('[data-col]').forEach(b => b.onclick = () => set(b.dataset.col));
  sh.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => set(SX_NEW[b.dataset.ch]()));
  sh.querySelectorAll('[data-v]').forEach(b => b.onclick = () => set(SB.v(b.dataset.v)));
  sh.querySelectorAll('[data-p]').forEach(b => b.onclick = () => set(SB.p(b.dataset.p)));
  const clr = sh.querySelector('#sxClr'); if (clr) clr.onclick = () => set(kind === 'b' ? null : '');
  const nv = sh.querySelector('#sxNv'); if (nv) nv.onclick = () => { closeSheet(); sxNewVar(id); };
  const inp = sh.querySelector('#sxVal');
  if (inp) {
    const ok = () => { const v = inp.value.trim(); if (kind === 'n' && v !== '' && !isFinite(scrLit(v))) { inp.classList.add('bad'); toast('Здесь нужно число, например 50 или −7,5.'); return; } set(kind === 'n' ? (v === '' ? '' : scrLit(v)) : (v !== '' && isFinite(scrLit(v)) && !/^0\d/.test(v) ? scrLit(v) : v)); };
    let fresh = true;          /* the first key replaces the old number, as on a calculator */
    sh.querySelector('#sxOk').onclick = ok;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
    sh.querySelectorAll('[data-mk]').forEach(b => { b.addEventListener('pointerdown', e => e.preventDefault()); b.onclick = () => {
      const c = b.dataset.mk; if (fresh && c !== '−') inp.value = ''; fresh = false; if (c === '⌫') inp.value = inp.value.slice(0, -1); else if (c === '−') inp.value = inp.value.startsWith('-') ? inp.value.slice(1) : '-' + inp.value; else inp.value += c; inp.classList.remove('bad'); vib(4);
    }; });
    if (!ownKb()) setTimeout(() => { inp.focus(); inp.select(); }, 60);
  }
}
/* ---------- dragging (a tablet, a computer): from the palette into the script, inside the script, out of it to delete ---------- */
const sxCanDrag = () => !!window.matchMedia && (matchMedia('(pointer: fine)').matches || window.innerWidth >= 700);
let SX_DRAG = null;          /* { id, src: { pal } | { bid }, x0, y0, armed, moved, el, ghost, to, out } */
function sxDragWire(id) {
  const st = SX[id]; if (!sxCanDrag()) return;
  const items = [...st.el.querySelectorAll('.sxs [data-b]:not(.blank)'), ...st.el.querySelectorAll('[data-pal]')];
  items.forEach(it => {
    it.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('[data-in]')) return;
      if (it.dataset.b && e.target.closest('[data-b]') !== it) return;     /* the innermost block is the one taken */
      const touch = e.pointerType !== 'mouse';
      if (!touch) e.preventDefault();                                         /* no text selection while dragging with a mouse */
      const d = SX_DRAG = { id, src: it.dataset.pal ? { pal: it.dataset.pal } : { bid: it.dataset.b }, x0: e.clientX, y0: e.clientY, armed: !touch, moved: false, el: it };
      if (touch) d.tm = setTimeout(() => { if (SX_DRAG === d && !d.moved) { d.armed = true; vib(12); it.classList.add('grab'); } }, 260);
    });
  });
}
function sxDragMove(e) {
  const d = SX_DRAG; if (!d) return;
  const st = SX[d.id]; if (!st || !st.el.isConnected) { SX_DRAG = null; return; }
  const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (!d.armed) { if (Math.hypot(dx, dy) > 8) { clearTimeout(d.tm); SX_DRAG = null; } return; }
  if (!d.moved && Math.hypot(dx, dy) < 6) return;
  e.preventDefault();
  if (!d.moved) {
    d.moved = true; st.dragged = true;
    d.ghost = d.el.cloneNode(true); d.ghost.classList.add('sghost'); d.ghost.classList.remove('on', 'grab');
    const r = d.el.getBoundingClientRect(); d.ox = d.x0 - r.left; d.oy = d.y0 - r.top; d.ghost.style.width = r.width + 'px';
    document.body.appendChild(d.ghost);
    if (d.src.bid) d.el.classList.add('dragging');
  }
  d.ghost.style.left = (e.clientX - d.ox) + 'px'; d.ghost.style.top = (e.clientY - d.oy) + 'px';
  d.to = sxDropAt(st, e.clientX, e.clientY);
  const r = st.el.querySelector('.sxs').getBoundingClientRect();
  d.out = e.clientX < r.left - 30 || e.clientX > r.right + 30 || e.clientY < r.top - 40 || e.clientY > r.bottom + 40;
  st.el.querySelectorAll('.sg.drop').forEach(g => g.classList.remove('drop'));
  if (d.to && d.to.g) d.to.g.classList.add('drop');
  st.el.classList.toggle('sdel', !!(d.src.bid && d.out));
}
function sxDragEnd(cancel) {
  const d = SX_DRAG; if (!d) return; SX_DRAG = null;
  const st = SX[d.id]; clearTimeout(d.tm);
  if (d.el) d.el.classList.remove('grab', 'dragging');
  if (d.ghost) d.ghost.remove();
  if (!st || !st.el.isConnected) return;
  st.el.classList.remove('sdel');
  st.el.querySelectorAll('.sg.drop').forEach(g => g.classList.remove('drop'));
  if (!d.moved || cancel) return;
  setTimeout(() => { st.dragged = false; }, 0);          /* the click that follows a drag is not a tap */
  if (d.to) {
    if (d.src.pal) { st.cur = { L: d.to.L, i: d.to.i }; sxInsert(d.id, sxPalNew(st, d.src.pal)); return; }
    const b = sxBlock(st.prog, d.src.bid); if (!b || b.o === 'flag') return;   /* the hat stays on top */
    sxSave(d.id); if (sxMoveTo(st, d.src.bid, { L: d.to.L, i: d.to.i }) === false) { st.hist.pop(); return; }
    sxChanged(d.id);
  } else if (d.src.bid && d.out) { sxSave(d.id); sxRemove(st.prog, d.src.bid); st.sel = null; st.cur = { L: 's', i: st.prog.s.length }; sxChanged(d.id); }
}
document.addEventListener('pointermove', sxDragMove, { passive: false });
document.addEventListener('pointerup', () => sxDragEnd(false));
document.addEventListener('pointercancel', () => sxDragEnd(true));
document.addEventListener('touchmove', e => { if (SX_DRAG && SX_DRAG.armed) e.preventDefault(); }, { passive: false });
/* the nearest place between blocks under the finger */
function sxDropAt(st, x, y) {
  const sx = st.el.querySelector('.sxs'), r = sx.getBoundingClientRect();
  if (x < r.left - 30 || x > r.right + 30 || y < r.top - 40 || y > r.bottom + 40) return null;
  let best = null, bd = 1e9;
  sx.querySelectorAll('.sg').forEach(g => {
    const gr = g.getBoundingClientRect();
    if (x < gr.left - 24) return;
    const dd = Math.abs(y - gr.top) + Math.max(0, gr.left - x) * 0.5;
    if (dd < bd) { bd = dd; best = g; }
  });
  if (!best || bd > 90) return null;
  if (best.dataset.l === 's' && +best.dataset.i === 0 && st.prog.s[0] && st.prog.s[0].o === 'flag') return null;
  return { L: best.dataset.l, i: +best.dataset.i, g: best };
}

/* ===================== «▶ Посмотреть выполнение»: a script of a task runs on a stage (after the answer) ===================== */
/* o: { start, title, inputs: answers to «demander» typed in advance — none: the stage asks } */
function sxShowRun(prog, o) {
  o = o || {};
  const sh = openSheet('<div class="shh"><h3>' + esc(o.title || 'Как выполняется скрипт') + '</h3><button type="button" class="iconbtn" id="sxClose" aria-label="Закрыть">' + ico('x') + '</button></div><div class="sxed" id="sxRunBox"></div>', 'wide sxsheet');
  $('#sxClose', sh).onclick = closeSheet;
  sxMount($('#sxRunBox', sh), '__run', { prog: scrCopy(prog), lock: true, start: o.start || {}, sig: null });
}
