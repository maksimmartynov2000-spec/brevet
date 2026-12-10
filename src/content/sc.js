/* ===================== SCRATCH (al) · v4: trainers, lessons «с нуля», dictionary =====================
   Every top-level name of this file starts with sc. Programs are built with SB and run with scrRunAll (src/js/22-scr.js):
   every answer, every drawing and every wrong option of a QCM is what the engine does with a program — nothing by hand.
   What the exam asks (catalog of 50 Scratch exercises 2017–2026 and the 2027 references): «Recopier et compléter les lignes …» (39),
   matching scripts and drawings (22), drawing what the sprite does (10), what the sprite says (10), writing or changing a script (9),
   coordinates of the sprite (7), probability with «nombre aléatoire» (6). Since 2025 every subject uses the labels of Scratch 3.
   - The size of the stage (±240 × ±180) is never given in a subject: no answer here depends on it, but every path stays inside it
     (a real Scratch stops the sprite at the edge of the stage).
   - No colours or sizes of the pen: they left the subjects after 2019.
   - «Mes blocs» are blocks without parameters (+ global variables «côté», «longueur»), as in every subject read.
   - Stories of Asie 2023 ex 4, Amérique du Nord 2025 ex 5 and Métropole 2025 ex 4 are kept for Partie 2 problems: not used here. */

/* ---------- texts ---------- */
/* no-break spaces: before : ; ? ! » %, after «, and in 2 200 (formulas $…$ are left as they are) */
function scNb(s) {
  return String(s).split(/(\$[^$]*\$)/).map((p, i) => (i % 2 ? p : p.replace(/ (?=[:;?!»%])/g, ' ').replace(/« /g, '« ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1 '))).join('');
}
const scL = (fr, ru) => L(scNb(fr), scNb(ru));
function scPl(n, one, few, many) { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many; }
const scNum = (n, one, few, many) => nf(n) + ' ' + scPl(n, one, few, many);
const scWho = r => (r() < 0.5 ? { n: r.pick(PRENOMS_F), f: true } : { n: r.pick(PRENOMS_M), f: false });
const scP = (x, y) => '(' + nf(x) + ' ; ' + nf(y) + ')';                       /* a point in a text: (−40 ; 20) */
const scSum = a => a.reduce((s, x) => s + x, 0);
/* where the sprite looks: Scratch directions (90 right, −90 left, 0 up, 180 down) */
const SC_DIR = { 90: ['vers la droite', 'вправо'], '-90': ['vers la gauche', 'влево'], 0: ['vers le haut', 'вверх'], 180: ['vers le bas', 'вниз'] };
const scDir = d => (SC_DIR[d] ? SC_DIR[d][1] : 'в направлении ' + d);
const SC_R90 = 'Rappel : l\'instruction « s\'orienter à 90 » oriente le lutin vers la droite.';
const SC_R90R = 'Напоминание: блок «s\'orienter à 90» поворачивает спрайт вправо.';
const SC_RD = 'Rappel : « s\'orienter à 90 » oriente le lutin vers la droite, « s\'orienter à -90 » vers la gauche, « s\'orienter à 0 » vers le haut et « s\'orienter à 180 » vers le bas.';
const SC_RDR = 'Напоминание: «s\'orienter à 90» — спрайт смотрит вправо, «s\'orienter à -90» — влево, «s\'orienter à 0» — вверх, «s\'orienter à 180» — вниз.';
/* regular polygons: name (French, Russian) */
const SC_POLY = { 3: ['un triangle équilatéral', 'равносторонний треугольник'], 4: ['un carré', 'квадрат'], 5: ['un pentagone régulier', 'правильный пятиугольник'],
  6: ['un hexagone régulier', 'правильный шестиугольник'], 8: ['un octogone régulier', 'правильный восьмиугольник'], 10: ['un décagone régulier', 'правильный десятиугольник'] };
/* a turn block in a Russian sentence */
const scTurnRu = (o, a) => '«tourner ' + (o === 'turnR' ? '↻' : '↺') + ' de ' + a + ' degrés»';
const scTurnHow = o => (o === 'turnR' ? 'по часовой стрелке' : 'против часовой стрелки');

/* ---------- running ---------- */
const scRun = (prog, o) => scrRunAll(prog, o || {});
/* every place the sprite goes through, pen up or down */
function scTrack(prog, o) {
  const S = scrState(o || {}), it = scrRun(prog, S), pts = [[S.x, S.y]];
  for (let st = it.next(); !st.done; st = it.next()) { if (S.err) break; if (st.value && st.value.ask != null) S.ans = ''; pts.push([S.x, S.y]); }
  pts.push([S.x, S.y]);
  return { S, pts };
}
/* the program ends and the sprite stays well inside the stage (a real Scratch stops it at the edge) */
function scOnStage(prog, o) { const { S, pts } = scTrack(prog, o); return !S.err && pts.every(([x, y]) => Math.abs(x) <= 225 && Math.abs(y) <= 165); }
/* a drawing up to a translation: drawings with the same key look the same in the pictures A–D */
function scShape(S) {
  const L0 = S.lines; if (!L0.length) return '';
  let mx = Infinity, my = Infinity; L0.forEach(l => { mx = Math.min(mx, l[0], l[2]); my = Math.min(my, l[1], l[3]); });
  return scrCanon(L0.map(l => [l[0] - mx, l[1] - my, l[2] - mx, l[3] - my])).join(';');
}
const scDraw = S => scrCanon(S.lines).join(';');                               /* the drawing where it is */
const scLen = S => S.lines.reduce((s, l) => s + Math.hypot(l[2] - l[0], l[3] - l[1]), 0);
/* what the sprite said last */
const scSaid = S => S.out[S.out.length - 1];
/* a copy of a program where some blocks are changed: f(block) → a block, an array of blocks (several or none) or undefined (kept) */
function scMap(prog, f) {
  const walk = list => [].concat(...(list || []).map(b => { const c = scrCopy(b); if (c.b) c.b = walk(c.b); if (c.e) c.e = walk(c.e); const v = f(c); return v === undefined ? [c] : [].concat(v); }));
  return { s: walk(prog.s), d: (prog.d || []).map(d => Object.assign({}, d, { b: walk(d.b) })) };
}
const scMirror = prog => scMap(prog, b => (b.o === 'turnL' ? Object.assign(b, { o: 'turnR' }) : b.o === 'turnR' ? Object.assign(b, { o: 'turnL' }) : b));
/* k drawings that differ from the right one and from each other (as pictures: up to a translation) */
function scPick(right, cands, k) {
  const seen = new Set([scShape(right)]), out = [];
  for (const c of cands) { if (!c || !c.S || c.S.err || !c.S.lines.length) continue; const key = scShape(c.S); if (seen.has(key)) continue; seen.add(key); out.push(c); if (out.length >= k) break; }
  return out;
}
/* the seeds of «nombre aléatoire entre 1 et n» such that the first number drawn takes every value 1 … n (tests of a script with chance) */
function scSeeds(n, extra) {
  const got = {}, out = [];
  for (let s = 1; s < 500 && out.length < n; s++) { const v = 1 + Math.floor(mkRng(s)() * n); if (!got[v]) { got[v] = 1; out.push(s); } }
  for (let s = 1000; s < 1000 + (extra || 0); s++) out.push(s);
  return out.map(seed => ({ seed }));
}

/* ---------- pictures ---------- */
const scTx = (x, y, s, cls, anc) => '<text x="' + fx(x, 1) + '" y="' + fx(y, 1) + '" class="' + (cls || 'ftx') + '"' + (anc ? ' text-anchor="' + anc + '"' : '') + '>' + s + '</text>';
const scLn = (x1, y1, x2, y2, cls) => '<line x1="' + fx(x1, 1) + '" y1="' + fx(y1, 1) + '" x2="' + fx(x2, 1) + '" y2="' + fx(y2, 1) + '" class="' + (cls || 'fl') + '"/>';
const scDot = (x, y, r) => '<circle cx="' + fx(x, 1) + '" cy="' + fx(y, 1) + '" r="' + (r || 4) + '" class="fpt"/>';
/* the sprite: a small triangle at (px, py) pointing in the Scratch direction d */
function scSpr(px, py, d) {
  const P = (a, k) => [px + k * Math.sin((d + a) * Math.PI / 180), py - k * Math.cos((d + a) * Math.PI / 180)];
  return '<polygon points="' + [P(0, 12), P(140, 9), P(220, 9)].map(q => fx(q[0], 1) + ',' + fx(q[1], 1)).join(' ') + '" class="fpt"/>';
}
/* the stage as a squared coordinate plane: axes through (0 ; 0), graduations, the pen's lines, named points, the sprite
   o: { x0, x1, y0, y1 — the window (steps), g: 20 — a square, lab: 40 — a number every lab steps,
        lines: [[x1, y1, x2, y2]], pts: [[x, y, 'A', dx, dy]] (dx, dy — where the name goes, px), spr: [x, y, d] } */
function scPlane(o) {
  const W = 340, pad = 24, g = o.g || 20, lab = o.lab || 2 * g;
  const k = (W - 2 * pad) / (o.x1 - o.x0), H = Math.round(k * (o.y1 - o.y0) + 2 * pad);
  const X = x => pad + k * (x - o.x0), Y = y => H - pad - k * (y - o.y0);
  let s = '';
  for (let x = Math.ceil(o.x0 / g) * g; x <= o.x1 + 1e-9; x += g) s += scLn(X(x), Y(o.y0), X(x), Y(o.y1), 'fgrid');
  for (let y = Math.ceil(o.y0 / g) * g; y <= o.y1 + 1e-9; y += g) s += scLn(X(o.x0), Y(y), X(o.x1), Y(y), 'fgrid');
  s += scLn(X(o.x0), Y(0), X(o.x1), Y(0), 'fax') + scLn(X(0), Y(o.y0), X(0), Y(o.y1), 'fax');
  for (let x = Math.ceil(o.x0 / lab) * lab; x <= o.x1 + 1e-9; x += lab) if (x) s += scTx(X(x), Y(0) + 14, nf(x), 'ftm', 'middle');
  for (let y = Math.ceil(o.y0 / lab) * lab; y <= o.y1 + 1e-9; y += lab) if (y) s += scTx(X(0) - 4, Y(y) + 4, nf(y), 'ftm', 'end');
  s += scTx(X(0) - 4, Y(0) + 14, '0', 'ftm', 'end') + scTx(X(o.x1) - 2, Y(0) - 6, 'x', 'ftx', 'end') + scTx(X(0) + 6, Y(o.y1) + 12, 'y', 'ftx');
  (o.lines || []).forEach(l => { s += scLn(X(l[0]), Y(l[1]), X(l[2]), Y(l[3]), 'fhl'); });
  (o.pts || []).forEach(p => { s += scDot(X(p[0]), Y(p[1])) + (p[2] ? scTx(X(p[0]) + (p[3] == null ? 7 : p[3]), Y(p[1]) + (p[4] == null ? -7 : p[4]), p[2], 'ftx', p[3] < 0 ? 'end' : null) : ''); });
  if (o.spr) s += scSpr(X(o.spr[0]), Y(o.spr[1]), o.spr[2]);
  return svgFig(W, H, s, o.label || 'repère');
}
/* the window of a plane that shows some points and the origin, on the squares (with one square around) */
function scWin(pts, g) {
  const xs = pts.map(p => p[0]).concat([0]), ys = pts.map(p => p[1]).concat([0]);
  return { x0: Math.floor(Math.min(...xs) / g) * g - g, x1: Math.ceil(Math.max(...xs) / g) * g + g, y0: Math.floor(Math.min(...ys) / g) * g - g, y1: Math.ceil(Math.max(...ys) / g) * g + g };
}
/* a figure to obtain: segments (steps) with names, lengths and angles, fitted in 340 × h
   o: { lines, h, grid, pts: [[x, y, 'A', dx, dy]], segs: [[x1, y1, x2, y2, 'text']] (a length, outside the figure: away from o.c),
        c: [x, y] (the centre, for the side of the lengths), angs: [[vx, vy, ax, ay, bx, by, 'text']] (the angle at V between A and B),
        start: [x, y] (dot «Départ» + arrow to the right, under it or above it: startAbove), dims: [[x1, y1, x2, y2, 'text']] (a dashed distance under the figure) } */
function scFigure(o) {
  const W = 340, H = o.h || 200, pad = o.pad || 34, P = [];
  (o.lines || []).forEach(l => P.push([l[0], l[1]], [l[2], l[3]]));
  (o.dims || []).forEach(l => P.push([l[0], l[1]], [l[2], l[3]]));
  if (o.start) P.push(o.start);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 - x0 < 20) { x0 -= 10; x1 += 10; } if (y1 - y0 < 20) { y0 -= 10; y1 += 10; }
  const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0), o.kmax || 2.5);
  const ox = (W - k * (x1 - x0)) / 2 - k * x0, oy = (H + k * (y1 - y0)) / 2 + k * y0;
  const X = x => ox + k * x, Y = y => oy - k * y;
  let s = '';
  if (o.grid) {
    const g = o.grid;
    for (let gx = Math.ceil((-ox / k) / g) * g; X(gx) <= W + 0.01; gx += g) s += scLn(X(gx), 0, X(gx), H, 'fgrid');
    for (let gy = Math.ceil(((oy - H) / k) / g) * g; Y(gy) >= -0.01; gy += g) s += scLn(0, Y(gy), W, Y(gy), 'fgrid');
  }
  (o.angs || []).forEach(([vx, vy, ax, ay, bx, by, t]) => {
    const a1 = Math.atan2(ay - vy, ax - vx), a2 = Math.atan2(by - vy, bx - vx);
    let d = a2 - a1; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
    const R = 16, p1 = [X(vx) + R * Math.cos(a1), Y(vy) - R * Math.sin(a1)], p2 = [X(vx) + R * Math.cos(a1 + d), Y(vy) - R * Math.sin(a1 + d)], m = a1 + d / 2;
    s += '<path d="M' + fx(p1[0], 1) + ',' + fx(p1[1], 1) + 'A' + R + ',' + R + ' 0 0 ' + (d > 0 ? 0 : 1) + ' ' + fx(p2[0], 1) + ',' + fx(p2[1], 1) + '" class="fang"/>';
    s += scTx(X(vx) + (R + 15) * Math.cos(m), Y(vy) - (R + 15) * Math.sin(m) + 5, t, 'ftx', 'middle');
  });
  (o.lines || []).forEach(l => { s += scLn(X(l[0]), Y(l[1]), X(l[2]), Y(l[3]), 'fl'); });
  (o.segs || []).forEach(([ax, ay, bx, by, t]) => {
    const mx = (X(ax) + X(bx)) / 2, my = (Y(ay) + Y(by)) / 2, dx = X(bx) - X(ax), dy = Y(by) - Y(ay), n = Math.hypot(dx, dy) || 1;
    let nx = -dy / n, ny = dx / n; const c = o.c ? [X(o.c[0]), Y(o.c[1])] : [W / 2, H / 2];
    if ((mx - c[0]) * nx + (my - c[1]) * ny < 0) { nx = -nx; ny = -ny; }   /* the side away from the centre */
    s += scTx(mx + 14 * nx, my + 14 * ny + 5, t, 'ftx', Math.abs(nx) > 0.7 ? (nx > 0 ? 'start' : 'end') : 'middle');
  });
  (o.dims || []).forEach(([ax, ay, bx, by, t]) => {
    s += scLn(X(ax), Y(ay), X(bx), Y(by), 'fdash') + scLn(X(ax), Y(ay) - 5, X(ax), Y(ay) + 5, 'fl2') + scLn(X(bx), Y(by) - 5, X(bx), Y(by) + 5, 'fl2');
    s += scTx((X(ax) + X(bx)) / 2, Y(ay) + 18, t, 'ftx', 'middle');
  });
  (o.pts || []).forEach(p => { s += scDot(X(p[0]), Y(p[1]), 3) + (p[2] ? scTx(X(p[0]) + (p[3] == null ? 6 : p[3]), Y(p[1]) + (p[4] == null ? -6 : p[4]), p[2], 'ftx', p[3] < 0 ? 'end' : null) : ''); });
  if (o.start) {
    const a = [X(o.start[0]), Y(o.start[1])];
    const ay = a[1] + (o.startAbove ? -12 : 12);   /* the arrow «orienté vers la droite», on the side away from the figure */
    s += scDot(a[0], a[1], 4.5) + scLn(a[0], ay, a[0] + 24, ay, 'fl2') + '<path d="M' + fx(a[0] + 24, 1) + ',' + fx(ay - 4, 1) + 'l6,4l-6,4z" class="fpt"/>';
    if (o.startLab !== false) s += scTx(a[0] - 4, a[1] + 26, 'Départ', 'ftm', 'start');
  }
  return svgFig(W, H, s, o.label || 'figure');
}
/* a script and a drawing in one picture, the drawing under a title (exam: «la figure à obtenir») */
function scWithDrawing(prog, S, o) {
  o = o || {};
  return scrFig(prog, { num: o.num }) + scrDrawing(S, { grid: o.grid, start: o.start, h: o.h || 200, label: o.label || 'dessin' });
}

/* =====================================================================================================
   al.coordonnees — the stage, coordinates, «aller à», «ajouter … à x», where the sprite looks
   ===================================================================================================== */
/* a walk on the squares: the position after each block, in Russian */
function scWalkRu(prog, o) {
  const S = scrState(o || {}), it = scrRun(prog, S), out = []; let prev = null;
  const say = b => {
    const P = scP(scrSnap(S.x), scrSnap(S.y));
    if (b.o === 'goto') return '«aller à x: ' + b.a[0] + ' y: ' + b.a[1] + '» — спрайт в точке ' + P;
    if (b.o === 'point') return '«s\'orienter à ' + b.a[0] + '» — смотрит ' + scDir(S.d);
    if (b.o === 'move') return '«avancer de ' + b.a[0] + ' pas» — ' + b.a[0] + ' шагов ' + scDir(prev.d) + ': ' + P;
    if (b.o === 'turnR' || b.o === 'turnL') return scTurnRu(b.o, b.a[0]) + ' — теперь смотрит ' + scDir(S.d);
    if (b.o === 'chx') return '«ajouter ' + b.a[0] + ' à x» — ' + (b.a[0] > 0 ? 'на ' + b.a[0] + ' вправо' : 'на ' + -b.a[0] + ' влево') + ': ' + P;
    if (b.o === 'chy') return '«ajouter ' + b.a[0] + ' à y» — ' + (b.a[0] > 0 ? 'на ' + b.a[0] + ' вверх' : 'на ' + -b.a[0] + ' вниз') + ': ' + P;
    if (b.o === 'setx') return '«mettre x à ' + b.a[0] + '» — абсцисса становится ' + nf(b.a[0]) + ': ' + P;
    if (b.o === 'sety') return '«mettre y à ' + b.a[0] + '» — ордината становится ' + nf(b.a[0]) + ': ' + P;
    return null;
  };
  for (let st = it.next(); ; st = it.next()) {
    if (prev && prev.b) { const t = say(prev.b); if (t) out.push(t); }
    if (st.done || S.err) break;
    prev = st.value && !st.value.it && !st.value.wait ? { b: st.value.b, d: S.d } : null;
  }
  return out;
}

topic({ id: 'al.coordonnees', ch: 'al', lvl: 1, calc: false, variants: 5, inter: [4],
  ru: 'Координаты и направление спрайта', fr: 'Coordonnées et orientation du lutin',
  hints: [
    'Сцена Scratch — координатная плоскость: в центре точка (0 ; 0), абсцисса $x$ растёт вправо, ордината $y$ — вверх. «aller à x: … y: …» ставит спрайт в точку, «ajouter 30 à x» сдвигает его на 30 вправо (−30 — влево), «ajouter 30 à y» — на 30 вверх.',
    'Направление: «s\'orienter à 90» — вправо, «s\'orienter à -90» — влево, 0 — вверх, 180 — вниз. «avancer de 50 pas» — 50 шагов туда, куда спрайт смотрит сейчас; ↻ — поворот по часовой стрелке, ↺ — против.',
    'Записывай после каждого блока, где спрайт (x ; y) и куда он смотрит. В цикле «répéter» сначала пойми, что меняется за один повтор, потом умножь на число повторов.'],
  gen(r, vi) {
    if (vi === 0) {   /* where is the sprite at the end */
      const T = r.ri(0, 3); let prog, st, rap = SC_R90, rapR = SC_R90R;
      for (let g = 0; g < 60; g++) {
        if (T === 0) {   /* a staircase */
          const k = r.ri(2, 5), a = r.pick([20, 30, 40, 50]), b = r.pick([10, 20, 30]), up = r() < 0.5;
          const x0 = 10 * r.ri(-20, Math.floor((200 - k * a) / 10)), y0 = up ? 10 * r.ri(-15, Math.floor((150 - k * b) / 10)) : 10 * r.ri(Math.ceil((k * b - 150) / 10), 15);
          prog = SB.prog([SB.flag(), SB.goto(x0, y0), SB.point(90), SB.repeat(k, [SB.move(a), up ? SB.turnL(90) : SB.turnR(90), SB.move(b), up ? SB.turnR(90) : SB.turnL(90)])]);
          const S = scRun(prog);
          st = ['«aller à x: ' + x0 + ' y: ' + y0 + '» и «s\'orienter à 90»: спрайт в точке ' + scP(x0, y0) + ' и смотрит вправо.',
            'Один повтор цикла: ' + a + ' шагов вправо, поворот ' + (up ? '↺ — теперь вверх' : '↻ — теперь вниз') + ', ' + b + ' шагов ' + (up ? 'вверх' : 'вниз') + ', поворот ' + (up ? '↻' : '↺') + ' — снова вправо. За один повтор $x$ увеличивается на ' + a + ', $y$ ' + (up ? 'увеличивается' : 'уменьшается') + ' на ' + b + ', и спрайт снова смотрит вправо — каждый повтор делает то же самое.',
            ['За ' + scNum(k, 'повтор', 'повтора', 'повторов') + ':', 'x=' + x0 + '+' + k + '*' + a + '=' + S.x], ['', 'y=' + y0 + (up ? '+' : '-') + k + '*' + b + '=' + S.y]];
        } else if (T === 1) {   /* around a square, maybe more than once */
          const k = r.pick([2, 3, 5, 6]), a = r.pick([40, 50, 60, 80, 100]), d0 = r.pick([0, 90, 180, -90]), tr = r() < 0.5;
          const x0 = 10 * r.ri(-10, 10), y0 = 10 * r.ri(-6, 6);
          prog = SB.prog([SB.flag(), SB.goto(x0, y0), SB.point(d0), SB.repeat(k, [SB.move(a), tr ? SB.turnR(90) : SB.turnL(90)])]);
          if (d0 !== 90) { rap = SC_RD; rapR = SC_RDR; }
          const laps = []; for (let i = 1; i <= k; i++) { const Si = scRun(SB.prog([SB.flag(), SB.goto(x0, y0), SB.point(d0), SB.repeat(i, [SB.move(a), tr ? SB.turnR(90) : SB.turnL(90)])])); laps.push('после ' + i + '-го — ' + scP(Si.x, Si.y) + ', смотрит ' + scDir(Si.d)); }
          st = ['Спрайт начинает в точке ' + scP(x0, y0) + ' и смотрит ' + scDir(d0) + '.',
            'Каждый повтор: ' + a + ' шагов вперёд, потом четверть оборота ' + scTurnHow(tr ? 'turnR' : 'turnL') + '. Так спрайт обходит квадрат со стороной ' + a + '.',
            'По повторам: ' + laps.join('; ') + '.'];
          if (k > 4) st.push('После 4 повторов спрайт обошёл весь квадрат и вернулся в ' + scP(x0, y0) + ', глядя туда же, куда в начале; ' + (k === 5 ? '5-й повтор' : '5-й и 6-й повторы') + ' снова идут по сторонам квадрата.');
        } else if (T === 2) {   /* several «s'orienter à» */
          const ds = [r.pick([0, 90, 180, -90])]; for (let i = 1; i < 3; i++) { let d; do d = r.pick([0, 90, 180, -90]); while (d === ds[i - 1]); ds.push(d); }
          const ls = ds.map(() => 10 * r.ri(3, 10)), x0 = 10 * r.ri(-10, 10), y0 = 10 * r.ri(-6, 6);
          prog = SB.prog([SB.flag(), SB.goto(x0, y0)].concat(...ds.map((d, i) => [SB.point(d), SB.move(ls[i])])));
          rap = SC_RD; rapR = SC_RDR;
          st = scWalkRu(prog).map(t => t + '.');
        } else {   /* «ajouter … à x», «ajouter … à y» in a loop */
          const k = r.ri(2, 5), p = 10 * r.nz(-5, 5), q = 10 * r.nz(-5, 5), x0 = 10 * r.ri(-10, 10), y0 = 10 * r.ri(-8, 8);
          prog = SB.prog([SB.flag(), SB.goto(x0, y0), SB.repeat(k, [SB.chx(p), SB.chy(q)])]);
          const S = scRun(prog); rap = ''; rapR = '';
          st = ['«aller à x: ' + x0 + ' y: ' + y0 + '»: спрайт в точке ' + scP(x0, y0) + '.',
            'Один повтор: «ajouter ' + p + ' à x» — ' + (p > 0 ? 'на ' + p + ' вправо' : 'на ' + -p + ' влево') + ', «ajouter ' + q + ' à y» — ' + (q > 0 ? 'на ' + q + ' вверх' : 'на ' + -q + ' вниз') + '.',
            ['За ' + scNum(k, 'повтор', 'повтора', 'повторов') + ':', 'x=' + x0 + '+' + k + '*' + np(p) + '=' + S.x], ['', 'y=' + y0 + '+' + k + '*' + np(q) + '=' + S.y]];
        }
        if (scOnStage(prog)) break;
      }
      const S = scRun(prog), w = scWho(r);
      st.push('В конце спрайт в точке ' + scP(S.x, S.y) + ': абсцисса ' + nf(S.x) + ', ордината ' + nf(S.y) + '.');
      return { q: scL((rap ? rap + ' ' : '') + w.n + ' exécute le script ci-dessous. Quelles sont les coordonnées du lutin à la fin du script ?', (rapR ? rapR + ' ' : '') + w.n + ' запускает скрипт ниже. Какие координаты будут у спрайта в конце скрипта?'),
        fig: scrFig(prog), ans: multi([scL('abscisse $x$ :', 'абсцисса $x$:'), N(S.x)], [scL('ordonnée $y$ :', 'ордината $y$:'), N(S.y)]), run: prog, sol: st };
    }
    if (vi === 1) {   /* where does the sprite look at the end */
      const d0 = r.pick([90, 90, 0, 180, -90]), bs = [SB.flag(), SB.point(d0)], nT = r.ri(3, 4);
      for (let i = 0; i < nT; i++) {
        if (r() < 0.5) bs.push(SB.move(10 * r.ri(3, 10)));
        const loop = i === nT - 1 && r() < 0.5, t = r() < 0.5 ? 'turnR' : 'turnL', a = loop ? 90 : r.pick([90, 90, 180]);
        bs.push(loop ? SB.repeat(r.pick([2, 3, 5, 6, 7]), [SB[t](a)]) : SB[t](a));
      }
      const prog = SB.prog(bs), S = scRun(prog);
      const dirs = [90, -90, 0, 180], why = {}, qt = d => (((d - d0) / 90) % 4 + 4) % 4, rep = bs.find(b => b.o === 'repeat');
      const M = scRun(scMirror(prog)); if (M.d !== S.d) why[M.d] = '↻ и ↺ перепутаны: ↻ — по часовой стрелке (из «вправо» — «вниз»), ↺ — против (из «вправо» — «вверх»)';
      const once = scRun(scMap(prog, b => (b.o === 'repeat' ? b.b : undefined))); if (rep && once.d !== S.d && why[once.d] == null) why[once.d] = 'цикл выполнен только один раз, а «répéter» повторяет поворот ' + scNum(rep.a[0], 'раз', 'раза', 'раз');
      const last = scRun(SB.prog(bs.slice(0, bs.length - 1))); if (last.d !== S.d && why[last.d] == null) why[last.d] = 'не выполнен последний блок скрипта';
      if (why[d0] == null && d0 !== S.d) why[d0] = 'так спрайт смотрел в начале, а повороты меняют направление';
      dirs.forEach(d => { if (d !== S.d && why[d] == null) why[d] = 'для этого спрайт должен в сумме повернуться на ' + scNum(qt(d), 'четверть', 'четверти', 'четвертей') + ' оборота по часовой стрелке, а он поворачивается на ' + scNum(qt(S.d), 'четверть', 'четверти', 'четвертей'); });
      const steps = []; let prev = d0;
      bs.slice(2).forEach((b, i) => {
        const Si = scRun(SB.prog(bs.slice(0, i + 3)));
        if (b.o === 'move') return;
        if (b.o === 'repeat') steps.push('«répéter ' + b.a[0] + ' fois» с поворотом на 90° ' + scTurnHow(b.b[0].o) + ': ' + scNum(b.a[0], 'четверть', 'четверти', 'четвертей') + ' оборота' + (b.a[0] >= 4 ? ' (четыре четверти — полный оборот, он ничего не меняет)' : '') + ' — из «' + scDir(prev) + '» в «' + scDir(Si.d) + '»');
        else steps.push(scTurnRu(b.o, b.a[0]) + ' — ' + (b.a[0] === 180 ? 'пол-оборота' : 'четверть оборота ' + scTurnHow(b.o)) + ': из «' + scDir(prev) + '» в «' + scDir(Si.d) + '»');
        prev = Si.d;
      });
      const right = scL(SC_DIR[S.d][0], SC_DIR[S.d][1]), wr = dirs.filter(d => d !== S.d);
      return { q: scL((d0 === 90 ? SC_R90 : SC_RD) + ' On exécute le script ci-dessous. Vers où le lutin est-il orienté à la fin du script ?', (d0 === 90 ? SC_R90R : SC_RDR) + ' Запускают скрипт ниже. Куда будет смотреть спрайт в конце скрипта?'),
        fig: scrFig(prog), ans: MQ(r, [right].concat(wr.map(d => scL(SC_DIR[d][0], SC_DIR[d][1]))), 0), run: prog, sol: [
          'Сначала спрайт смотрит ' + scDir(d0) + '. Блоки «avancer» двигают спрайт, но не меняют направление — следим только за поворотами: 90° — четверть оборота, 180° — пол-оборота, четыре четверти — полный оборот.',
          'По поворотам: ' + steps.join('; ') + '.',
          'В конце спрайт смотрит ' + scDir(S.d) + '.',
          'Почему не другие варианты: ' + wr.map(d => '«' + SC_DIR[d][1] + '» — ' + why[d]).join('; ') + '.'] };
    }
    if (vi === 2) {   /* where did the sprite start */
      let prog, xa, ya, S0;
      for (let g = 0; g < 60; g++) {
        const a = 10 * r.ri(3, 9), b = 10 * r.ri(2, 8), c = 10 * r.nz(-5, 5), tl = r() < 0.5, ex = r.pick(['chx', 'chy', null]);
        prog = SB.prog([SB.flag(), SB.point(90), SB.move(a), tl ? SB.turnL(90) : SB.turnR(90), SB.move(b)].concat(ex ? [SB[ex](c)] : []));
        xa = 10 * r.ri(-12, 6); ya = 10 * r.ri(-8, 8);
        S0 = scRun(prog);
        if (scOnStage(prog, { x: xa, y: ya }) && (S0.x || S0.y)) break;
      }
      const S = scRun(prog, { x: xa, y: ya }), dx = S0.x, dy = S0.y;
      return { q: scL(SC_R90 + ' Le lutin est placé en un point A. On exécute le script ci-dessous ; à la fin, le lutin est au point B' + scP(S.x, S.y) + '. Quelles sont les coordonnées du point A ?',
        SC_R90R + ' Спрайт стоит в точке A. Запускают скрипт ниже; в конце спрайт оказывается в точке B' + scP(S.x, S.y) + '. Какие координаты у точки A?'),
        fig: scrFig(prog), ans: multi([scL('abscisse de A :', 'абсцисса A:'), N(xa)], [scL('ordonnée de A :', 'ордината A:'), N(ya)]), run: prog, runStart: { x: xa, y: ya }, sol: [
          'Узнаем, на сколько сдвигается спрайт за весь скрипт — это не зависит от того, откуда он начинает. Запустим скрипт из (0 ; 0): ' + scWalkRu(prog).slice(1).join('; ') + '.',
          'Значит, за весь скрипт абсцисса меняется на ' + nf(dx) + ', ордината — на ' + nf(dy) + '.',
          ['Точку A получаем обратным сдвигом из B:', 'x=' + S.x + '-' + np(dx) + '=' + xa], ['', 'y=' + S.y + '-' + np(dy) + '=' + ya],
          'Проверка: из A' + scP(xa, ya) + ' скрипт приводит спрайт в ' + scP(S.x, S.y) + ' — это B.'] };
    }
    if (vi === 3) {   /* complete «aller à» and a length to draw a given path */
      let prog, key, S, ref;
      for (let g = 0; g < 80; g++) {
        const x0 = 20 * r.ri(-6, 2), y0 = 20 * r.ri(-5, 3), L1 = 20 * r.ri(2, 6), L2 = 20 * r.ri(2, 4), t1 = r.pick(['turnL', 'turnR']), three = r() < 0.5, t2 = r.pick(['turnL', 'turnR']), L3 = 20 * r.ri(1, 3);
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(SB.q('a'), SB.q('b')), SB.point(90), SB.pd(), SB.move(SB.q('c')), SB[t1](90), SB.move(L2)].concat(three ? [SB[t2](90), SB.move(L3)] : []).concat([SB.pu()]));
        key = { a: x0, b: y0, c: L1 }; ref = scrFill(prog, key); S = scRun(ref);
        const xs = S.lines.flatMap(l => [l[0], l[2]]), ys = S.lines.flatMap(l => [l[1], l[3]]);
        if (Math.max(...xs) <= 160 && Math.min(...xs) >= -160 && Math.max(...ys) <= 120 && Math.min(...ys) >= -120 && !(x0 === 0 && y0 === 0)) break;
      }
      const w = scWin(S.lines.flatMap(l => [[l[0], l[1]], [l[2], l[3]]]), 20);
      return { q: scL('Le lutin doit tracer la ligne brisée ci-dessous en partant du point A. Un carreau représente 20 pas. Par quelles valeurs faut-il remplacer ①, ② et ③ dans le script ?',
        'Спрайт должен нарисовать ломаную ниже, начиная из точки A. Одна клетка — 20 шагов. Какими числами нужно заменить ①, ② и ③ в скрипте?'),
        fig: scPlane(Object.assign(w, { lines: S.lines, pts: [[key.a, key.b, 'A', -6, -7]] })), ans: SCRF(prog, key, { what: ['draw'] }), run: ref, sol: [
          '«aller à» ставит спрайт в начало ломаной, точку A. По сетке A' + scP(key.a, key.b) + ': ① = ' + nf(key.a) + ', ② = ' + nf(key.b) + '.',
          '«s\'orienter à 90» — спрайт смотрит вправо, а первый отрезок идёт от A вправо на ' + scNum(key.c / 20, 'клетку', 'клетки', 'клеток') + ': ' + key.c / 20 + ' × 20 = ' + key.c + ' шагов, ③ = ' + key.c + '.',
          'Дальше скрипт рисует остальные отрезки — сверь их с рисунком: повороты и длины уже стоят в скрипте.'] };
    }
    /* vi 4: build a path in the editor: from A to B with «avancer», «tourner», «s'orienter» */
    let xa, ya, xb, yb;
    for (let g = 0; g < 60; g++) {
      xa = 20 * r.ri(-6, 4); ya = 20 * r.ri(-5, 4); xb = xa + 20 * r.nz(-6, 6); yb = ya + 20 * r.nz(-5, 5);
      if (Math.abs(xb) <= 160 && Math.abs(yb) <= 120 && Math.abs(xb - xa) >= 40 && Math.abs(yb - ya) >= 40) break;
    }
    const dx = xb - xa, dy = yb - ya;
    const ref = SB.prog([SB.flag(), SB.point(dx > 0 ? 90 : -90), SB.move(Math.abs(dx)), SB.point(dy > 0 ? 0 : 180), SB.move(Math.abs(dy))]);
    const w = scWin([[xa, ya], [xb, yb]], 20);
    return { q: scL('Le lutin est au point A' + scP(xa, ya) + ', orienté vers la droite. Construire un script qui l\'amène au point B' + scP(xb, yb) + ', avec seulement les blocs « avancer », « tourner » et « s\'orienter ».',
      'Спрайт стоит в точке A' + scP(xa, ya) + ' и смотрит вправо. Собери скрипт, который приведёт его в точку B' + scP(xb, yb) + '. Можно использовать только блоки «avancer», «tourner» и «s\'orienter».'),
      fig: scPlane(Object.assign(w, { pts: [[xa, ya, 'A', -6, -9], [xb, yb, 'B', 7, -7]], spr: [xa, ya, 90] })),
      ans: SCRB(SB.prog([SB.flag()]), ref, { pal: ['flag', 'move', 'turnR', 'turnL', 'point'], what: ['pos'], start: { x: xa, y: ya, d: 90 } }), sol: [
        'От A до B: по горизонтали ' + nf(Math.abs(dx)) + ' шагов ' + (dx > 0 ? 'вправо' : 'влево') + ', по вертикали ' + nf(Math.abs(dy)) + ' шагов ' + (dy > 0 ? 'вверх' : 'вниз') + '.',
        'Например: ' + (dx > 0 ? '«avancer de ' + dx + ' pas» (спрайт уже смотрит вправо)' : '«s\'orienter à -90», «avancer de ' + -dx + ' pas»') + ', потом ' + (dy > 0 ? '«tourner ↺ de 90 degrés» (теперь вверх)' : '«tourner ↻ de 90 degrés» (теперь вниз)') + ' и «avancer de ' + Math.abs(dy) + ' pas».',
        'Подойдёт любой путь, который кончается в B: проверяется только конечная точка. Запусти скрипт и посмотри, где спрайт остановился.'] };
  } });

/* =====================================================================================================
   al.stylo — the pen: «stylo en position d'écriture», «relever le stylo», «effacer tout»
   ===================================================================================================== */
/* the pen's lines of a program, in Russian: which moves draw */
function scPenRu(prog, o) {
  const S = scrState(o || {}), it = scrRun(prog, S), out = []; let prev = null;
  for (let st = it.next(); ; st = it.next()) {
    if (prev) {
      const b = prev.b, n = S.lines.length - prev.n;
      if (b.o === 'pd') out.push('«stylo en position d\'écriture» — перо опущено');
      else if (b.o === 'pu') out.push('«relever le stylo» — перо поднято');
      else if (b.o === 'move' || b.o === 'goto' || b.o === 'chx' || b.o === 'chy') {
        const lab = b.o === 'move' ? '«avancer de ' + b.a[0] + ' pas»' : b.o === 'goto' ? '«aller à x: ' + b.a[0] + ' y: ' + b.a[1] + '»' : '«ajouter ' + b.a[0] + ' à ' + (b.o === 'chx' ? 'x' : 'y') + '»';
        out.push(lab + (n ? ' — рисует отрезок ' + nf(scrSnap(Math.hypot(S.lines[S.lines.length - 1][2] - S.lines[S.lines.length - 1][0], S.lines[S.lines.length - 1][3] - S.lines[S.lines.length - 1][1]))) + ' шагов' : ' — без следа'));
      }
    }
    if (st.done || S.err) break;
    prev = st.value && !st.value.it && !st.value.wait ? { b: st.value.b, n: S.lines.length } : null;
  }
  return out;
}

topic({ id: 'al.stylo', ch: 'al', lvl: 1, calc: false, variants: 5, inter: [4],
  ru: 'Перо: когда спрайт рисует', fr: 'Le stylo : quand le lutin dessine',
  hints: [
    'После «stylo en position d\'écriture» спрайт оставляет след при каждом перемещении («avancer», «aller à», «ajouter … à x»). После «relever le stylo» он двигается, но не рисует. Повороты ничего не рисуют.',
    'Перо остаётся в том положении, в которое его поставили, пока другой блок его не поменяет — даже между повторами цикла.',
    '«effacer tout» стирает всё, что уже нарисовано, но не меняет ни положение спрайта, ни перо. Чтобы получить пунктир, в цикле опускают перо, проходят штрих, поднимают перо и проходят промежуток.'],
  gen(r, vi) {
    const stY = () => 10 * r.ri(-6, 6);
    if (vi === 0) {   /* the total length of what is drawn */
      const T = r.ri(0, 3); let prog, extra = '';
      if (T === 0) {
        const k = r.ri(3, 6), a = 10 * r.ri(2, 5), b = 10 * r.ri(1, 3), x0 = -10 * Math.round(k * (a + b) / 20);
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, stY()), SB.point(90), SB.repeat(k, [SB.pd(), SB.move(a), SB.pu(), SB.move(b)])]);
        extra = 'В цикле ' + scNum(k, 'повтор', 'повтора', 'повторов') + ': в каждом рисуется только штрих ' + a + ' шагов, промежуток ' + b + ' шагов проходится с поднятым пером. Ловушка: ' + k + ' × (' + a + ' + ' + b + ') = ' + k * (a + b) + ' — это путь спрайта, а не длина нарисованных линий.';
      } else if (T === 1) {
        const a = 10 * r.ri(2, 6), b = 10 * r.ri(3, 8), c = 10 * r.ri(2, 6), d = 10 * r.ri(2, 5), tl = r() < 0.5;
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-10 * r.ri(8, 14), 10 * r.ri(-6, 0)), SB.point(90), SB.move(a), SB.pd(), SB.move(b), tl ? SB.turnL(90) : SB.turnR(90), SB.move(c), SB.pu(), SB.move(d)]);
        if (!tl) prog.s[3] = SB.goto(prog.s[3].a[0], 10 * r.ri(2, 8));
      } else if (T === 2) {
        const x0 = -10 * r.ri(4, 12), y0 = 10 * r.ri(-8, 0), a = 10 * r.ri(4, 12), b = 10 * r.ri(3, 9);
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.pd(), SB.goto(x0 + a, y0), SB.goto(x0 + a, y0 + b), SB.pu(), SB.goto(x0, y0)]);
        extra = '«aller à» тоже рисует, если перо опущено: спрайт идёт по прямой и оставляет след. Последний «aller à» идёт с поднятым пером — его не считаем.';
      } else {
        const x0 = -10 * r.ri(2, 10), y0 = 10 * r.ri(-6, 2), a = 10 * r.nz(-8, 8), b = 10 * r.nz(-5, 5), c = 10 * r.nz(-6, 6);
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.pd(), SB.chx(a), SB.chy(b), SB.pu(), SB.chx(c)]);
        extra = '«ajouter … à x» и «ajouter … à y» тоже двигают спрайт и при опущенном пере рисуют. Длина отрезка — модуль числа: «ajouter ' + Math.min(a, b) + '» сдвигает на ' + Math.abs(Math.min(a, b)) + ' шагов.';
      }
      const S = scRun(prog), len = scrSnap(scLen(S)), parts = S.lines.map(l => scrSnap(Math.hypot(l[2] - l[0], l[3] - l[1])));
      return { q: scL('On exécute le script ci-dessous. Quelle est la longueur totale, en pas, des traits dessinés par le lutin ?', 'Запускают скрипт ниже. Какова общая длина (в шагах) линий, которые нарисует спрайт?'),
        fig: scrFig(prog), ans: N(len), run: prog, sol: [
          'Спрайт рисует, только пока перо опущено («stylo en position d\'écriture»); после «relever le stylo» он движется без следа. В начале скрипта перо поднято («relever le stylo»).',
          T === 0 ? extra : 'По блокам: ' + scPenRu(prog).join('; ') + '.',
          T === 0 || !extra ? null : extra,
          [parts.length > 1 ? 'Складываем нарисованные отрезки:' : 'Нарисован один отрезок:', parts.length > 1 ? parts.join('+') + '=' + len : String(len)]].filter(Boolean) };
    }
    if (vi === 1) {   /* which drawing */
      let prog, S, ws, x0, y0, how;
      for (let g = 0; g < 80; g++) {
        const T = r.ri(0, 2), a = 20 * r.ri(1, 3), b = 20 * r.ri(1, 2), tl = r() < 0.5, T1 = tl ? SB.turnL(90) : SB.turnR(90), T2 = tl ? SB.turnR(90) : SB.turnL(90);
        x0 = -20 * r.ri(2, 5); y0 = 20 * r.ri(-2, 1);
        const head = [SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90)];
        const up = tl ? 'вверх' : 'вниз', tu = tl ? '↺' : '↻';
        if (T === 0) {
          prog = SB.prog(head.concat([SB.pd(), SB.move(2 * a), tl ? SB.turnL(90) : SB.turnR(90), SB.pu(), SB.move(b + 20), tl ? SB.turnL(90) : SB.turnR(90), SB.pd(), SB.move(a), SB.pu()]));
          how = 'Спрайт рисует отрезок ' + 2 * a + ' шагов вправо, поворачивает ' + tu + ' (теперь смотрит ' + up + '), с поднятым пером проходит ' + (b + 20) + ' шагов ' + up + ', снова поворачивает ' + tu + ' (теперь смотрит влево) и рисует отрезок ' + a + ' шагов влево. Получаются два параллельных отрезка, ничем не соединённых; второй вдвое короче и начинается над концом первого' + (tl ? '' : ' (под концом первого)') + '.';
          if (!tl) how = how.replace(' (под концом первого).', '.').replace('над концом первого', 'под концом первого');
        } else if (T === 1) {
          prog = SB.prog(head.concat([SB.repeat(3, [SB.pd(), SB.move(a + 20), SB.pu(), T1, SB.move(b), T2])]));
          how = 'Один повтор: перо опущено — штрих ' + (a + 20) + ' шагов вправо; перо поднято, поворот ' + tu + ' (' + up + '), ' + b + ' шагов ' + up + ' без следа, поворот обратно — снова вправо. Три повтора — три горизонтальных штриха, каждый следующий ' + (tl ? 'выше' : 'ниже') + ' и правее предыдущего; вертикальных линий нет.';
        } else {
          prog = SB.prog(head.concat([SB.repeat(4, [SB.pd(), SB.move(a + 20), SB.pu(), SB.move(b), SB.turnL(90)])]));
          how = 'Один повтор: штрих ' + (a + 20) + ' шагов с опущенным пером, промежуток ' + b + ' шагов с поднятым, поворот ↺ на 90°. Четыре повтора — четыре стороны квадрата со стороной ' + (a + 20 + b) + ' шагов, но на каждой стороне нарисован только штрих, а у следующего угла — промежуток.';
        }
        S = scRun(prog);
        const noPu = scMap(prog, (bk) => (bk.o === 'pu' ? [] : undefined)); noPu.s.splice(2, 0, SB.pu());
        let started = false; const swap = scMap(prog, bk => { if (bk.o === 'goto') { started = true; return undefined; } if (!started) return undefined; return bk.o === 'pd' ? SB.pu() : bk.o === 'pu' ? SB.pd() : undefined; });
        ws = scPick(S, [{ S: scRun(noPu), t: 'без «relever le stylo» перо всё время опущено, и линия получилась бы сплошной' },
          { S: scRun(swap), t: 'так получится, если перепутать «stylo en position d\'écriture» и «relever le stylo»: нарисовалось бы то, что спрайт проходит с поднятым пером' },
          { S: scRun(scMirror(prog)), t: '↺ и ↻ перепутаны: после ↺ спрайт, шедший вправо, идёт вверх, после ↻ — вниз' },
          { S: scRun(scMap(prog, bk => (bk.o === 'repeat' ? Object.assign(bk, { a: [bk.a[0] - 1] }) : undefined))), t: 'цикл выполнен на один раз меньше' }], 3);
        if (ws.length === 3 && scOnStage(prog)) break;
      }
      const c = r.ri(0, 3), list = ws.map(w => w.S), who = scWho(r); list.splice(c, 0, S); const Lt = i => 'ABCD'[i];
      return { q: scL(who.n + ' exécute le script ci-dessous. Le point indique la position de départ du lutin. Lequel des dessins A, B, C et D le lutin trace-t-il ?', who.n + ' запускает скрипт ниже. Точка — место, откуда спрайт начинает. Какой из рисунков A, B, C, D нарисует спрайт?'),
        fig: scrFig(prog) + scrDrawings(list, { grid: 20, start: [x0, y0], ch: 130 }), ans: MQF(['A', 'B', 'C', 'D'].map(t => scL('Dessin ' + t, 'Рисунок ' + t)), c), run: prog, sol: [
          'Спрайт рисует, только когда перо опущено; «relever le stylo» в начале — чтобы «aller à» не оставил след.',
          how,
          'Получается рисунок ' + Lt(c) + '.',
          'Почему не другие: ' + ws.map(w => Lt(list.indexOf(w.S)) + ' — ' + w.t).join('; ') + '.'] };
    }
    if (vi === 2) {   /* where to put the missing block */
      let prog, S, target, opts, right, miss, num;
      for (let g = 0; g < 80; g++) {
        miss = r.pick(['pu', 'pd']);
        const k = r.ri(3, 5), a = 10 * r.ri(2, 5), b = 10 * r.ri(1, 3), turn = r() < 0.35, x0 = -10 * Math.round(k * (a + b) / 20) - (turn ? 0 : 10 * r.ri(0, 4)), y0 = 10 * r.ri(-8, 0);
        const body = miss === 'pu' ? [SB.pd(), SB.move(a), SB.pu(), SB.move(b)] : [SB.pd(), SB.move(a), SB.pu(), SB.move(b)];
        if (turn) body.push(SB.turnL(90));
        const full = SB.prog([SB.flag(), SB.clear(), SB.goto(turn ? -60 : x0, y0), SB.point(90), SB.repeat(turn ? 4 : k, body)]);
        target = scRun(full);
        const at = body.findIndex(bk => bk.o === miss);
        prog = scrCopy(full); prog.s[4].b.splice(at, 1);
        /* line numbers: 1 hat, 2 effacer, 3 aller à, 4 s'orienter, 5 répéter, 6… the body */
        const places = [[3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]].filter(p => p[1] <= 5 + prog.s[4].b.length);
        const res = places.map(([i]) => {
          const p = scrCopy(prog), blk = miss === 'pu' ? SB.pu() : SB.pd();
          if (i <= 4) p.s.splice(i, 0, blk); else p.s[4].b.splice(i - 5, 0, blk);
          return { p: [i, i + 1], ok: scDraw(scRun(p)) === scDraw(target), S: scRun(p) };
        });
        const good = res.filter(x => x.ok);
        if (good.length !== 1) continue;
        right = good[0]; const bad = r.sh(res.filter(x => !x.ok)).slice(0, 3);
        if (bad.length < 3) continue;
        opts = [right].concat(bad); S = target; num = at; break;
      }
      const blk = miss === 'pu' ? 'relever le stylo' : 'stylo en position d\'écriture', lab = p => scL('Entre les lignes ' + p[0] + ' et ' + p[1], 'Между строками ' + p[0] + ' и ' + p[1]);
      const how = x => { const Sx = x.S; return !Sx.lines.length ? 'спрайт ничего не нарисует' : scShape(Sx) === scShape(S) ? 'рисунок сдвинется' : Sx.lines.length < S.lines.length ? 'получится только часть рисунка' : 'получится не тот рисунок (' + (scrCanon(Sx.lines).length < scrCanon(S.lines).length ? 'штрихи сольются в сплошную линию' : 'нарисуются промежутки вместо штрихов') + ')'; };
      return { q: scL('Au départ, le stylo est relevé. On veut obtenir le dessin ci-dessous (le point indique le départ du lutin). Où faut-il insérer l\'instruction « ' + blk + ' » dans le script ?',
        'В начале перо поднято. Нужно получить рисунок ниже (точка — место старта спрайта). Куда нужно вставить блок «' + blk + '»?'),
        fig: scrFig(prog, { num: true }) + scrDrawing(S, { grid: 10, start: S.lines.length ? [S.lines[0][0], S.lines[0][1]] : null, h: 170 }),
        ans: MQ(r, opts.map(o => lab(o.p)), 0), run: (() => { const p = scrCopy(prog), b2 = miss === 'pu' ? SB.pu() : SB.pd(); if (right.p[0] <= 4) p.s.splice(right.p[0], 0, b2); else p.s[4].b.splice(right.p[0] - 5, 0, b2); return p; })(), sol: [
          miss === 'pu' ? 'В цикле перо опускается (строка 6) и спрайт рисует штрих. Чтобы промежуток остался пустым, перед ним перо нужно поднять.' : 'В цикле перо поднимается после штриха. Чтобы следующий штрих нарисовался, перо нужно снова опустить — в начале каждого повтора, до «avancer».',
          'Значит, блок вставляем между строками ' + right.p[0] + ' и ' + right.p[1] + '.',
          'Почему не другие места: ' + opts.slice(1).map(o => 'между ' + o.p[0] + ' и ' + o.p[1] + ' — ' + how(o)).join('; ') + '.'] };
    }
    if (vi === 3) {   /* complete: which blocks, which gap */
      const k = r.ri(3, 5), a = 10 * r.ri(2, 4), b = 10 * r.ri(1, 2), sq = r() < 0.35, x0 = sq ? -50 : -10 * Math.round(k * (a + b) / 20), y0 = sq ? -50 : 10 * r.ri(-6, 2);
      const ord = r.sh([0, 1, 2]), opts = ord.map(i => [SB.pd(), SB.pu(), SB.clear()][i]);
      const body = [{ q: 'a', t: 'b', opts }, SB.move(a), { q: 'b', t: 'b', opts }, SB.move(SB.q('c'))].concat(sq ? [SB.turnL(90)] : []);
      const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.repeat(sq ? 4 : k, body)]);
      const key = { a: ord.indexOf(0), b: ord.indexOf(1), c: b }, ref = scrFill(prog, key), S = scRun(ref);
      return { q: scL('Le lutin doit tracer le dessin ci-dessous (un carreau représente 10 pas ; le point indique le départ du lutin). Compléter le script : quelles instructions faut-il placer en ① et en ②, et quel nombre en ③ ?',
        'Спрайт должен нарисовать рисунок ниже (одна клетка — 10 шагов; точка — место старта). Дополни скрипт: какие блоки поставить на места ① и ②, какое число — в ③?'),
        fig: scrDrawing(S, { grid: 10, start: [x0, y0], h: sq ? 200 : 140 }), ans: SCRF(prog, key, { what: ['draw'] }), run: ref, sol: [
          'Каждый повтор рисует штрих и оставляет промежуток. Штрих — это «avancer de ' + a + ' pas» с опущенным пером: перед ним, в ①, — «stylo en position d\'écriture».',
          'Промежуток проходится с поднятым пером: после штриха, в ②, — «relever le stylo». «effacer tout» стёр бы всё уже нарисованное.',
          'Промежуток на рисунке — ' + scNum(b / 10, 'клетка', 'клетки', 'клеток') + ', то есть ' + b + ' шагов: в ③ — ' + b + '.'] };
    }
    /* vi 4: build dashes in the editor */
    const k = r.ri(3, 5), a = 10 * r.ri(2, 5), b = 10 * r.ri(1, 3), x0 = -10 * Math.round(k * (a + b) / 20), y0 = 10 * r.ri(-6, 6);
    const ref = SB.prog([SB.flag(), SB.repeat(k, [SB.pd(), SB.move(a), SB.pu(), SB.move(b)])]), S = scRun(ref, { x: x0, y: y0, d: 90 });
    return { q: scL('Le lutin est au point ' + scP(x0, y0) + ', orienté vers la droite, et le stylo est relevé. Construire un script qui trace les ' + k + ' traits ci-dessous : chaque trait mesure ' + a + ' pas et deux traits voisins sont séparés de ' + b + ' pas.',
      'Спрайт стоит в точке ' + scP(x0, y0) + ', смотрит вправо, перо поднято. Собери скрипт, который нарисует ' + scNum(k, 'штрих', 'штриха', 'штрихов') + ' ниже: каждый — ' + a + ' шагов, между соседними — ' + b + ' шагов.'),
      fig: scrDrawing(S, { grid: 10, start: [x0, y0], h: 120 }), ans: SCRB(SB.prog([SB.flag()]), ref, { pal: ['flag', 'pd', 'pu', 'move', 'repeat'], start: { x: x0, y: y0, d: 90 } }), sol: [
        'Один штрих с промежутком: «stylo en position d\'écriture», «avancer de ' + a + ' pas», «relever le stylo», «avancer de ' + b + ' pas».',
        'Эти четыре блока кладём в «répéter ' + k + ' fois» — получится ' + scNum(k, 'штрих', 'штриха', 'штрихов') + '.',
        'Перо в начале каждого повтора нужно снова опустить: после «relever le stylo» в конце предыдущего повтора оно поднято.'] };
  } });

/* =====================================================================================================
   al.polygones — the sprite turns by the exterior angle: regular polygons, parallelograms
   ===================================================================================================== */
const SC_QUAD = { rect: ['le rectangle ABCD', 'прямоугольник ABCD', 'прямоугольника'], los: ['le losange ABCD', 'ромб ABCD', 'ромба'], par: ['le parallélogramme ABCD', 'параллелограмм ABCD', 'параллелограмма'] };
/* a parallelogram ABCD from A, heading right: AB = a, BC = b, the angle DAB = al; up — the figure is above [AB] (turns ↺) */
const scQuad = (a, b, al, up) => [SB.move(a), up ? SB.turnL(al) : SB.turnR(al), SB.move(b), up ? SB.turnL(180 - al) : SB.turnR(180 - al)];
/* the picture of a drawn polygon: names of the vertices (A is the start), lengths of sides, angles, the start and its arrow
   o: { segs: [[i, text]] (side from vertex i), ang: [[i, text]] (angle at vertex i), start, above (the arrow above A), noNames, h } */
function scPolyFig(S, o) {
  const V = S.lines.map(l => [l[0], l[1]]), n = V.length, c = [scSum(V.map(p => p[0])) / n, scSum(V.map(p => p[1])) / n];
  const nm = o.names || 'ABCDEFGHIJ';
  const pts = V.map((p, i) => { const ux = p[0] - c[0], uy = p[1] - c[1], k = Math.hypot(ux, uy) || 1; return [p[0], p[1], nm[i], 11 * ux / k - (ux < 0 ? 2 : 0), -11 * uy / k + 5]; });
  const angs = (o.ang || []).map(([i, t]) => [V[i][0], V[i][1], V[(i + n - 1) % n][0], V[(i + n - 1) % n][1], V[(i + 1) % n][0], V[(i + 1) % n][1], t]);
  const segs = (o.segs || []).map(([i, t]) => [V[i][0], V[i][1], V[(i + 1) % n][0], V[(i + 1) % n][1], t]);
  return scFigure({ lines: S.lines, pts: o.noNames ? [] : pts, angs, segs, c, start: o.start ? V[0] : null, startAbove: o.above, startLab: false, h: o.h || 190 });
}

topic({ id: 'al.polygones', ch: 'al', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Многоугольники: на какой угол поворачивать', fr: 'Polygones : de quel angle tourner',
  hints: [
    'В каждой вершине спрайт поворачивает на угол, на который меняется направление движения, — это не угол фигуры. Угол фигуры и поворот вместе дают 180°: поворот = 180° − угол фигуры.',
    'Обойдя замкнутую фигуру, спрайт смотрит туда же, куда в начале: сумма всех поворотов — 360°. У правильного многоугольника с $n$ сторонами каждый поворот равен $360 ÷ n$.',
    'У параллелограмма противоположные стороны равны и противоположные углы равны, а соседние углы в сумме дают 180°. Поэтому его рисуют циклом «répéter 2 fois»: сторона, поворот, другая сторона, другой поворот.'],
  gen(r, vi) {
    const w = scWho(r);
    if (vi === 0) {   /* complete the script of a parallelogram (a rectangle, a rhombus) from its figure */
      let T, a, b, al, up, prog, key, ref, S, atA, lenAt;
      for (let g = 0; g < 80; g++) {
        T = r.pick(['par', 'par', 'los', 'rect']); up = r() < 0.6;
        al = T === 'rect' ? 90 : r.pick([40, 45, 50, 60, 70, 80, 100, 110, 120, 130, 135, 140]);
        a = 10 * r.ri(4, 10); b = T === 'los' ? a : 10 * r.ri(3, 8); if (T !== 'los' && a === b) continue;
        lenAt = r() < 0.5 ? 0 : 1; atA = T !== 'rect' && r() < 0.5;
        const t = up ? 'turnL' : 'turnR', body = [SB.move(lenAt === 0 ? SB.q('c') : a), SB[t](SB.q('a')), SB.move(lenAt === 1 ? SB.q('c') : b), SB[t](SB.q('b'))];
        const x0 = -10 * Math.round((a + b * Math.cos(al * Math.PI / 180)) / 20), h = b * Math.sin(al * Math.PI / 180), y0 = (up ? -10 : 10) * Math.round(h / 20);
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.repeat(2, body), SB.pu()]);
        key = { a: al, b: 180 - al, c: lenAt === 0 ? a : b }; ref = scrFill(prog, key); S = scRun(ref);
        if (scOnStage(ref)) break;
      }
      const lab = scrBlankLab(prog), La = lab({ q: 'a' }), Lb = lab({ q: 'b' }), Lc = lab({ q: 'c' }), angB = 180 - al;
      const fig = scPolyFig(S, { segs: [[0, a + ' pas'], [1, b + ' pas']], ang: [atA ? [0, al + '°'] : [1, angB + '°']], start: true, above: !up });
      const nm = SC_QUAD[T];
      return { q: scL('Le lutin doit tracer ' + nm[0] + ' ci-dessous en partant du point A, orienté vers la droite. Par quelles valeurs faut-il remplacer ①, ② et ③ dans le script ?',
        'Спрайт должен нарисовать ' + nm[1] + ' ниже, начиная из точки A и глядя вправо. Какими числами нужно заменить ①, ② и ③ в скрипте?'),
        fig, ans: SCRF(prog, key, { what: ['draw'] }), run: ref, sol: [
          'Цикл «répéter 2 fois» за один повтор рисует две стороны и делает два поворота: сначала AB и BC, потом CD и DA. Так можно, потому что у ' + nm[2] + ' противоположные стороны равны и противоположные углы равны.',
          'Длины: первый «avancer» рисует AB = ' + a + ' шагов, второй — BC = ' + b + ' шагов, поэтому ' + Lc + ' = ' + key.c + '.',
          'В вершине B спрайт шёл вдоль AB, а дальше идёт вдоль BC. Он поворачивает не на угол ABC, а на угол, который дополняет его до 180°: на столько меняется направление движения.' + (atA ? ' Угол ABC найдём по рисунку: у ' + nm[2] + ' соседние углы в сумме дают 180°, поэтому ABC = 180° − ' + al + '° = ' + angB + '°.' : ''),
          ['Поворот в B:', '180-' + angB + '=' + al, '°'],
          'Значит, ' + La + ' = ' + al + '. В вершине C угол BCD равен углу A, то есть ' + al + '°, и поворот там 180° − ' + al + '° = ' + (180 - al) + '°: ' + Lb + ' = ' + (180 - al) + '.',
          'Проверка: за два повтора спрайт поворачивается на 2 × (' + al + '° + ' + (180 - al) + '°) = 360° — полный оборот, фигура замыкается.' + (T === 'rect' ? '' : ' Ловушка — поставить в ' + La + ' угол фигуры ' + angB + '°: стороны пойдут не туда.')] };
    }
    if (vi === 1) {   /* a regular polygon: the number of sides, the length of a side (from the perimeter or a scale), the turn */
      const n = r.pick([3, 4, 5, 6, 8]), mode = r.pick(['per', 'cm']);
      let side, det, detR, how;
      if (mode === 'per') { side = 10 * (n === 8 ? r.ri(3, 5) : r.ri(3, 8)); det = 'de périmètre ' + nf(n * side) + ' pas'; detR = 'с периметром ' + nf(n * side) + ' шагов'; how = ['Периметр — сумма ' + scNum(n, 'стороны', 'сторон', 'сторон') + ', а они равны:', n * side + '/' + n + '=' + side]; }
      else { const cm = n === 8 ? r.ri(2, 3) : r.ri(2, 5), k = r.pick([10, 20]); side = cm * k; det = 'de côté ' + cm + ' cm. On prend 1 cm pour ' + k + ' pas'; detR = 'со стороной ' + cm + ' см (1 см — ' + k + ' шагов)'; how = ['Сторона в шагах:', cm + '*' + k + '=' + side]; }
      const t = 360 / n, tr = r() < 0.5 ? 'turnL' : 'turnR', dy = 10 * Math.round(side * (n > 4 ? 1.1 : 0.5) / 10), y0 = tr === 'turnL' ? -dy : dy;
      const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-10 * Math.round(side / 20), y0), SB.point(90), SB.pd(), SB.repeat(SB.q('a'), [SB.move(SB.q('b')), SB[tr](SB.q('c'))]), SB.pu()]);
      const key = { a: n, b: side, c: t };
      return { q: scL(w.n + ' veut que le lutin trace ' + SC_POLY[n][0] + ' ' + det + '. Par quelles valeurs faut-il remplacer ①, ② et ③ dans le script ?',
        w.n + ' хочет, чтобы спрайт нарисовал ' + SC_POLY[n][1] + ' ' + detR + '. Какими числами нужно заменить ①, ② и ③ в скрипте?'),
        ans: SCRF(prog, key, { what: ['draw'] }), run: scrFill(prog, key), sol: [
          'У фигуры ' + scNum(n, 'сторона', 'стороны', 'сторон') + '. Один повтор цикла рисует одну сторону и делает один поворот, поэтому ① = ' + n + '.',
          how, 'Значит, ② = ' + side + '.',
          ['Обойдя фигуру, спрайт поворачивается в сумме на 360°, и все повороты одинаковые:', '360/' + n + '=' + t, '°'],
          '③ = ' + t + '. ' + (n === 4 ? 'У квадрата угол фигуры и поворот совпадают (оба 90°), но у других многоугольников — нет.' : 'Ловушка: угол самой фигуры — ' + (180 - t) + '°, а спрайт поворачивает на 180° − ' + (180 - t) + '° = ' + t + '°.')] };
    }
    if (vi === 2) {   /* which drawing: k sides, a turn of t degrees */
      let k, t, L0, tr, prog, S, ws, x0, y0;
      const mk = (kk, tt, dd) => SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.repeat(kk, [SB.move(L0), SB[dd](tt)]), SB.pu()]);
      for (let g = 0; g < 80; g++) {
        k = r.pick([3, 4, 5, 6]); t = r.pick([45, 60, 72, 90, 120].filter(x => x * k >= 180)); L0 = k <= 4 ? 60 : 50; tr = r() < 0.5 ? 'turnL' : 'turnR';
        x0 = -30; y0 = tr === 'turnL' ? -70 : 70;
        prog = mk(k, t, tr); S = scRun(prog);
        const other = tr === 'turnL' ? 'turnR' : 'turnL';
        const trap = { S: scRun(mk(k, 180 - t, tr)), t: 'поворот на 180° − ' + t + '° = ' + (180 - t) + '°: так получится, если поворачивать на угол между отрезками, а не на угол поворота' };
        const more = [45, 60, 72, 90, 120].filter(x => x !== t && x !== 180 - t).map(x => ({ S: scRun(mk(k, x, tr)), t: 'это рисунок для поворота на ' + x + '°: угол между соседними отрезками там ' + (180 - x) + '°' }))
          .concat([{ S: scRun(mk(k, t, other)), t: '↺ и ↻ перепутаны: рисунок зеркальный' }]);
        ws = scPick(S, [trap].concat(r.sh(more)), 3);
        if (ws.length === 3 && scOnStage(prog) && ws.every(x => x.S.lines.every(l => Math.abs(l[0]) <= 225 && Math.abs(l[2]) <= 225 && Math.abs(l[1]) <= 165 && Math.abs(l[3]) <= 165))) break;
      }
      const c = r.ri(0, 3), list = ws.map(x => x.S); list.splice(c, 0, S); const Lt = i => 'ABCD'[i];
      const tot = k * t, sh = tot === 360 ? 'ровно полный оборот: фигура замыкается — это ' + SC_POLY[k][1] + '.'
        : tot % 360 === 0 ? 'это ' + tot / 360 + ' полных оборота: спрайт проходит по фигуре несколько раз.'
          : tot < 360 ? 'меньше полного оборота: фигура не замыкается — это ' + scNum(k, 'сторона', 'стороны', 'сторон') + (360 % t === 0 ? ' правильного многоугольника с ' + 360 / t + ' сторонами' : ' ломаной с равными углами') + '.'
            : 'больше полного оборота: последние отрезки заходят на начало фигуры.';
      return { q: scL(w.n + ' exécute le script ci-dessous. Le point indique le départ du lutin. Lequel des dessins A, B, C et D le lutin trace-t-il ?', w.n + ' запускает скрипт ниже. Точка — место старта спрайта. Какой из рисунков A, B, C, D нарисует спрайт?'),
        fig: scrFig(prog) + scrDrawings(list, { start: [x0, y0], ch: 140 }), ans: MQF(['A', 'B', 'C', 'D'].map(x => scL('Dessin ' + x, 'Рисунок ' + x)), c), run: prog, sol: [
          'Цикл рисует ' + scNum(k, 'отрезок', 'отрезка', 'отрезков') + ' по ' + L0 + ' шагов; после каждого спрайт поворачивает на ' + t + '° ' + scTurnHow(tr) + '. Угол между соседними отрезками на рисунке — 180° − ' + t + '° = ' + (180 - t) + '°.',
          'Всего спрайт поворачивается на ' + k + ' × ' + t + '° = ' + tot + '° — ' + sh,
          'Это рисунок ' + Lt(c) + '.',
          'Почему не другие: ' + ws.map(x => Lt(list.indexOf(x.S)) + ' — ' + x.t).join('; ') + '.'] };
    }
    if (vi === 3) {   /* angles of a regular polygon, the perimeter from a script */
      const T = r.ri(0, 3);
      if (T === 0 || T === 1) {
        const t = r.pick([120, 90, 72, 60, 45, 40, 36, 30, 24, 20]), n = 360 / t;
        if (T === 0) return { q: scL('Pour tracer un polygone régulier, le lutin avance, puis tourne de ' + t + ' degrés à chaque sommet. Combien de côtés ce polygone a-t-il ?', 'Чтобы нарисовать правильный многоугольник, спрайт в каждой вершине поворачивает на ' + t + '°. Сколько сторон у этого многоугольника?'),
          ans: N(n), sol: ['Обойдя многоугольник, спрайт снова смотрит в исходном направлении: в сумме он повернулся на полный оборот, 360°.', ['Все повороты одинаковые, по одному в каждой вершине:', '360/' + t + '=' + n], 'У многоугольника ' + scNum(n, 'вершина', 'вершины', 'вершин') + ', то есть ' + scNum(n, 'сторона', 'стороны', 'сторон') + '.'] };
        return { q: scL('Pour tracer un polygone régulier, le lutin avance, puis tourne de ' + t + ' degrés à chaque sommet. Quelle est la mesure, en degrés, de chaque angle de ce polygone ?', 'Чтобы нарисовать правильный многоугольник, спрайт в каждой вершине поворачивает на ' + t + '°. Чему равен (в градусах) каждый угол этого многоугольника?'),
          ans: N(180 - t, { unit: '°' }), sol: ['Поворот спрайта — угол, на который меняется направление движения. Продолжение стороны, вдоль которой шёл спрайт, и следующая сторона образуют угол поворота; вместе с углом многоугольника он даёт развёрнутый угол, 180°.', ['', '180-' + t + '=' + (180 - t), '°'], t === 90 ? 'У квадрата угол фигуры и поворот совпадают — это исключение.' : 'Ловушка: ' + t + '° — это поворот, а не угол фигуры.'] };
      }
      if (T === 2) {
        const A = r.pick([60, 90, 108, 120, 135, 140, 144, 150]), t = 180 - A;
        return { q: scL('Chaque angle d\'un polygone régulier mesure ' + A + ' degrés. De combien de degrés le lutin doit-il tourner à chaque sommet pour tracer ce polygone ?', 'Каждый угол правильного многоугольника равен ' + A + '°. На сколько градусов спрайт должен поворачивать в каждой вершине, чтобы нарисовать его?'),
          ans: N(t, { unit: '°' }), sol: ['Спрайт идёт вдоль стороны; в вершине он поворачивает так, чтобы пойти вдоль следующей стороны. Угол поворота и угол фигуры вместе дают 180°.', ['', '180-' + A + '=' + t, '°'], 'Проверка: при повороте на ' + t + '° спрайт сделает полный оборот за ' + scNum(360 / t, 'поворот', 'поворота', 'поворотов') + ' — у многоугольника ' + scNum(360 / t, 'сторона', 'стороны', 'сторон') + '.'] };
      }
      const n = r.pick([3, 4, 5, 6, 8, 9, 10, 12]), L0 = 10 * (n >= 8 ? r.ri(2, 4) : r.ri(3, 8)), tr = r() < 0.5 ? 'turnL' : 'turnR';
      const prog = SB.prog([SB.flag(), SB.clear(), SB.pd(), SB.repeat(n, [SB.move(L0), SB[tr](360 / n)]), SB.pu()]), S = scRun(prog);
      return { q: scL('Le script ci-dessous trace un polygone régulier. Quel est le périmètre de ce polygone, en pas ?', 'Скрипт ниже рисует правильный многоугольник. Каков его периметр (в шагах)?'),
        fig: scrFig(prog), ans: N(scrSnap(scLen(S))), run: prog, sol: ['«répéter ' + n + ' fois»: каждый повтор рисует одну сторону длиной ' + L0 + ' шагов и поворачивает на ' + nf(360 / n) + '°. Всего ' + scNum(n, 'сторона', 'стороны', 'сторон') + ' (проверка: ' + n + ' × ' + nf(360 / n) + '° = 360°, фигура замыкается).', ['Периметр — сумма длин сторон:', n + '*' + L0 + '=' + n * L0]] };
    }
    /* vi 4: build the script of a figure in the editor */
    const poly = r() < 0.45; let ref, S, fig, nameF, nameR, x0, y0, up, how;
    if (poly) {
      const n = r.pick([3, 5, 6, 8]), side = n === 8 ? 40 : n === 6 ? 50 : 60; up = r() < 0.6;
      x0 = -10 * Math.round(side / 20); y0 = up ? -60 : 60;
      ref = SB.prog([SB.flag(), SB.pd(), SB.repeat(n, [SB.move(side), up ? SB.turnL(360 / n) : SB.turnR(360 / n)])]); S = scRun(ref, { x: x0, y: y0, d: 90 });
      fig = scPolyFig(S, { segs: [[0, side + ' pas']], start: true, above: !up, noNames: true });
      nameF = SC_POLY[n][0] + ' de côté ' + side + ' pas'; nameR = SC_POLY[n][1] + ' со стороной ' + side + ' шагов';
      how = 'Правильный многоугольник с ' + n + ' сторонами: «répéter ' + n + ' fois» { «avancer de ' + side + ' pas», ' + scTurnRu(up ? 'turnL' : 'turnR', 360 / n) + ' } — поворот 360° ÷ ' + n + ' = ' + 360 / n + '°. Фигура лежит ' + (up ? 'выше стартовой стороны, поэтому поворачиваем ↺ (против часовой стрелки).' : 'ниже стартовой стороны, поэтому поворачиваем ↻ (по часовой стрелке).');
    } else {
      const T = r.pick(['par', 'los', 'rect']), al = T === 'rect' ? 90 : r.pick([60, 120, 45, 135, 70, 110]), a = 10 * r.ri(5, 9), b = T === 'los' ? a : 10 * r.ri(3, 5); up = r() < 0.6;
      x0 = -10 * Math.round((a + b * Math.cos(al * Math.PI / 180)) / 20); y0 = (up ? -10 : 10) * Math.round(b * Math.sin(al * Math.PI / 180) / 20);
      ref = SB.prog([SB.flag(), SB.pd(), SB.repeat(2, scQuad(a, b, al, up))]); S = scRun(ref, { x: x0, y: y0, d: 90 });
      fig = scPolyFig(S, { segs: [[0, a + ' pas'], [1, b + ' pas']], ang: [[0, al + '°']], start: true, above: !up });
      nameF = SC_QUAD[T][0]; nameR = SC_QUAD[T][1];
      const t = up ? 'turnL' : 'turnR';
      how = 'У ' + SC_QUAD[T][2] + ' противоположные стороны равны, поэтому достаточно «répéter 2 fois» { «avancer de ' + a + ' pas», ' + scTurnRu(t, al) + ', «avancer de ' + b + ' pas», ' + scTurnRu(t, 180 - al) + ' }. '
        + (T === 'rect' ? 'Все повороты по 90°.' : 'Поворот в B — 180° минус угол ABC; угол ABC = 180° − ' + al + '° = ' + (180 - al) + '°, поэтому поворот ' + al + '°. В C — 180° − ' + al + '° = ' + (180 - al) + '°.')
        + ' Фигура лежит ' + (up ? 'выше AB — поворачиваем ↺.' : 'ниже AB — поворачиваем ↻.');
    }
    return { q: scL('Le lutin est au point A, orienté vers la droite, et le stylo est relevé. Construire un script qui trace ' + nameF + ' ci-dessous en partant de A.', 'Спрайт стоит в точке A, смотрит вправо, перо поднято. Собери скрипт, который нарисует ' + nameR + ' ниже, начиная из A.'),
      fig, ans: SCRB(SB.prog([SB.flag()]), ref, { pal: ['flag', 'pd', 'pu', 'move', 'turnL', 'turnR', 'repeat'], start: { x: x0, y: y0, d: 90 } }), sol: [
        'Сначала «stylo en position d\'écriture» — иначе спрайт ничего не нарисует.', how,
        'Запусти скрипт: если рисунок совпал с образцом, задание решено. Засчитывается любой скрипт, который рисует ту же фигуру.'] };
  } });

/* =====================================================================================================
   al.frises — a motif (a block of «Mes blocs») repeated: gaps, lengths, counts, rosaces
   ===================================================================================================== */
/* motifs: a block without parameters that draws a figure above its bottom side and brings the sprite back to its start, heading the same way;
   c — the bottom side (the step for two motifs to touch), n — sides, ros — motifs in a rosace */
const SC_MOT = {
  triangle: { n: 3, ros: 6, body: c => [SB.pd(), SB.repeat(3, [SB.move(c), SB.turnL(120)]), SB.pu()], fr: c => 'un triangle équilatéral de côté ' + c + ' pas', ru: c => 'равносторонний треугольник со стороной ' + c + ' шагов' },
  'carré': { n: 4, ros: 4, body: c => [SB.pd(), SB.repeat(4, [SB.move(c), SB.turnL(90)]), SB.pu()], fr: c => 'un carré de côté ' + c + ' pas', ru: c => 'квадрат со стороной ' + c + ' шагов' },
  losange: { n: 4, ros: 6, body: c => [SB.pd(), SB.repeat(2, [SB.move(c), SB.turnL(60), SB.move(c), SB.turnL(120)]), SB.pu()], fr: c => 'un losange de côté ' + c + ' pas', ru: c => 'ромб со стороной ' + c + ' шагов и углом 60°' }
};
const scMotDef = (m, c) => SB.def(m, [], SC_MOT[m].body(c));
/* a frieze: the main script repeats n times: the motif, then what comes after it */
const scFrieze = (m, c, x0, y0, n, after) => SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.repeat(n, [SB.call(m)].concat(after))], [scMotDef(m, c)]);
/* the families of friezes (what comes after the motif) and what they look like; c — the bottom side of the motif */
const SC_FAM = {
  touch: { a: (c, n) => [SB.move(c)], ru: (c, n) => '«avancer de ' + c + ' pas» — ровно нижняя сторона мотива: соседние мотивы касаются' },
  gap: { a: (c, n) => [SB.move(c + 20)], ru: (c, n) => '«avancer de ' + (c + 20) + ' pas» — больше нижней стороны мотива (' + c + '): между мотивами промежутки по 20 шагов' },
  over: { a: (c, n) => [SB.move(c / 2)], ru: (c, n) => '«avancer de ' + fx(c / 2) + ' pas» — меньше нижней стороны мотива (' + c + '): мотивы налезают друг на друга' },
  rosace: { a: (c, n) => [SB.turnL(360 / n)], ru: (c, n) => '«tourner ↺ de ' + fx(360 / n) + ' degrés» вместо сдвига: мотивы расходятся вокруг одной точки' },
  stairs: { a: (c, n) => [SB.move(c), SB.chy(c / 2)], ru: (c, n) => '«avancer de ' + c + ' pas» и «ajouter ' + fx(c / 2) + ' à y»: каждый следующий мотив правее и выше — лесенка' }
};

topic({ id: 'al.frises', ch: 'al', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Фризы: мотив повторяется', fr: 'Frises : un motif répété',
  hints: [
    'Свой блок («définir carré») — кусок скрипта с именем: там, где в главном скрипте стоит «carré», выполняются все блоки определения. Обычно мотив рисуется и возвращает спрайт в начальную точку, глядя туда же.',
    'Между мотивами спрайт сдвигается на «avancer de d pas». Если d равно нижней стороне мотива — мотивы касаются, больше — между ними промежуток, меньше — налезают. Если вместо сдвига поворот — мотивы расходятся вокруг точки (розетка).',
    'Вложенные циклы: внутренний цикл выполняется целиком при каждом повторе внешнего, поэтому числа повторов перемножаются.'],
  gen(r, vi) {
    const w = scWho(r);
    if (vi === 0) {   /* the gap, the length of the frieze, the abscissa at the end */
      const T = r.ri(0, 2), m = r.pick(['triangle', 'carré']), c = 10 * r.ri(2, 5), gap = 10 * r.ri(1, 4), step = c + gap, n = r.ri(3, 5);
      const x0 = -10 * Math.round(((n - 1) * step + c) / 20), y0 = 10 * r.ri(-6, 2);
      const prog = scFrieze(m, c, x0, y0, n, [SB.move(step)]), S = scRun(prog);
      const xs = S.lines.flatMap(l => [l[0], l[2]]), len = scrSnap(Math.max(...xs) - Math.min(...xs));
      const what = 'Блок «' + m + '» рисует ' + SC_MOT[m].ru(c) + ' (над нижней стороной, вправо от точки старта) и возвращает спрайт в начальную точку, глядя вправо.';
      if (T === 0) return { q: scL('On exécute le programme ci-dessous : le bloc « ' + m + ' » trace ' + SC_MOT[m].fr(c) + '. Quelle est la distance d, en pas, entre deux motifs voisins de la frise ?',
        'Запускают программу ниже: блок «' + m + '» рисует ' + SC_MOT[m].ru(c) + '. Каково расстояние d (в шагах) между двумя соседними мотивами фриза?'),
        fig: scrFig(prog) + scFigure({ lines: S.lines, dims: [[x0 + c, y0 - 14, x0 + step, y0 - 14, 'd']], h: 120 }), ans: N(gap), run: prog, sol: [
          what,
          'После каждого мотива спрайт с поднятым пером проходит ' + step + ' шагов вправо — там начинается следующий мотив. Значит, начала соседних мотивов отстоят на ' + step + ' шагов.',
          ['Из них ' + c + ' шагов занимает нижняя сторона мотива, остальное — промежуток:', step + '-' + c + '=' + gap]] };
      if (T === 1) return { q: scL('On exécute le programme ci-dessous : le bloc « ' + m + ' » trace ' + SC_MOT[m].fr(c) + '. Quelle est la longueur de la frise obtenue, en pas, du point le plus à gauche au point le plus à droite ?',
        'Запускают программу ниже: блок «' + m + '» рисует ' + SC_MOT[m].ru(c) + '. Какова длина фриза (в шагах) — от самой левой точки до самой правой?'),
        fig: scrFig(prog), ans: N(len), run: prog, sol: [
          what,
          'Мотив рисуется ' + scNum(n, 'раз', 'раза', 'раз') + '; каждый следующий начинается на ' + step + ' шагов правее предыдущего. От начала первого мотива до начала последнего: ' + (n - 1) + ' × ' + step + ' = ' + (n - 1) * step + ' шагов.',
          ['Добавляем нижнюю сторону последнего мотива:', (n - 1) + '*' + step + '+' + c + '=' + len],
          'Ловушка: ' + n + ' × ' + step + ' = ' + n * step + ' — это путь спрайта вместе с последним сдвигом после последнего мотива, а не длина рисунка.'] };
      return { q: scL(w.n + ' exécute le programme ci-dessous. Quelle est l\'abscisse du lutin à la fin du programme ?', w.n + ' запускает программу ниже. Какой будет абсцисса спрайта в конце программы?'),
        fig: scrFig(prog), ans: N(S.x), run: prog, sol: [
          what + ' Поэтому блок «' + m + '» не меняет положение спрайта.',
          'Сдвигает спрайт только «avancer de ' + step + ' pas» после каждого мотива: ' + scNum(n, 'раз', 'раза', 'раз') + ' по ' + step + ' шагов вправо.',
          ['', 'x=' + np(x0) + '+' + n + '*' + step + '=' + S.x]] };
    }
    if (vi === 1) {   /* counts with nested loops */
      let m, c, gap, p, q, step, h, x0, y0, prog;
      for (let g = 0; g < 40; g++) {
        m = r.pick(['triangle', 'carré']); c = 10 * r.ri(2, 3); gap = 10 * r.ri(1, 2); p = r.ri(2, 3); q = r.ri(3, 5); step = c + gap; h = c + 10 * r.ri(2, 3);
        x0 = -10 * Math.round((q * step) / 20); y0 = -10 * Math.round(((p - 1) * h) / 20) - 10;
        prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.repeat(p, [SB.repeat(q, [SB.call(m), SB.move(step)]), SB.setx(x0), SB.chy(h)])], [scMotDef(m, c)]);
        if (scOnStage(prog)) break;
      }
      const cnt = scrCopy(prog); cnt.d[0].b.push(SB.change('n', 1));
      const S = scRun(cnt), nb = S.vars.n, segs = scRun(prog).lines.length;
      const T = r.ri(0, 2), sides = SC_MOT[m].n;
      const Q = [['Combien de fois le bloc « ' + m + ' » est-il exécuté ?', 'Сколько раз выполняется блок «' + m + '»?', nb],
        ['Combien de segments le lutin trace-t-il en tout ?', 'Сколько всего отрезков нарисует спрайт?', segs],
        ['Combien de fois l\'instruction « ajouter ' + h + ' à y » est-elle exécutée ?', 'Сколько раз выполняется блок «ajouter ' + h + ' à y»?', p]][T];
      return { q: scL(w.n + ' exécute le programme ci-dessous. ' + Q[0], w.n + ' запускает программу ниже. ' + Q[1]), fig: scrFig(prog), ans: N(Q[2]), run: prog, sol: [
        'Внутренний цикл «répéter ' + q + ' fois» рисует ряд из ' + scNum(q, 'мотива', 'мотивов', 'мотивов') + '. После ряда спрайт возвращается к левому краю («mettre x à ' + x0 + '») и поднимается («ajouter ' + h + ' à y»).',
        'Внешний цикл «répéter ' + p + ' fois» повторяет всё это ' + scNum(p, 'раз', 'раза', 'раз') + ': получается ' + scNum(p, 'ряд', 'ряда', 'рядов') + '.',
        T === 0 ? ['Блок выполняется при каждом повторе внутреннего цикла, а внутренний цикл — при каждом повторе внешнего:', p + '*' + q + '=' + nb]
          : T === 1 ? ['Мотивов ' + p + ' × ' + q + ' = ' + p * q + ', в каждом ' + scNum(sides, 'отрезок', 'отрезка', 'отрезков') + ':', p + '*' + q + '*' + sides + '=' + segs]
            : '«ajouter ' + h + ' à y» стоит во внешнем цикле, но не во внутреннем: он выполняется один раз за каждый повтор внешнего цикла — ' + scNum(p, 'раз', 'раза', 'раз') + '.'] };
    }
    if (vi === 2) {   /* which frieze */
      let m, c, fam, prog, S, ws;
      const nOf = f => (f === 'rosace' ? SC_MOT[m].ros : 4);
      const mk = f => scFrieze(m, c, f === 'rosace' ? 0 : -90, f === 'stairs' ? -60 : f === 'rosace' ? 0 : -20, nOf(f), SC_FAM[f].a(c, nOf(f)));
      for (let g = 0; g < 60; g++) {
        m = r.pick(['triangle', 'carré', 'losange']); c = 30; fam = r.pick(Object.keys(SC_FAM));
        prog = mk(fam); S = scRun(prog);
        ws = scPick(S, r.sh(Object.keys(SC_FAM).filter(f => f !== fam)).map(f => ({ S: scRun(mk(f)), t: SC_FAM[f].ru(c, nOf(f)) })), 3);
        if (ws.length === 3 && scOnStage(prog)) break;
      }
      const cc = r.ri(0, 3), list = ws.map(x => x.S); list.splice(cc, 0, S); const Lt = i => 'ABCD'[i];
      return { q: scL(w.n + ' exécute le programme ci-dessous. Lequel des dessins A, B, C et D obtient-on ?', w.n + ' запускает программу ниже. Какой из рисунков A, B, C, D получится?'),
        fig: scrFig(prog) + scrDrawings(list, { ch: 130 }), ans: MQF(['A', 'B', 'C', 'D'].map(x => scL('Dessin ' + x, 'Рисунок ' + x)), cc), run: prog, sol: [
          'Блок «' + m + '» рисует ' + SC_MOT[m].ru(c) + ' и возвращает спрайт в начало мотива, глядя туда же.',
          'В цикле после мотива: ' + SC_FAM[fam].ru(c, nOf(fam)) + '. Это рисунок ' + Lt(cc) + '.',
          'Остальные рисунки получаются из других скриптов: ' + ws.map(x => Lt(list.indexOf(x.S)) + ' — ' + x.t).join('; ') + '.'] };
    }
    if (vi === 3) {   /* complete the script from the figure on squared paper */
      const T = r.ri(0, 2), a = 10 * r.ri(2, 4), hh = 10 * r.ri(1, 3);
      let k = r.ri(3, 6), body, key, per, y0 = -20, el, elR;
      if (T === 0) {   /* créneaux: which turn */
        const b = a + 10 * r.ri(-1, 1) || 20;
        body = [SB.move(a), SB.turnL(90), SB.move(hh), SB.turnR(90), SB.move(b), { q: 'b', t: 'b', opts: r.sh([SB.turnR(90), SB.turnL(90), SB.point(90)]) }, SB.move(hh), SB.turnL(90)];
        key = { a: k, b: body[5].opts.findIndex(o => o.o === 'turnR') }; per = a + b; el = 'зубец'; elR = 'вправо ' + a + ', вверх ' + hh + ', вправо ' + b + ', вниз ' + hh;
      } else if (T === 1) {   /* marches: the width */
        body = [SB.move(SB.q('b')), SB.turnL(90), SB.move(hh), SB.turnR(90)]; key = { a: k, b: a }; per = a; el = 'ступенька'; elR = 'вправо ' + a + ', вверх ' + hh;
        y0 = -10 * Math.round(k * hh / 20);
      } else {   /* créneaux: the top */
        const b = a === 20 ? 30 : a - 10;
        body = [SB.move(a), SB.turnL(90), SB.move(hh), SB.turnR(90), SB.move(SB.q('b')), SB.turnR(90), SB.move(hh), SB.turnL(90)]; key = { a: k, b }; per = a + b; el = 'зубец'; elR = 'вправо ' + a + ', вверх ' + hh + ', вправо ' + b + ', вниз ' + hh;
      }
      if (k * per > 280) { k = Math.max(3, Math.floor(280 / per)); key.a = k; if (T === 1) y0 = -10 * Math.round(k * hh / 20); }   /* squares big enough to count */
      const x0 = -10 * Math.round(k * per / 20);
      const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.repeat(SB.q('a'), body), SB.pu()]), ref = scrFill(prog, key), S = scRun(ref);
      const cnt = el === 'зубец' ? scPl(k, 'зубец', 'зубца', 'зубцов') : scPl(k, 'ступенька', 'ступеньки', 'ступенек');
      return { q: scL((T === 0 ? 'Par quelle valeur faut-il remplacer ① et quelle instruction faut-il placer en ②' : 'Par quelles valeurs faut-il remplacer ① et ②') + ' pour que le lutin trace la figure ci-dessous ? Un carreau représente 10 pas et le point indique le départ du lutin.',
        (T === 0 ? 'Каким числом нужно заменить ① и какой блок поставить вместо ②' : 'Какими числами нужно заменить ① и ②') + ', чтобы спрайт нарисовал фигуру ниже? Одна клетка — 10 шагов, точка — место старта спрайта.'),
        fig: scrDrawing(S, { grid: 10, start: [x0, y0], h: 150 }), ans: SCRF(prog, key, { what: ['draw'] }), run: ref, sol: [
          'Один повтор цикла рисует ' + (el === 'зубец' ? 'один зубец' : 'одну ступеньку') + ': ' + elR + ' (в шагах; одна клетка — 10 шагов).',
          'На рисунке ' + k + ' ' + cnt + ', поэтому ① = ' + k + '.',
          T === 0 ? 'Перед ② спрайт прошёл верх зубца вправо, а дальше должен пойти вниз: нужна четверть оборота по часовой стрелке — «tourner ↻ de 90 degrés». С ↺ он пошёл бы вверх, а после «s\'orienter à 90» продолжал бы смотреть вправо.'
            : T === 1 ? 'Ширина ступеньки по клеткам — ' + scNum(a / 10, 'клетка', 'клетки', 'клеток') + ' по 10 шагов, поэтому ② = ' + a + '.'
              : 'Верх зубца по клеткам — ' + scNum(key.b / 10, 'клетка', 'клетки', 'клеток') + ' по 10 шагов, поэтому ② = ' + key.b + '. Не путай с нижним отрезком между зубцами: он ' + a + ' шагов и уже стоит в скрипте.'] };
    }
    /* vi 4: the main script, with a motif block given */
    const m = r.pick(['triangle', 'carré', 'losange']), c = m === 'losange' ? 10 * r.ri(3, 4) : 10 * r.ri(3, 5), fam = r.pick(['gap', 'gap', 'touch', 'rosace']);
    const n = fam === 'rosace' ? SC_MOT[m].ros : r.ri(3, 4), gap = 10 * r.ri(2, 3), step = c + (fam === 'gap' ? gap : 0);
    const x0 = fam === 'rosace' ? 0 : -10 * Math.round(((n - 1) * step + c) / 20), y0 = fam === 'rosace' ? 0 : -20;
    const ref = SB.prog([SB.flag(), SB.repeat(n, [SB.call(m), fam === 'rosace' ? SB.turnL(360 / n) : SB.move(step)])], [scMotDef(m, c)]), S = scRun(ref, { x: x0, y: y0, d: 90 });
    const tf = fam === 'rosace' ? n + ' motifs « ' + m + ' » autour du point de départ' : n + ' motifs « ' + m + ' » alignés' + (fam === 'gap' ? ', séparés de ' + gap + ' pas' : ', qui se touchent');
    const tr = fam === 'rosace' ? scNum(n, 'мотив', 'мотива', 'мотивов') + ' «' + m + '» вокруг точки старта' : scNum(n, 'мотив', 'мотива', 'мотивов') + ' «' + m + '» в ряд' + (fam === 'gap' ? ', между соседними — ' + gap + ' шагов' : ', вплотную друг к другу');
    return { q: scL('Le bloc « ' + m + ' » est déjà défini : il trace ' + SC_MOT[m].fr(c) + ' et ramène le lutin à son point de départ, orienté comme au début. Le lutin est au point de départ, orienté vers la droite. Construire le script principal qui trace la figure ci-dessous : ' + tf + '.',
      'Блок «' + m + '» уже определён: он рисует ' + SC_MOT[m].ru(c) + ' и возвращает спрайт в начальную точку, глядя туда же. Спрайт стоит в точке старта и смотрит вправо. Собери главный скрипт, который нарисует фигуру ниже: ' + tr + '.'),
      fig: scFigure({ lines: S.lines, start: [x0, y0], startLab: false, h: fam === 'rosace' ? 200 : 130, dims: fam === 'gap' ? [[x0 + c, y0 - 14, x0 + step, y0 - 14, gap + ' pas']] : [] }),
      ans: SCRB(SB.prog([SB.flag()], [scMotDef(m, c)]), ref, { pal: ['flag', 'repeat', 'move', 'turnL', 'turnR'], start: { x: x0, y: y0, d: 90 } }), sol: [
        'Главный скрипт: «répéter ' + n + ' fois» { «' + m + '», ' + (fam === 'rosace' ? '«tourner ↺ de ' + fx(360 / n) + ' degrés»' : '«avancer de ' + step + ' pas»') + ' }. Блок «' + m + '» — в разделе «Mes blocs».',
        fam === 'rosace' ? 'После каждого мотива спрайт поворачивается: ' + scNum(n, 'мотив', 'мотива', 'мотивов') + ' делят полный оборот поровну, 360° ÷ ' + n + ' = ' + nf(360 / n) + '°.'
          : 'После мотива спрайт сдвигается к началу следующего: нижняя сторона мотива — ' + c + ' шагов' + (fam === 'gap' ? ', плюс промежуток ' + gap + ': ' + c + ' + ' + gap + ' = ' + step + '.' : ', и мотивы касаются.'),
        'Засчитывается любой скрипт, который рисует ту же фигуру.'] };
  } });
