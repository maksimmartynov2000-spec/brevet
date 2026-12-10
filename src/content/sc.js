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
const scLen = S => Math.round(S.lines.reduce((s, l) => s + Math.hypot(l[2] - l[0], l[3] - l[1]), 0) * 1e6) / 1e6;   /* rounded: the engine keeps positions to 1e-9, a sum of 12 sides can be 360,000000003 */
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
  /* a length written under the first side, next to the arrow of the start: room for it below the arrow */
  const startSeg = o.start && (o.segs || []).some(g => Math.abs(g[0] - o.start[0]) < 1e-6 && Math.abs(g[1] - o.start[1]) < 1e-6), padV = startSeg ? Math.max(pad, 46) : pad;
  (o.lines || []).forEach(l => P.push([l[0], l[1]], [l[2], l[3]]));
  (o.dims || []).forEach(l => P.push([l[0], l[1]], [l[2], l[3]]));
  if (o.start) P.push(o.start);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 - x0 < 20) { x0 -= 10; x1 += 10; } if (y1 - y0 < 20) { y0 -= 10; y1 += 10; }
  const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * padV) / (y1 - y0), o.kmax || 2.5);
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
    const dl = Math.min(64, Math.max(R + 15, 17 / Math.sin(Math.abs(d) / 2)));   /* a narrow angle: the text further from the vertex, off both sides */
    s += scTx(X(vx) + dl * Math.cos(m), Y(vy) - dl * Math.sin(m) + 5, t, 'ftx', 'middle');
  });
  (o.lines || []).forEach(l => { s += scLn(X(l[0]), Y(l[1]), X(l[2]), Y(l[3]), 'fl'); });
  (o.segs || []).forEach(([ax, ay, bx, by, t]) => {
    const mx = (X(ax) + X(bx)) / 2, my = (Y(ay) + Y(by)) / 2, dx = X(bx) - X(ax), dy = Y(by) - Y(ay), n = Math.hypot(dx, dy) || 1;
    let nx = -dy / n, ny = dx / n; const c = o.c ? [X(o.c[0]), Y(o.c[1])] : [W / 2, H / 2];
    if ((mx - c[0]) * nx + (my - c[1]) * ny < 0) { nx = -nx; ny = -ny; }   /* the side away from the centre */
    const first = o.start && Math.abs(ax - o.start[0]) < 1e-6 && Math.abs(ay - o.start[1]) < 1e-6, off = first && Math.abs(ny) > 0.9 && mx - X(ax) < 64 ? 30 : 12;   /* not on the arrow of the start */
    s += scTx(mx + off * nx, my + off * ny + 5, t, 'ftx', Math.abs(nx) > 0.35 ? (nx > 0 ? 'start' : 'end') : 'middle');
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
      let d0, bs;
      for (let g = 0; g < 50; g++) {   /* the moves keep the sprite on the stage */
        d0 = r.pick([90, 90, 0, 180, -90]); bs = [SB.flag(), SB.point(d0)]; const nT = r.ri(3, 4);
        for (let i = 0; i < nT; i++) {
          if (r() < 0.5) bs.push(SB.move(10 * r.ri(3, 10)));
          const loop = i === nT - 1 && r() < 0.5, t = r() < 0.5 ? 'turnR' : 'turnL', a = loop ? 90 : r.pick([90, 90, 180]);
          bs.push(loop ? SB.repeat(r.pick([2, 3, 5, 6, 7]), [SB[t](a)]) : SB[t](a));
        }
        if (scOnStage(SB.prog(bs))) break;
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
      for (let g = 0; g < 40; g++) {   /* the same kind of script, on the stage */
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
      if (scOnStage(prog)) break;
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
        target = scRun(full); if (!scOnStage(full)) continue;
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
        ans: SCRF(prog, key, { what: ['draw', 'pos'] }), run: scrFill(prog, key), sol: [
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
      fig = scPolyFig(S, { segs: [[0, side + ' pas']], start: true, above: !up, names: 'A' });   /* only the start A: the statement names it */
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
      const T = r.ri(0, 2); let m, c, gap, step, n, x0, y0, prog;
      for (let g = 0; g < 40; g++) {   /* the last move too stays on the stage */
        m = r.pick(['triangle', 'carré']); c = 10 * r.ri(2, 5); gap = 10 * r.ri(1, 4); step = c + gap; n = r.ri(3, 5);
        x0 = -10 * Math.round(((n - 1) * step + c) / 20); y0 = 10 * r.ri(-6, 2);
        prog = scFrieze(m, c, x0, y0, n, [SB.move(step)]); if (scOnStage(prog)) break;
      }
      const S = scRun(prog);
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

/* =====================================================================================================
   al.variables — «mettre … à», «ajouter … à», «demander … et attendre», «réponse», «dire»
   ===================================================================================================== */
/* a reporter as the script shows it, in one line of text: réponse + 3, (côté * 2) - 1 */
function scRep(a, inner) {
  if (a == null) return '';
  if (typeof a !== 'object') return scrStr(a);
  if (a.v != null) return a.v;
  if (a.p != null) return a.p;
  if (a.o === 'answer') return 'réponse';
  const sym = { add: '+', sub: '-', mul: '*', div: '/', gt: '>', lt: '<', eq: '=', mod: 'modulo', and: 'et', or: 'ou' }[a.o];
  if (sym) { const t = scRep(a.a[0], true) + ' ' + sym + ' ' + scRep(a.a[1], true); return inner ? '(' + t + ')' : t; }
  if (a.o === 'not') return 'non ' + scRep(a.a[0], true);
  const t = SCR_OPS[a.o] ? SCR_OPS[a.o].l.replace(/%(\d)/g, (_, i) => scRep((a.a || [])[i - 1], true)) : '';
  return inner ? '(' + t + ')' : t;
}
/* a block in one line of text, as it reads in the script: mettre résultat à réponse + 3 */
const scBlk = b => (b.o === 'call' ? b.n : String(SCR_OPS[b.o].l).replace('%F', 'drapeau').replace(/%(\d)/g, (_, i) => scRep((b.a || [])[i - 1])));
/* the same expression with the values put in, for a calculation in words: (4 + 3) × 2 */
function scArith(a, S, ctx) {
  const num = x => (x < 0 ? '(' + nf(x) + ')' : nf(x));
  if (a == null) return '';
  if (typeof a !== 'object') return num(scrNum(a));
  if (a.v != null) return num(scrNum(S.vars[a.v]));
  if (a.o === 'answer') return num(scrNum(S.ans));
  const sym = { add: ' + ', sub: ' − ', mul: ' × ', div: ' ÷ ' }[a.o];
  if (!sym) return '…';
  const lo = a.o === 'add' || a.o === 'sub', t = scArith(a.a[0], S, a.o) + sym + scArith(a.a[1], S, a.o + 'R');
  return (lo ? /^(mul|div|mulR|divR|subR)$/.test(ctx || '') : ctx === 'divR') ? '(' + t + ')' : t;
}
/* a value in a Russian sentence: a number with a comma, a text in quotes */
const scVal = x => { const t = String(x == null ? '' : x).trim(); return t !== '' && isFinite(+t) ? nf(+t) : '«' + t + '»'; };
/* what a calculation script does, block after block, in Russian: «mettre a à réponse + 2»: a = −3 + 2 = −1 */
function scCalcRu(prog, o) {
  const S = scrState(o || {}), it = scrRun(prog, S), out = []; let pend = null;
  const one = a => typeof a !== 'object' || a.v != null || a.o === 'answer';
  for (let st = it.next(); ; st = it.next()) {
    if (pend) { out.push(pend()); pend = null; }
    if (st.done || S.err) break;
    const v = st.value; if (!v || !v.b || v.it || v.wait || v.ask != null) continue;
    const b = v.b, q = '«' + scBlk(b) + '»';
    if (b.o === 'ask') pend = () => q + ': вводим ' + scVal(S.ans) + ' — теперь «réponse» = ' + scVal(S.ans) + '.';
    else if (b.o === 'set') { const e = one(b.a[1]) ? '' : scArith(b.a[1], S) + ' = '; pend = () => q + ': теперь ' + b.a[0] + ' = ' + e + scVal(S.vars[b.a[0]]) + '.'; }
    else if (b.o === 'change') { const e = scVal(S.vars[b.a[1]] == null ? 0 : S.vars[b.a[1]]) + ' + ' + scArith(b.a[0], S, 'addR'); pend = () => q + ': теперь ' + b.a[1] + ' = ' + e + ' = ' + scVal(S.vars[b.a[1]]) + '.'; }
    else if (b.o === 'say' || b.o === 'sayt') pend = () => q + ': спрайт говорит ' + scVal(scSaid(S)) + '.';
  }
  return out;
}
/* the values of variables after each lap of the first «répéter» of the main script: [[v1, v2…] for each lap] */
function scLaps(prog, names, o) {
  const p = scrCopy(prog), rep = p.s.find(b => b.o === 'repeat');
  names.forEach(n => rep.b.push(SB.say(SB.join('§', SB.v(n)))));
  const got = scRun(p, o).out.filter(t => String(t)[0] === '§').map(t => scrNum(String(t).slice(1))), out = [];
  for (let i = 0; i < got.length; i += names.length) out.push(got.slice(i, i + names.length));
  return out;
}
/* the steps of a «programme de calcul» on the variable «résultat»: the words, the right block, close blocks that are wrong (and why) */
const SC_STEP = {
  add: k => ({ t: 'add', k, fr: 'Ajouter ' + nf(k) + '.', ru: 'прибавить ' + nf(k), b: x => SB.change('résultat', x),
    bad: [[SB.set('résultat', k), 'он не прибавляет, а заменяет: в «résultat» окажется просто ' + nf(k)], [SB.set('résultat', SB.mul(SB.v('résultat'), k)), 'это умножение на ' + nf(k) + ', а не сложение']] }),
  sub: k => ({ t: 'sub', k, fr: 'Soustraire ' + nf(k) + '.', ru: 'вычесть ' + nf(k), b: x => SB.set('résultat', SB.sub(SB.v('résultat'), x)),
    bad: [[SB.change('résultat', k), 'он прибавляет ' + nf(k) + ', а не вычитает'], [SB.set('résultat', SB.sub(k, SB.v('résultat'))), 'он считает ' + nf(k) + ' − résultat: при вычитании порядок важен']] }),
  mul: k => ({ t: 'mul', k, fr: 'Multiplier par ' + nf(k) + '.', ru: 'умножить на ' + nf(k), b: x => SB.set('résultat', SB.mul(SB.v('résultat'), x)),
    bad: [[SB.change('résultat', k), 'он прибавляет ' + nf(k) + ', а не умножает'], [SB.set('résultat', k), 'он не умножает, а заменяет: в «résultat» окажется просто ' + nf(k)]] }),
  sq: () => ({ t: 'sq', fr: 'Élever au carré.', ru: 'возвести в квадрат', b: () => SB.set('résultat', SB.mul(SB.v('résultat'), SB.v('résultat'))),
    bad: [[SB.set('résultat', SB.mul(SB.v('résultat'), 2)), 'он умножает на 2, а квадрат — это число, умноженное само на себя'], [SB.set('résultat', SB.mul(SB.ans(), SB.ans())), 'он возводит в квадрат исходное число («réponse»), а не текущий результат']] }),
  dep: () => ({ t: 'dep', fr: 'Ajouter le nombre de départ.', ru: 'прибавить исходное число', b: () => SB.set('résultat', SB.add(SB.v('résultat'), SB.ans())),
    bad: [[SB.change('résultat', SB.v('résultat')), 'он прибавляет «résultat» к самому себе — это удвоение'], [SB.set('résultat', SB.add(SB.ans(), SB.ans())), 'он считает réponse + réponse: текущий результат теряется']] })
};
/* n steps at random (k — with a number to fill), never the program ×4, +10, ×5 of Métropole 2025 */
function scSteps(r, n, withK) {
  for (let g = 0; ; g++) {
    const st = r.sh(['add', 'sub', 'mul', 'mul', 'sq', 'dep']).filter((t, i, a) => a.indexOf(t) === i).slice(0, n)
      .map(t => SC_STEP[t](t === 'add' || t === 'sub' ? r.ri(1, 9) : t === 'mul' ? r.pick([2, 3, 4, 5, 6, -2, -3]) : 0));
    const kk = st.filter(s => s.k != null).length, sig = st.map(s => s.t + (s.k || '')).join(' ');
    if ((kk >= (withK || 0) && sig !== 'mul4 add10 mul5') || g > 200) return st;
  }
}
const scCalcProg = steps => SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('résultat', SB.ans())].concat(steps.map(s => s.b(s.k)), [SB.say(SB.v('résultat'))]));
const scCalcTbl = steps => tbl([['Programme de calcul'], ['Choisir un nombre.']].concat(steps.map(s => [s.fr])));
const SC_IN = [{ inputs: [3] }, { inputs: [-2] }, { inputs: [0.5] }, { inputs: [10] }];
/* two programs say the same last word for every test */
const scSameSay = (a, b, tests) => (tests || SC_IN).every(t => { const A = scRun(a, t), B = scRun(b, t); return !A.err && !B.err && scrCmp(scSaid(A), scSaid(B)) === 0; });

topic({ id: 'al.variables', ch: 'al', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Переменные и программы вычислений', fr: 'Variables et programmes de calcul',
  hints: [
    'Переменная — ячейка с именем. «mettre côté à 10» кладёт в неё 10 (старое значение пропадает), «ajouter 5 à côté» увеличивает то, что в ней лежит, на 5. Там, где в блоке стоит имя переменной, Scratch берёт её значение в момент выполнения блока.',
    '«demander … et attendre» ждёт, пока введут ответ; введённое число лежит в «réponse». Выполняй блоки по порядку сверху вниз и записывай значение каждой переменной после каждого блока.',
    'В цикле составь табличку: номер повтора и значения переменных после него. Следи за порядком блоков: если «ajouter» стоит после «avancer», отрезок рисуется со старым значением.'],
  gen(r, vi) {
    const w = scWho(r);
    if (vi === 0) {   /* the value of a variable after a loop */
      const T = r.ri(0, 2);
      if (T === 0) {   /* a spiral: the segment is drawn before the variable grows */
        const vn = r.pick(['côté', 'longueur']); let prog, a, s, k;
        for (let g = 0; g < 80; g++) {
          a = 10 * r.ri(1, 3); s = r.pick([5, 10, 15, 20]); k = r.ri(4, 8);
          const p0 = SB.prog([SB.flag(), SB.clear(), SB.pd(), SB.set(vn, a), SB.repeat(k, [SB.move(SB.v(vn)), SB.turnL(90), SB.change(vn, s)]), SB.pu()]), S0 = scRun(p0);
          const xs = S0.lines.flatMap(l => [l[0], l[2]]), ys = S0.lines.flatMap(l => [l[1], l[3]]);
          const x0 = -10 * Math.round((Math.min(...xs) + Math.max(...xs)) / 20), y0 = -10 * Math.round((Math.min(...ys) + Math.max(...ys)) / 20);
          prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.set(vn, a), SB.repeat(k, [SB.move(SB.v(vn)), SB.turnL(90), SB.change(vn, s)]), SB.pu()]);
          if (scOnStage(prog)) break;
        }
        const S = scRun(prog), laps = scLaps(prog, [vn]).map(x => x[0]), L = S.lines.map(l => scrSnap(Math.hypot(l[2] - l[0], l[3] - l[1])));
        const Q = r.pick(['end', 'last', 'tot']);
        const qt = { end: ['Quelle est la valeur de la variable « ' + vn + ' » à la fin du programme ?', 'Какое значение будет у переменной «' + vn + '» в конце программы?', S.vars[vn]],
          last: ['Quelle est la longueur, en pas, du dernier segment tracé ?', 'Какова длина (в шагах) последнего нарисованного отрезка?', L[L.length - 1]],
          tot: ['Quelle est la longueur totale, en pas, de la ligne tracée ?', 'Какова общая длина (в шагах) нарисованной линии?', scrSnap(scLen(S))] }[Q];
        return { q: scL(w.n + ' exécute le script ci-dessous. ' + qt[0], w.n + ' запускает скрипт ниже. ' + qt[1]), fig: scrFig(prog), ans: N(qt[2]), run: prog, sol: [
          '«mettre ' + vn + ' à ' + a + '»: до цикла ' + vn + ' = ' + a + '. В каждом повторе спрайт сначала рисует отрезок длиной ' + vn + ' (с тем значением, которое сейчас в переменной), поворачивает и только потом увеличивает ' + vn + ' на ' + s + '.',
          'По повторам: ' + laps.map((v, i) => (i + 1) + '-й — отрезок ' + nf(L[i]) + ', потом ' + vn + ' = ' + nf(v)).join('; ') + '.',
          Q === 'end' ? 'В конце ' + vn + ' = ' + nf(qt[2]) + '. Ловушка: последний отрезок — ' + nf(L[L.length - 1]) + ' шагов, но после него переменная увеличилась ещё раз.'
            : Q === 'last' ? 'Последний отрезок — ' + nf(qt[2]) + ' шагов. Ловушка: в конце ' + vn + ' = ' + nf(S.vars[vn]) + ', но это значение уже не использовалось — цикл закончился.'
              : ['Складываем длины всех ' + scNum(k, 'отрезка', 'отрезков', 'отрезков') + ':', L.map(x => fx(x)).join('+') + '=' + fx(qt[2])]] };
      }
      if (T === 1) {   /* a number changed k times */
        const vn = r.pick(['nombre', 'n', 'x']); let a, m, c, k, mulFirst, prog, S, laps;
        for (let g = 0; g < 40; g++) {
          a = r.ri(1, 6) * (r() < 0.25 ? -1 : 1); m = r.pick([2, 3]); c = r.nz(-3, 3); k = r.ri(2, 4); mulFirst = r() < 0.5;
          const ops = mulFirst ? [SB.set(vn, SB.mul(SB.v(vn), m)), SB.change(vn, c)] : [SB.change(vn, c), SB.set(vn, SB.mul(SB.v(vn), m))];
          prog = SB.prog([SB.flag(), SB.set(vn, a), SB.repeat(k, ops), SB.say(SB.v(vn))]); S = scRun(prog); laps = scLaps(prog, [vn]).map(x => x[0]);
          if (new Set([a].concat(laps)).size === k + 1 && laps.every(v => Math.abs(v) <= 999)) break;
        }
        return { q: scL(w.n + ' exécute le script ci-dessous. Quel nombre le lutin dit-il à la fin ?', w.n + ' запускает скрипт ниже. Какое число скажет спрайт в конце?'), fig: scrFig(prog), ans: N(scrNum(scSaid(S))), run: prog, sol: [
          'В начале ' + vn + ' = ' + nf(a) + '. Один повтор: ' + (mulFirst ? 'сначала умножаем на ' + m + ', потом ' + (c < 0 ? 'прибавляем ' + nf(c) + ' (то есть вычитаем ' + nf(-c) + ')' : 'прибавляем ' + c) : 'сначала ' + (c < 0 ? 'прибавляем ' + nf(c) + ' (то есть вычитаем ' + nf(-c) + ')' : 'прибавляем ' + c) + ', потом умножаем на ' + m) + ' — порядок важен.',
          'Цикл повторяется ' + scNum(k, 'раз', 'раза', 'раз') + ': ' + [a].concat(laps).map(x => nf(x)).join(' → ') + '.',
          '«dire ' + vn + '» стоит после цикла: спрайт говорит ' + scVal(scSaid(S)) + '.'] };
      }
      const n0 = r.ri(1, 5), st = r.ri(1, 4), k = r.ri(3, 6), Qn = r() < 0.4;
      const prog = SB.prog([SB.flag(), SB.set('total', 0), SB.set('n', n0), SB.repeat(k, [SB.change('total', SB.v('n')), SB.change('n', st)]), SB.say(SB.v('total'))]);
      const S = scRun(prog), laps = scLaps(prog, ['n', 'total']);
      return { q: scL(w.n + ' exécute le script ci-dessous. ' + (Qn ? 'Quelle est la valeur de la variable « n » à la fin du programme ?' : 'Quel nombre le lutin dit-il à la fin ?'), w.n + ' запускает скрипт ниже. ' + (Qn ? 'Какое значение будет у переменной «n» в конце программы?' : 'Какое число скажет спрайт в конце?')),
        fig: scrFig(prog), ans: N(Qn ? S.vars.n : scrNum(scSaid(S))), run: prog, sol: [
          'В начале total = 0, n = ' + n0 + '. Каждый повтор сначала прибавляет к total текущее n, потом увеличивает n на ' + st + '.',
          'По повторам: ' + laps.map((v, i) => (i + 1) + '-й — total = ' + nf(v[1]) + ', n = ' + nf(v[0])).join('; ') + '.',
          Qn ? 'В конце n = ' + nf(S.vars.n) + '. Ловушка: последним к total прибавили ' + nf(S.vars.n - st) + ', но после этого n увеличилось ещё раз.' : 'Спрайт говорит total: ' + scVal(scSaid(S)) + '. Это сумма ' + laps.map((v, i) => nf(n0 + i * st)).join(' + ') + '.'] };
    }
    if (vi === 1) {   /* a calculation script with a number typed in */
      const T = r.ri(0, 2), X = r.pick([-5, -4, -3, -2, -1, 2, 3, 4, 5, 6, 7, 8]); let prog, trap = '';
      if (T === 0) { const p = r.ri(1, 6), q = r.ri(1, 6); prog = SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('a', SB.add(SB.ans(), p)), SB.set('b', SB.sub(SB.ans(), q)), SB.set('résultat', SB.mul(SB.v('a'), SB.v('b'))), SB.say(SB.v('résultat'))]); }
      else if (T === 1) { const c = r.ri(2, 5), d = r.nz(-6, 6); prog = SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('x', SB.ans()), SB.set('résultat', SB.mul(SB.v('x'), SB.v('x'))), SB.set('résultat', SB.sub(SB.v('résultat'), SB.mul(c, SB.v('x')))), SB.change('résultat', d), SB.say(SB.v('résultat'))]); }
      else { const p = r.ri(2, 6), dif = r() < 0.5; prog = SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('a', SB.ans()), SB.set('b', SB.add(SB.v('a'), p)), SB.set('a', SB.mul(SB.v('a'), SB.v('b'))), SB.say(dif ? SB.sub(SB.v('a'), SB.v('b')) : SB.v('a'))]); trap = 'Внимание: «mettre a à a * b» меняет a, и дальше используется уже новое значение a.'; }
      const S = scRun(prog, { inputs: [X] });
      return { q: scL(w.n + ' exécute le script ci-dessous et saisit le nombre ' + nf(X) + '. Quel nombre le lutin dit-il à la fin ?', w.n + ' запускает скрипт ниже и вводит число ' + nf(X) + '. Какое число скажет спрайт в конце?'),
        fig: scrFig(prog), ans: N(scrNum(scSaid(S))), run: prog, sol: ['Выполняем блоки по порядку и после каждого записываем значения переменных.'].concat(scCalcRu(prog, { inputs: [X] }), trap ? [trap] : []) };
    }
    if (vi === 2) {   /* complete the script of a «programme de calcul» */
      let steps, prog, key, ref, ia, ib, opts, ok = false;
      for (let g = 0; g < 60 && !ok; g++) {
        steps = scSteps(r, 3, 1);
        const ks = steps.map((s, i) => i).filter(i => steps[i].k != null); ia = r.pick(ks); ib = r.pick(steps.map((s, i) => i).filter(i => i !== ia));
        const right = steps[ib].b(steps[ib].k); opts = r.sh([right].concat(steps[ib].bad.map(x => x[0])));
        const body = steps.map((s, i) => (i === ia ? s.b(SB.q('a')) : i === ib ? { q: 'b', t: 'b', opts } : s.b(s.k)));
        prog = SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('résultat', SB.ans())].concat(body, [SB.say(SB.v('résultat'))]));
        key = { a: steps[ia].k, b: opts.findIndex(o => JSON.stringify(o) === JSON.stringify(right)) }; ref = scrFill(prog, key);
        /* no other number works in ① (×(−6) + x before a square gives the same as ×4 + x) */
        ok = opts.every((o, j) => j === key.b || !scSameSay(scrFill(prog, { a: key.a, b: j }), ref)) && !scSameSay(scrFill(prog, { a: key.a + 1, b: key.b }), ref);
        for (let v = -20; ok && v <= 20; v++) if (v !== key.a && scSameSay(scrFill(prog, { a: v, b: key.b }), ref)) ok = false;
      }
      const lab = scrBlankLab(prog), La = lab({ q: 'a' }), Lb = lab({ q: 'b' });
      const qa = ['par quel nombre faut-il remplacer ' + La, 'каким числом нужно заменить ' + La], qb = ['quelle instruction faut-il placer en ' + Lb, 'какой блок поставить вместо ' + Lb], q2 = ia < ib ? [qa, qb] : [qb, qa];
      const cap = t => t[0].toUpperCase() + t.slice(1);
      return { q: scL('Le script doit réaliser le programme de calcul ci-dessous, puis dire le résultat. ' + cap(q2[0][0]) + ' et ' + q2[1][0] + ' ?',
        'Скрипт должен выполнять программу вычислений из таблицы и говорить результат. ' + cap(q2[0][1]) + ' и ' + q2[1][1] + '?'),
        fig: scCalcTbl(steps), ans: SCRF(prog, key, { what: ['last'], tests: SC_IN }), run: ref, sol: [
          'Переменная «résultat» хранит текущий результат: «mettre résultat à réponse» кладёт в неё выбранное число, а каждая строка программы меняет её.',
          'Строка «' + steps[ia].fr + '» — ' + La + ' = ' + nf(key.a) + '.',
          'Строка «' + steps[ib].fr + '» — блок «' + scBlk(opts[key.b]) + '». ' + steps[ib].bad.map(x => '«' + scBlk(x[0]) + '» не подходит: ' + x[1]).join('; ') + '.',
          'Проверка: с числом 3 — ' + scCalcRu(ref, { inputs: [3] }).slice(-1)[0].replace(/^«[^»]*»: /, '')] };
    }
    if (vi === 3) {   /* which spiral */
      const vn = r.pick(['côté', 'longueur']); let a, s, k, t, tr, x0, y0, prog, S, ws;
      const mk = body => SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.set(vn, a), SB.repeat(k, body), SB.pu()]);
      const body = (tt, dd, ch) => [SB.move(SB.v(vn)), SB[dd](tt)].concat(ch);
      for (let g = 0; g < 80; g++) {
        a = 10 * r.ri(1, 2); s = 10 * r.ri(1, 2); k = r.ri(5, 8); t = r.pick([90, 90, 120]); tr = r() < 0.5 ? 'turnL' : 'turnR'; x0 = 0; y0 = 0;
        const S0 = scRun(mk(body(t, tr, [SB.change(vn, s)])));
        const xs = S0.lines.flatMap(l => [l[0], l[2]]), ys = S0.lines.flatMap(l => [l[1], l[3]]);
        x0 = -10 * Math.round((Math.min(...xs) + Math.max(...xs)) / 20); y0 = -10 * Math.round((Math.min(...ys) + Math.max(...ys)) / 20);
        prog = mk(body(t, tr, [SB.change(vn, s)])); S = scRun(prog);
        const other = tr === 'turnL' ? 'turnR' : 'turnL', t2 = t === 90 ? 120 : 90;
        const cands = [
          { p: mk(body(t, tr, [])), t: 'без «ajouter ' + s + ' à ' + vn + '» все отрезки одинаковые: спрайт ходит по одному и тому же ' + (t === 90 ? 'квадрату' : 'треугольнику') },
          { p: mk(body(t, tr, [SB.set(vn, s)])), t: 'так рисует «mettre ' + vn + ' à ' + s + '» вместо «ajouter ' + s + ' à ' + vn + '»: после первого отрезка все отрезки по ' + s + ' шагов' },
          { p: mk(body(t, other, [SB.change(vn, s)])), t: '↺ и ↻ перепутаны: спираль закручивается в другую сторону' },
          { p: mk(body(t2, tr, [SB.change(vn, s)])), t: 'это поворот на ' + t2 + '°, а не на ' + t + '°' }].map(c => ({ S: scRun(c.p), t: c.t, p: c.p }));
        ws = scPick(S, r.sh(cands), 3);
        if (ws.length === 3 && scOnStage(prog) && ws.every(c => scOnStage(c.p))) break;
      }
      const c = r.ri(0, 3), list = ws.map(x => x.S); list.splice(c, 0, S); const Lt = i => 'ABCD'[i];
      return { q: scL(w.n + ' exécute le script ci-dessous. Le point indique le départ du lutin. Lequel des dessins A, B, C et D obtient-on ?', w.n + ' запускает скрипт ниже. Точка — место старта спрайта. Какой из рисунков A, B, C, D получится?'),
        fig: scrFig(prog) + scrDrawings(list, { start: [x0, y0], ch: 140 }), ans: MQF(['A', 'B', 'C', 'D'].map(x => scL('Dessin ' + x, 'Рисунок ' + x)), c), run: prog, sol: [
          'В каждом повторе спрайт проходит «' + vn + '» шагов, поворачивает на ' + t + '° ' + scTurnHow(tr) + ' и увеличивает ' + vn + ' на ' + s + ': отрезки ' + scLaps(prog, [vn]).map((v, i) => nf(v[0] - s)).join(', ') + ' — каждый следующий длиннее, получается спираль.',
          'Это рисунок ' + Lt(c) + '.',
          'Почему не другие: ' + ws.map(x => Lt(list.indexOf(x.S)) + ' — ' + x.t).join('; ') + '.'] };
    }
    /* vi 4: build the script of a «programme de calcul» */
    const steps = scSteps(r, r.ri(2, 3), 1), ref = scCalcProg(steps);
    return { q: scL(w.n + ' veut un script qui réalise le programme de calcul ci-dessous : le lutin demande un nombre, puis dit le résultat. Construire ce script.', w.n + ' хочет скрипт, который выполняет программу вычислений из таблицы: спрайт спрашивает число, потом говорит результат. Собери этот скрипт.'),
      fig: scCalcTbl(steps), ans: SCRB(SB.prog([SB.flag()]), ref, { pal: ['flag', 'ask', 'answer', 'set', 'change', 'say', 'add', 'sub', 'mul'], vars: ['résultat'], what: ['last'], tests: SC_IN }), sol: [
        '«demander … et attendre» спрашивает число, оно окажется в «réponse». «mettre résultat à réponse» кладёт его в переменную «résultat».',
        'Каждая строка программы меняет «résultat»: ' + steps.map(s => s.ru + ' — «' + scBlk(s.b(s.k)) + '»').join('; ') + '.',
        'В конце — «dire résultat». Скрипт проверяется с разными числами (3, −2, 0,5 и 10); засчитывается любой, который говорит тот же результат.'] };
  } });

/* =====================================================================================================
   al.blocs — «Mes blocs»: a block defined once, used many times; with the global variable «côté»
   ===================================================================================================== */
const SC_NG = { 3: 'triangle', 4: 'carré', 5: 'pentagone', 6: 'hexagone' };
/* the block «carré» (or another polygon): side «côté», the pen as it is, back to the start, heading the same way */
const scPolyDef = (n, name) => SB.def(name || SC_NG[n], [], [SB.repeat(n, [SB.move(SB.v('côté')), SB.turnL(360 / n)])]);
/* a program with blocks; the main script starts at (x0 ; y0), heading right, pen down */
const scBlocProg = (defs, x0, y0, main) => SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd()].concat(main, [SB.pu()]), defs);
/* the place where a drawing is centred (with the last position of the sprite: its last move stays on the stage too) */
function scCentre(prog) {
  const S = scRun(prog); if (!S.lines.length) return [0, 0];
  const xs = S.lines.flatMap(l => [l[0], l[2]]).concat([S.x]), ys = S.lines.flatMap(l => [l[1], l[3]]).concat([S.y]);
  return [-10 * Math.round((Math.min(...xs) + Math.max(...xs)) / 20), -10 * Math.round((Math.min(...ys) + Math.max(...ys)) / 20)];
}

topic({ id: 'al.blocs', ch: 'al', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Свои блоки: «définir»', fr: 'Mes blocs : définir un bloc',
  hints: [
    '«définir carré» — это описание блока «carré»: сам по себе он ничего не делает. Там, где в скрипте стоит «carré», Scratch выполняет все блоки описания, а потом возвращается и идёт дальше по скрипту.',
    'Переменная «côté» общая для всех блоков: описание берёт её значение в тот момент, когда блок выполняется. Если главный скрипт меняет «côté» между вызовами, квадраты получаются разные.',
    'Считать выполнения: блок внутри цикла выполняется столько раз, сколько повторов; блок внутри блока — столько раз, сколько выполняется внешний блок, умноженное на число внутри.'],
  gen(r, vi) {
    const w = scWho(r);
    if (vi === 0) {   /* how many times: a block that calls a block */
      const n1 = r.pick([3, 5, 6, 8]), n2 = r.ri(2, 3), c = 10 * r.ri(2, 3), name = r.pick(['motif', 'fleur', 'étoile']);
      const defs = [SB.def('carré', [], [SB.repeat(4, [SB.move(SB.v('côté')), SB.turnL(90)])]), SB.def(name, [], [SB.repeat(n1, [SB.call('carré'), SB.turnL(360 / n1)])])];
      const main = [SB.set('côté', c), SB.repeat(n2, [SB.call(name), SB.pu(), SB.move(110), SB.pd()])];
      const [x0, y0] = scCentre(scBlocProg(defs, 0, 0, main)), prog = scBlocProg(defs, x0, y0, main);
      const cnt = scrCopy(prog); cnt.d[0].b.unshift(SB.change('§c', 1)); cnt.d[0].b[1].b.unshift(SB.change('§m', 1)); cnt.d[1].b.unshift(SB.change('§f', 1));
      const C = scRun(cnt).vars, T = r.ri(0, 2);
      const Q = [['Combien de fois le bloc « carré » est-il exécuté ?', 'Сколько раз выполняется блок «carré»?', C['§c']],
        ['Combien de fois l\'instruction « avancer de côté pas » est-elle exécutée ?', 'Сколько раз выполняется блок «avancer de côté pas»?', C['§m']],
        ['Combien de fois le bloc « ' + name + ' » est-il exécuté ?', 'Сколько раз выполняется блок «' + name + '»?', C['§f']]][T];
      return { q: scL(w.n + ' exécute le programme ci-dessous. ' + Q[0], w.n + ' запускает программу ниже. ' + Q[1]), fig: scrFig(prog), ans: N(Q[2]), run: prog, sol: [
        'Главный скрипт вызывает «' + name + '» в цикле «répéter ' + n2 + ' fois»: блок «' + name + '» выполняется ' + scNum(C['§f'], 'раз', 'раза', 'раз') + '.',
        'Каждое выполнение «' + name + '» вызывает «carré» ' + scNum(n1, 'раз', 'раза', 'раз') + ' (цикл «répéter ' + n1 + ' fois»)' + (T === 2 ? '.' : ': всего ' + n2 + ' × ' + n1 + ' = ' + C['§c'] + ' выполнений «carré».'),
        T === 1 ? ['Каждый «carré» выполняет «avancer de côté pas» 4 раза:', n2 + '*' + n1 + '*4=' + C['§m']] : T === 0 ? 'Ответ: ' + C['§c'] + '. Блок, вызванный внутри другого блока, выполняется при каждом его выполнении — числа перемножаются.' : 'Ответ: ' + C['§f'] + '. Блоки внутри «' + name + '» на это число не влияют.'] };
    }
    if (vi === 1) {   /* the variable «côté» between the calls: nested squares */
      const n = r.pick([4, 4, 3, 6]), name = SC_NG[n], dbl = r() < 0.3, k = dbl ? r.ri(3, 4) : r.ri(3, 5), a = dbl ? r.pick([10, 15]) : 10 * r.ri(1, 3), s = 10 * r.ri(1, 2);
      const defs = [scPolyDef(n)], main = [SB.set('côté', a), SB.repeat(k, [SB.call(name), dbl ? SB.set('côté', SB.mul(SB.v('côté'), 2)) : SB.change('côté', s)])];
      const [x0, y0] = scCentre(scBlocProg(defs, 0, 0, main)), prog = scBlocProg(defs, x0, y0, main);
      const cnt = scrCopy(prog); cnt.d[0].b.unshift(SB.say(SB.join('§', SB.v('côté'))));
      const S = scRun(cnt), sides = S.out.filter(t => String(t)[0] === '§').map(t => scrNum(String(t).slice(1))), T = r.ri(0, 2), j = r.ri(2, k);
      const gen = { 3: 'треугольника', 4: 'квадрата', 6: 'шестиугольника' }[n], ordF = ['', '', 'deuxième', 'troisième', 'quatrième', 'cinquième'][j], ordR = ['', '', 'второго', 'третьего', 'четвёртого', 'пятого'][j];
      const Q = [['Quelle est la longueur, en pas, du côté du plus grand ' + name + ' tracé ?', 'Какова длина стороны (в шагах) самого большого нарисованного ' + gen + '?', Math.max(...sides)],
        ['Quelle est la valeur de la variable « côté » à la fin du programme ?', 'Какое значение будет у переменной «côté» в конце программы?', S.vars['côté']],
        ['Quel est le périmètre, en pas, du ' + ordF + ' ' + name + ' tracé ?', 'Каков периметр (в шагах) ' + ordR + ' нарисованного ' + gen + '?', n * sides[j - 1]]][T];
      return { q: scL(w.n + ' exécute le programme ci-dessous. ' + Q[0], w.n + ' запускает программу ниже. ' + Q[1]), fig: scrFig(prog), ans: N(Q[2]), run: prog, sol: [
        'Блок «' + name + '» рисует ' + SC_POLY[n][1] + ' со стороной «côté» — с тем значением, которое лежит в переменной в момент вызова.',
        'Главный скрипт: «côté» = ' + a + ', потом ' + scNum(k, 'раз', 'раза', 'раз') + ' — нарисовать «' + name + '» и ' + (dbl ? 'удвоить «côté»' : 'увеличить «côté» на ' + s) + '. Стороны фигур по порядку: ' + sides.map(x => nf(x)).join(', ') + '; в конце «côté» = ' + nf(S.vars['côté']) + '.',
        T === 0 ? 'Самая большая фигура — последняя: сторона ' + nf(Q[2]) + '. Ловушка: в конце «côté» = ' + nf(S.vars['côté']) + ', но с этим значением уже ничего не нарисовано.'
          : T === 1 ? 'Ответ: ' + nf(Q[2]) + '. Ловушка: самая большая фигура нарисована со стороной ' + nf(Math.max(...sides)) + ' — после неё «côté» изменилась ещё раз.'
            : ['У ' + j + '-й фигуры сторона ' + nf(sides[j - 1]) + ', сторон ' + n + ':', n + '*' + fx(sides[j - 1]) + '=' + fx(Q[2])]] };
    }
    if (vi === 2) {   /* which drawing: the same block, different main scripts */
      const k = r.ri(3, 4), a = 20, s = 20, FAM = {
        nest: { b: [SB.call('carré'), SB.change('côté', s)], t: 'квадраты растут и все начинаются в одной точке: вложены друг в друга, с общим углом' },
        row: { b: [SB.call('carré'), SB.move(SB.v('côté')), SB.change('côté', s)], t: 'после квадрата спрайт проходит «avancer de côté pas» вдоль его нижней стороны: растущие квадраты стоят в ряд вплотную' },
        pin: { b: [SB.call('carré'), SB.turnL(90), SB.change('côté', s)], t: 'после квадрата спрайт поворачивается на 90°: растущие квадраты расходятся вокруг точки старта' },
        stair: { b: [SB.call('carré'), SB.move(SB.v('côté')), SB.turnL(90), SB.move(SB.v('côté')), SB.turnR(90), SB.change('côté', s)], t: 'после квадрата спрайт переходит в его правый верхний угол: следующий квадрат начинается там — лесенка' } };
      const defs = [scPolyDef(4)], fam = r.pick(Object.keys(FAM)), mk = f => { const main = [SB.set('côté', a), SB.repeat(k, FAM[f].b)], c0 = scCentre(scBlocProg(defs, 0, 0, main)); return scBlocProg(defs, c0[0], c0[1], main); };
      const prog = mk(fam), S = scRun(prog), ws = scPick(S, r.sh(Object.keys(FAM).filter(f => f !== fam)).map(f => ({ S: scRun(mk(f)), t: FAM[f].t })), 3);
      const c = r.ri(0, 3), list = ws.map(x => x.S); list.splice(c, 0, S); const Lt = i => 'ABCD'[i];
      return { q: scL(w.n + ' exécute le programme ci-dessous. Lequel des dessins A, B, C et D obtient-on ?', w.n + ' запускает программу ниже. Какой из рисунков A, B, C, D получится?'),
        fig: scrFig(prog) + scrDrawings(list, { ch: 140 }), ans: MQF(['A', 'B', 'C', 'D'].map(x => scL('Dessin ' + x, 'Рисунок ' + x)), c), run: prog, sol: [
          'Блок «carré» рисует квадрат со стороной «côté» и возвращает спрайт в начальную точку, глядя туда же. Главный скрипт рисует ' + scNum(k, 'квадрат', 'квадрата', 'квадратов') + ': «côté» = 20, 40, 60' + (k === 4 ? ', 80' : '') + '.',
          'Что делает спрайт между квадратами: ' + FAM[fam].t + '. Это рисунок ' + Lt(c) + '.',
          'Остальные рисунки дают другие главные скрипты: ' + ws.map(x => Lt(list.indexOf(x.S)) + ' — ' + x.t).join('; ') + '.'] };
    }
    if (vi === 3) {   /* complete the main script from the figure */
      const n = r.pick([3, 4, 4, 6]), name = SC_NG[n], defs = [scPolyDef(n)]; let k, a, s;
      do { k = r.ri(3, 4); a = 10 * r.ri(1, 3); s = 10 * r.ri(1, 2); } while (a + (k - 1) * s > 70);
      const main = [SB.set('côté', SB.q('a')), SB.repeat(SB.q('b'), [SB.call(name), SB.change('côté', SB.q('c'))])], key = { a, b: k, c: s };
      const [x0, y0] = scCentre(scrFill(scBlocProg(defs, 0, 0, main), key)), prog = scBlocProg(defs, x0, y0, main), ref = scrFill(prog, key), S = scRun(ref);
      const fig = scFigure({ lines: S.lines, pts: [[x0, y0]], h: 260, dims: [[x0, y0 - 14, x0 + a, y0 - 14, a + ' pas'], [x0, y0 - 40, x0 + a + s, y0 - 40, (a + s) + ' pas']] });
      return { q: scL('Le bloc « ' + name + ' » trace ' + SC_POLY[n][0] + ' dont le côté est la valeur de la variable « côté ». Par quelles valeurs faut-il remplacer ①, ② et ③ pour obtenir la figure ci-dessous ? Les longueurs indiquées sont celles des côtés des deux plus petites figures.',
        'Блок «' + name + '» рисует ' + SC_POLY[n][1] + ' со стороной, равной значению переменной «côté». Какими числами нужно заменить ①, ② и ③, чтобы получить фигуру ниже? Подписаны стороны двух самых маленьких фигур.'),
        fig, ans: SCRF(prog, key, { what: ['draw'] }), run: ref, sol: [
          'Самая маленькая фигура нарисована первой — со стороной ' + a + ' шагов: в начале «côté» = ' + a + ', поэтому ① = ' + a + '.',
          'На рисунке ' + scNum(k, 'фигура', 'фигуры', 'фигур') + ' — блок «' + name + '» выполняется ' + scNum(k, 'раз', 'раза', 'раз') + ': ② = ' + k + '.',
          ['Между двумя вызовами «côté» увеличивается на', (a + s) + '-' + a + '=' + s], '③ = ' + s + '.'] };
    }
    /* vi 4: write the definition of the block */
    const n = r.pick([4, 4, 3, 6]), name = SC_NG[n], a = 10 * r.ri(2, 3), s = 10 * r.ri(1, 2), k = 3;
    const main = [SB.set('côté', a), SB.repeat(k, [SB.call(name), SB.change('côté', s)])];
    const [x0, y0] = scCentre(scBlocProg([scPolyDef(n)], 0, 0, main)), ref = scBlocProg([scPolyDef(n)], x0, y0, main), S = scRun(ref);
    const start = scBlocProg([SB.def(name, [], [])], x0, y0, main);
    return { q: scL('Le programme ci-dessous doit tracer la figure dessinée : ' + k + ' ' + (n === 4 ? 'carrés' : n === 3 ? 'triangles équilatéraux' : 'hexagones réguliers') + ' de côtés ' + a + ', ' + (a + s) + ' et ' + (a + 2 * s) + ' pas. La définition du bloc « ' + name + ' » est vide. La compléter : le bloc doit tracer ' + SC_POLY[n][0] + ' dont le côté est la valeur de la variable « côté », puis ramener le lutin à son point de départ, orienté comme au début.',
      'Программа ниже должна нарисовать фигуру с рисунка: ' + k + ' ' + (n === 4 ? 'квадрата' : n === 3 ? 'равносторонних треугольника' : 'правильных шестиугольника') + ' со сторонами ' + a + ', ' + (a + s) + ' и ' + (a + 2 * s) + ' шагов. Описание блока «' + name + '» пустое. Заполни его: блок должен рисовать ' + SC_POLY[n][1] + ' со стороной, равной значению переменной «côté», и возвращать спрайт в начальную точку, глядя туда же.'),
      fig: scFigure({ lines: S.lines, start: [x0, y0], startLab: false, h: 180 }), ans: SCRB(start, ref, { pal: ['move', 'turnL', 'turnR', 'repeat'], vars: ['côté'] }), sol: [
        'Описание: «répéter ' + n + ' fois» { «avancer de côté pas», «tourner ↺ de ' + 360 / n + ' degrés» }. Чтобы ставить блоки в описание, коснись «définir ' + name + '». В «avancer de … pas» вставляем переменную «côté» (коснись белого поля блока), а не число: иначе все фигуры будут одинаковые.',
        'Поворот ' + 360 / n + '° = 360° ÷ ' + n + ': за ' + scNum(n, 'поворот', 'поворота', 'поворотов') + ' спрайт делает полный оборот и снова смотрит вправо — так следующая фигура начнётся правильно. Фигуры на рисунке лежат над стартовой стороной — поворачиваем ↺.',
        'Засчитывается любое описание, с которым программа рисует ту же фигуру.'] };
  } });

/* =====================================================================================================
   al.hasard — «nombre aléatoire entre … et …»: probabilities, possible values, frequency
   ===================================================================================================== */
/* every way the numbers «nombre aléatoire» can fall (each block met once, no loop): one run for each combination, all equally likely */
function scChances(prog) {
  const ranges = [], find = a => { if (a && typeof a === 'object') { if (a.o === 'rand') { const lo = scrNum(a.a[0]), hi = scrNum(a.a[1]), v = []; for (let x = Math.min(lo, hi); x <= Math.max(lo, hi); x++) v.push(x); ranges.push(v); } else (a.a || []).forEach(find); } };
  scrAllBlocks(prog).forEach(b => (b.a || []).forEach(find));
  const out = [], rec = (i, vals) => {
    if (i < ranges.length) { ranges[i].forEach(v => rec(i + 1, vals.concat([v]))); return; }
    const p = scrCopy(prog); let j = 0;
    const fix = a => { if (!a || typeof a !== 'object') return a; if (a.o === 'rand') return vals[j++]; if (a.a) a.a = a.a.map(fix); return a; };
    scrAllBlocks(p).forEach(b => { if (b.a) b.a = b.a.map(fix); });
    out.push({ vals, S: scRun(p) });
  };
  rec(0, []);
  return out;
}
const SC_RAND = n => (n ? 'Rappel : l\'instruction « nombre aléatoire entre 1 et ' + n + ' » renvoie un nombre entier choisi au hasard entre 1 et ' + n + ' (1 et ' + n + ' compris) ; tous ces nombres ont la même probabilité d\'être choisis.'
  : 'Rappel : l\'instruction « nombre aléatoire entre … et … » renvoie un nombre entier choisi au hasard entre les deux nombres indiqués (ces deux nombres compris).');
const SC_RANDR = n => (n ? 'Напоминание: «nombre aléatoire entre 1 et ' + n + '» выдаёт случайное целое число от 1 до ' + n + ' (включая 1 и ' + n + '); все эти числа равновозможны.'
  : 'Напоминание: «nombre aléatoire entre … et …» выдаёт случайное целое число между двумя указанными числами (включая сами эти числа).');
const scFq = f => '$' + Fr.str(f) + '$';
/* a game: one die with n faces (T 0) or two dice (T 1), «Gagné !» if the condition holds, «Perdu !» otherwise */
function scGame(r, T, okK) {
  if (T === 0) {
    const n = r.pick([6, 6, 8, 10, 12, 20]), d = SB.v('dé'), K = r.pick(okK || ['gt', 'lt', 'eq', 'even', 'and', 'or']);
    let cond, ex = '';
    if (K === 'gt') cond = SB.gt(d, r.ri(2, n - 2));
    else if (K === 'lt') cond = SB.lt(d, r.ri(3, n - 1));
    else if (K === 'eq') cond = SB.eq(d, r.ri(1, n));
    else if (K === 'even') { const m = r.ri(0, 1); cond = SB.eq(SB.mod(d, 2), m); ex = ' («dé modulo 2» — остаток от деления на 2: условие верно для ' + (m ? 'нечётных' : 'чётных') + ' чисел)'; }
    else if (K === 'and') { const a = r.ri(1, n - 4); cond = SB.and(SB.gt(d, a), SB.lt(d, a + r.ri(3, Math.min(5, n - a)))); ex = ' («et» — должны выполняться оба условия сразу)'; }
    else { const a = r.ri(1, n), b = r.pick([...Array(n).keys()].map(x => x + 1).filter(x => x !== a)); cond = SB.or(SB.eq(d, Math.min(a, b)), SB.eq(d, Math.max(a, b))); ex = ' («ou» — достаточно, чтобы выполнялось одно из двух условий)'; }
    return { n, k: 1, K, ex, cond, prog: SB.prog([SB.flag(), SB.set('dé', SB.rand(1, n)), SB.ifelse(cond, [SB.say('Gagné !')], [SB.say('Perdu !')])]) };
  }
  const a = SB.v('a'), b = SB.v('b'), K = r.pick(['eq', 'sum', 'sumgt', 'gt']);
  const cond = K === 'eq' ? SB.eq(a, b) : K === 'sum' ? SB.eq(SB.add(a, b), r.ri(4, 10)) : K === 'sumgt' ? SB.gt(SB.add(a, b), r.ri(7, 10)) : SB.gt(a, b);
  return { n: 6, k: 2, K, ex: '', cond, prog: SB.prog([SB.flag(), SB.set('a', SB.rand(1, 6)), SB.set('b', SB.rand(1, 6)), SB.ifelse(cond, [SB.say('Gagné !')], [SB.say('Perdu !')])]) };
}
/* the outcomes that win */
function scWins(prog) {
  const all = scChances(prog), win = all.filter(x => scSaid(x.S) === 'Gagné !');
  return { all, win, n: all.length, w: win.length, p: F(win.length, all.length) };
}
/* two dice: the 6 × 6 table, ✓ where the sprite wins */
function scDiceTbl(W) {
  const ok = {}; W.win.forEach(x => { ok[x.vals.join(',')] = 1; });
  const rows = [['a \\ b', '1', '2', '3', '4', '5', '6']];
  for (let a = 1; a <= 6; a++) rows.push([String(a)].concat([1, 2, 3, 4, 5, 6].map(b => (ok[a + ',' + b] ? '✓' : ''))));
  return tbl(rows, 'side');
}

topic({ id: 'al.hasard', ch: 'al', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Случай в Scratch: «nombre aléatoire»', fr: 'Le hasard : « nombre aléatoire »',
  hints: [
    '«nombre aléatoire entre 1 et 6» выдаёт целое число от 1 до 6, все шесть равновозможны — это бросок кубика. Вероятность = число благоприятных исходов ÷ число всех исходов.',
    'Два случайных числа от 1 до 6 дают 6 × 6 = 36 равновозможных пар. Удобно составить таблицу 6 × 6 и отметить клетки, где условие выполняется.',
    'Вероятность предсказывает, что будет «в среднем» при большом числе запусков. Частота в конкретной серии запусков близка к вероятности, но почти никогда не совпадает с ней точно.'],
  gen(r, vi) {
    const w = scWho(r);
    if (vi === 0) {   /* the probability of «Gagné !» */
      const g = scGame(r, r() < 0.6 ? 0 : 1), W = scWins(g.prog), red = W.p.d !== W.n;
      const cnd = 'Спрайт говорит «Gagné !», когда верно условие «' + scRep(g.cond) + '»' + g.ex + '. ';
      return { q: scL(SC_RAND(g.n) + ' ' + w.n + ' exécute une fois le script ci-dessous. Quelle est la probabilité que le lutin dise « Gagné ! » ? Donner le résultat sous forme de fraction irréductible.',
        SC_RANDR(g.n) + ' ' + w.n + ' один раз запускает скрипт ниже. Какова вероятность, что спрайт скажет «Gagné !»? Запиши ответ несократимой дробью.'),
        fig: scrFig(g.prog), ans: FRA(W.p), run: g.prog, sol: [
          g.k === 1 ? 'Число «dé» — одно из ' + g.n + ' равновозможных: 1, 2, …, ' + g.n + '.' : 'Два случайных числа a и b, каждое от 1 до 6: всего 6 × 6 = 36 равновозможных пар (a ; b).',
          g.k === 1 ? cnd + (W.w === 1 ? 'Подходит только число ' + W.win[0].vals[0] + ' — это 1 исход.' : 'Подходят числа ' + W.win.map(x => x.vals[0]).join(', ') + ' — это ' + scNum(W.w, 'исход', 'исхода', 'исходов') + '.')
            : { t: cnd + 'Отметим такие пары в таблице (строка — a, столбец — b): их ' + W.w + '.', svg: scDiceTbl(W) },
          ['Вероятность:', W.w + '/' + W.n + (red ? '=' + Fr.str(W.p) : '')], red ? 'Дробь сократили: условие требует несократимую дробь («fraction irréductible»).' : 'Эта дробь уже несократимая.'] };
    }
    if (vi === 1) {   /* a number the sprite can (cannot) say */
      const P = r.ri(0, 4); let prog, txt, vn;
      if (P === 0) { prog = SB.prog([SB.flag(), SB.set('a', SB.rand(1, 6)), SB.set('b', SB.rand(1, 6)), SB.say(SB.add(SB.v('a'), SB.v('b')))]); txt = 'сумму двух чисел от 1 до 6'; vn = ['a', 'b']; }
      else if (P === 1) { prog = SB.prog([SB.flag(), SB.set('a', SB.rand(1, 6)), SB.set('b', SB.rand(1, 6)), SB.say(SB.mul(SB.v('a'), SB.v('b')))]); txt = 'произведение двух чисел от 1 до 6'; vn = ['a', 'b']; }
      else if (P === 2) { const m = r.pick([2, 3, 5]), c = r.nz(-2, 3); prog = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6)), SB.say(SB.add(SB.mul(SB.v('dé'), m), c))]); txt = 'число dé × ' + m + ' + ' + (c < 0 ? '(' + nf(c) + ')' : c) + ', где dé — от 1 до 6'; vn = ['dé']; }
      else if (P === 3) { const n = r.pick([8, 10]); prog = SB.prog([SB.flag(), SB.set('n', SB.rand(1, n)), SB.say(SB.mul(SB.v('n'), SB.v('n')))]); txt = 'квадрат числа n от 1 до ' + n; vn = ['n']; }
      else { const p = r.ri(2, 3), q = r.ri(3, 4); prog = SB.prog([SB.flag(), SB.set('a', SB.rand(1, p)), SB.set('b', SB.rand(1, q)), SB.say(SB.add(SB.mul(SB.v('a'), 10), SB.v('b')))]); txt = 'число a × 10 + b, где a — от 1 до ' + p + ', b — от 1 до ' + q; vn = ['a', 'b']; }
      const ch = scChances(prog), set = [...new Set(ch.map(x => scrNum(scSaid(x.S))))].sort((x, y) => x - y), lo = set[0], hi = set[set.length - 1];
      const imp = []; for (let x = Math.max(0, lo - 2); x <= hi + 2; x++) if (!set.includes(x)) imp.push(x);
      const impS = r.sh(imp.filter(x => x > lo && x < hi)).concat(r.sh(imp.filter(x => x < lo || x > hi)));
      const can = r() < 0.5, right = can ? r.pick(set) : impS[0];
      const others = can ? impS.slice(0, 3) : r.sh(set).slice(0, 3);
      const e = can ? ch.find(x => scrNum(scSaid(x.S)) === right) : null;
      const oth = others.map(x => nf(x)).join(', ');
      const why = can ? 'Из предложенных чисел в этом списке есть только ' + nf(right) + ': например, при ' + e.vals.map((v, i) => vn[i] + ' = ' + v).join(' и ') + ' спрайт говорит ' + nf(right) + '. Остальные (' + oth + ') получить нельзя.'
        : 'Из предложенных чисел в этом списке нет только ' + nf(right) + (right < lo ? ' — оно меньше самого маленького (' + nf(lo) + ')' : right > hi ? ' — оно больше самого большого (' + nf(hi) + ')' : '') + '. Остальные (' + oth + ') спрайт сказать может.';
      return { q: scL(SC_RAND(0) + ' ' + w.n + ' exécute le script ci-dessous. Parmi les nombres suivants, lequel le lutin ' + (can ? 'peut-il' : 'ne peut-il pas') + ' dire ?',
        SC_RANDR(0) + ' ' + w.n + ' запускает скрипт ниже. Какое из этих чисел спрайт ' + (can ? 'может' : 'не может') + ' сказать?'),
        fig: scrFig(prog), ans: MQ(r, [right].concat(others).map(x => scL(nf(x), nf(x))), 0), run: prog, sol: [
          'Спрайт говорит ' + txt + '. Переберём все случаи: он может сказать только ' + set.map(x => nf(x)).join(', ') + '.',
          why] };
    }
    if (vi === 2) {   /* the bound that gives a probability */
      const N = r.pick([10, 12, 20]), sign = r.pick(['lt', 'gt']);
      const fs = []; for (let k = 1; k < N; k++) { const f = F(k, N); if (f.d <= 6 || f.d === 10) fs.push(f); }
      const f = r.pick(fs), k = f.n * N / f.d, key = { a: sign === 'lt' ? k + 1 : N - k };
      const prog = SB.prog([SB.flag(), SB.set('n', SB.rand(1, N)), SB.ifelse(SB[sign](SB.v('n'), SB.q('a')), [SB.say('Gagné !')], [SB.say('Perdu !')])]), ref = scrFill(prog, key);
      const W = scWins(ref), trap = sign === 'lt' ? k : N - k + 1;
      return { q: scL(SC_RAND(N) + ' ' + w.n + ' veut que la probabilité que le lutin dise « Gagné ! » soit égale à ' + scFq(f) + '. Par quel nombre faut-il remplacer ① ?',
        SC_RANDR(N) + ' ' + w.n + ' хочет, чтобы вероятность услышать «Gagné !» была равна ' + scFq(f) + '. Каким числом нужно заменить ①?'),
        ans: SCRF(prog, key, { what: ['say'], tests: scSeeds(N, 6) }), run: ref, sol: [
          f.d === N ? 'Всего ' + N + ' равновозможных чисел, нужная вероятность — ' + scFq(f) + '.' : ['Всего ' + N + ' равновозможных чисел. Нужная вероятность:', Fr.str(f) + '=' + k + '/' + N], 'Значит, «Gagné !» должно получаться ровно для ' + scNum(k, 'числа', 'чисел', 'чисел') + ' из ' + N + '.',
          sign === 'lt' ? 'Условие «n < ①» верно для чисел 1, 2, …, ① − 1. Их ① − 1 штук, и должно быть ' + k + ': ① = ' + k + ' + 1 = ' + key.a + '.'
            : 'Условие «n > ①» верно для чисел ① + 1, …, ' + N + '. Их ' + N + ' − ① штук, и должно быть ' + k + ': ① = ' + N + ' − ' + k + ' = ' + key.a + '.',
          'Проверка: «Gagné !» при n = ' + W.win.map(x => x.vals[0]).join(', ') + ' — это ' + scNum(W.w, 'число', 'числа', 'чисел') + ' из ' + N + '. Ловушка — ' + trap + ': знак строгий, и при ① = ' + trap + ' подходящих чисел только ' + (k - 1) + '.'] };
    }
    if (vi === 3) {   /* probability and frequency */
      const NNs = [100, 200, 500, 1000]; let g, W, okN = [];
      for (let t = 0; t < 400 && !okN.length; t++) { g = scGame(r, 0); W = scWins(g.prog); okN = W.p.d > 1 ? NNs.filter(x => x % W.p.d === 0) : []; }
      if (!okN.length) { g = scGame(r, 0, ['even']); W = scWins(g.prog); okN = NNs; }
      const NN = r.pick(okN), M = NN * W.p.n / W.p.d, pT = scFq(W.p), cnd = 'условие «' + scRep(g.cond) + '»' + g.ex + ' верно для ' + scNum(W.w, 'числа', 'чисел', 'чисел') + ' из ' + W.n;
      if (r() < 0.5) {   /* «exactly M times»: no */
        const opts = [['Non : on peut s\'attendre à environ ' + M + ' fois « Gagné ! », mais pas forcément exactement ' + M + ' ; ce nombre change d\'une série de ' + NN + ' exécutions à l\'autre.', 'Нет: можно ожидать примерно ' + M + ' раз «Gagné !», но не обязательно ровно ' + M + '; это число меняется от одной серии из ' + NN + ' запусков к другой.'],
          ['Oui, car la probabilité que le lutin dise « Gagné ! » est ' + pT + ' et $' + NN + '*' + Fr.str(W.p) + '=' + M + '$.', 'Да, потому что вероятность «Gagné !» равна ' + pT + ', а $' + NN + '*' + Fr.str(W.p) + '=' + M + '$.'],
          ['Oui, car l\'ordinateur choisit les nombres au hasard de façon équitable.', 'Да, потому что компьютер выбирает числа случайно и честно.'],
          ['Non, car avec le hasard on ne peut rien prévoir : le lutin peut dire « Gagné ! » ' + NN + ' fois comme 0 fois, avec la même chance.', 'Нет, потому что со случаем ничего нельзя предсказать: спрайт может сказать «Gagné !» и ' + NN + ' раз, и 0 раз, с одинаковыми шансами.']];
        return { q: scL(w.n + ' va exécuter ' + NN + ' fois le script ci-dessous. ' + (w.f ? 'Elle' : 'Il') + ' affirme que le lutin dira exactement ' + M + ' fois « Gagné ! ». A-t-' + (w.f ? 'elle' : 'il') + ' raison ?',
          w.n + ' собирается запустить скрипт ниже ' + NN + ' раз. ' + (w.f ? 'Она' : 'Он') + ' утверждает, что спрайт скажет «Gagné !» ровно ' + M + ' раз. Прав' + (w.f ? 'а' : '') + ' ли ' + (w.f ? 'она' : 'он') + '?'),
          fig: scrFig(g.prog), ans: MQ(r, opts.map(o => scL(o[0], o[1])), 0), run: g.prog, sol: [
            ['Вероятность «Gagné !»: ' + cnd + ', поэтому p = ' + pT + '. В среднем «Gagné !» выпадает', NN + '*' + Fr.str(W.p) + '=' + M, 'раз'],
            'Но каждый запуск случаен: в одной серии выйдет, например, ' + scNum(M + 3, 'раз', 'раза', 'раз') + ', в другой — ' + (M - 4) + '. Частота колеблется около вероятности. Поэтому верно «примерно ' + M + '», а не «ровно ' + M + '».',
            'Последний вариант тоже неверен: результат можно предсказать приблизительно — числа, далёкие от ' + M + ', выпадают очень редко.'] };
      }
      const dl = Math.max(2, Math.round(NN / 50)), G = M + r.nz(-dl, dl), fr = nf(G / NN);
      const opts = [['La fréquence de « Gagné ! » est ' + fr + ' ; elle est proche de la probabilité ' + pT + ', l\'écart est dû au hasard.', 'Частота «Gagné !» равна ' + fr + '; она близка к вероятности ' + pT + ', разница — из-за случая.'],
        ['La probabilité que le lutin dise « Gagné ! » est égale à ' + fr + '.', 'Вероятность, что спрайт скажет «Gagné !», равна ' + fr + '.'],
        ['Le script est faux, car $' + NN + '*' + Fr.str(W.p) + '=' + M + '$ et non ' + G + '.', 'Скрипт неправильный, потому что $' + NN + '*' + Fr.str(W.p) + '=' + M + '$, а не ' + G + '.'],
        ['La fréquence de « Gagné ! » est égale à ' + G + '.', 'Частота «Gagné !» равна ' + G + '.']];
      return { q: scL(w.n + ' a exécuté ' + NN + ' fois le script ci-dessous : le lutin a dit « Gagné ! » ' + G + ' fois. Quelle affirmation est vraie ?', w.n + ' запустил' + (w.f ? 'а' : '') + ' скрипт ниже ' + NN + ' раз: спрайт сказал «Gagné !» ' + scNum(G, 'раз', 'раза', 'раз') + '. Какое утверждение верно?'),
        fig: scrFig(g.prog), ans: MQ(r, opts.map(o => scL(o[0], o[1])), 0), run: g.prog, sol: [
          ['Частота — доля запусков, в которых выпало «Gagné !»:', G + '/' + NN + '=' + fx(G / NN)],
          'Вероятность считается по скрипту: ' + cnd + ', p = ' + pT + ' = ' + nf(W.p.n / W.p.d) + '.',
          'Частота ' + fr + ' близка к ' + nf(W.p.n / W.p.d) + ', но не равна ей — так и бывает при случайных запусках, скрипт тут ни при чём. Частота — доля от 0 до 1, а не число раз (' + G + ').'] };
    }
    /* vi 4: fix the script of a game */
    const B = r.ri(0, 3), d = SB.v('dé'), G = c => [SB.ifelse(c, [SB.say('Gagné !')], [SB.say('Perdu !')])];
    let buggy, ref, txt, txtR, pal, vars = ['dé'], tests = scSeeds(6, 6), why;
    if (B === 0) {
      ref = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6)), SB.say(d)]); buggy = SB.prog([SB.flag(), SB.set('dé', SB.rand(0, 6)), SB.say(d)]);
      txt = 'simuler le lancer d\'un dé à six faces : le lutin doit dire un nombre entier entre 1 et 6'; txtR = 'изображать бросок шестигранного кубика: спрайт должен говорить целое число от 1 до 6';
      pal = ['flag', 'set', 'say', 'rand']; why = '«nombre aléatoire entre 0 et 6» может выдать 0 — такой грани у кубика нет. Нужно «nombre aléatoire entre 1 et 6».';
    } else if (B === 1) {
      const k = r.ri(3, 5);
      ref = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6))].concat(G(SB.gt(d, k - 1)))); buggy = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6))].concat(G(SB.gt(d, k))));
      txt = 'dire « Gagné ! » si le dé tombe sur ' + k + ' ou plus, et « Perdu ! » sinon'; txtR = 'говорить «Gagné !», если на кубике выпало ' + k + ' или больше, иначе «Perdu !»';
      pal = ['flag', 'set', 'say', 'rand', 'ifelse', 'gt', 'lt', 'eq', 'or', 'not']; why = 'Условие «dé > ' + k + '» не выполняется при dé = ' + k + ', а ' + k + ' — выигрыш. Для целых чисел «' + k + ' или больше» — это «dé > ' + (k - 1) + '» (или «(dé > ' + k + ') ou (dé = ' + k + ')»).';
    } else if (B === 2) {
      ref = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6))].concat(G(SB.eq(SB.mod(d, 2), 0)))); buggy = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6))].concat(G(SB.eq(SB.mod(d, 2), 1))));
      txt = 'dire « Gagné ! » si le dé tombe sur un nombre pair, et « Perdu ! » sinon'; txtR = 'говорить «Gagné !», если на кубике выпало чётное число, иначе «Perdu !»';
      pal = ['flag', 'set', 'say', 'rand', 'ifelse', 'eq', 'mod']; why = '«dé modulo 2» — остаток от деления на 2: у чётного числа он равен 0, у нечётного — 1. Условие «(dé modulo 2) = 1» отбирает нечётные числа; нужно «= 0».';
    } else {
      const s = r.ri(5, 9), a = SB.v('a'), b = SB.v('b');
      ref = SB.prog([SB.flag(), SB.set('a', SB.rand(1, 6)), SB.set('b', SB.rand(1, 6))].concat(G(SB.eq(SB.add(a, b), s)))); buggy = SB.prog([SB.flag(), SB.set('a', SB.rand(1, 6)), SB.set('b', SB.rand(1, 6))].concat(G(SB.eq(SB.add(a, a), s))));
      txt = 'lancer deux dés et dire « Gagné ! » si la somme des deux nombres obtenus est égale à ' + s + ', et « Perdu ! » sinon'; txtR = 'бросать два кубика и говорить «Gagné !», если сумма выпавших чисел равна ' + s + ', иначе «Perdu !»';
      pal = ['flag', 'set', 'say', 'rand', 'ifelse', 'eq', 'add']; vars = ['a', 'b']; tests = [...Array(40).keys()].map(i => ({ seed: 100 + i }));
      why = 'В условии стоит «a + a»: второй кубик b не участвует. Нужно «(a + b) = ' + s + '».';
    }
    return { q: scL('Le script ci-dessous doit ' + txt + '. Il contient une erreur. La corriger.', 'Скрипт ниже должен ' + txtR + '. В нём ошибка. Исправь её.'),
      ans: SCRX(buggy, ref, { pal, vars, what: ['say'], tests }), sol: [why, 'Исправленный скрипт проверяется на многих запусках: при тех же случайных числах он должен говорить то же, что и правильный.'] };
  } });

/* =====================================================================================================
   al.debug — find and correct a mistake in a script
   ===================================================================================================== */
/* a regular polygon with n sides drawn from (x0 ; y0), heading right (k repeats, turn t, swap: the turn before the move) */
function scPolyProg(x0, y0, n, L, t, dir, k, swap) {
  const mv = SB.move(L), tu = SB[dir || 'turnL'](t);
  return SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.repeat(k == null ? n : k, swap ? [tu, mv] : [mv, tu]), SB.pu()]);
}
const scSameDraw = (a, b) => { const A = scRun(a), B = scRun(b); return !A.err && !B.err && scDraw(A) === scDraw(B); };
const scTurnFr = d => '« tourner ' + (d === 'turnL' ? '↺' : '↻') + ' »';
const scTurnR = d => '«tourner ' + (d === 'turnL' ? '↺' : '↻') + '»';
/* «≥» and «≤» with integers: the situations (g — the gender of the subject) */
const SC_GE = [
  [{ ask: 'Quelle est ta note ?', y: 'Admis', no: 'Refusé', s: 'la note saisie', sr: 'введённая оценка', g: 'f', lo: 8, hi: 12 },
    { ask: 'Quel âge as-tu ?', y: 'Bienvenue', no: 'Trop jeune', s: 'l\'âge saisi', sr: 'введённый возраст', g: 'm', lo: 10, hi: 16 }],
  [{ ask: 'Quel âge as-tu ?', y: 'Tarif réduit', no: 'Plein tarif', s: 'l\'âge saisi', sr: 'введённый возраст', g: 'm', lo: 10, hi: 16 },
    { ask: 'Combien d\'erreurs as-tu faites ?', y: 'Bravo', no: 'Recommence', s: 'le nombre d\'erreurs saisi', sr: 'введённое число ошибок', g: 'n', lo: 2, hi: 5 }],
  [{ ask: 'Quel âge as-tu ?', y: 'Inscription possible', no: 'Inscription impossible', s: 'l\'âge saisi', sr: 'введённый возраст', g: 'm', lo: 10, hi: 15, wd: [2, 3] },
    { ask: 'Combien de points as-tu ?', y: 'Niveau 2', no: 'Autre niveau', s: 'le nombre de points saisi', sr: 'введённое число очков', g: 'n', lo: 20, hi: 40, wd: [5, 10] }]];

topic({ id: 'al.debug', ch: 'al', lvl: 2, calc: false, variants: 5, inter: [3, 4],
  ru: 'Найти и исправить ошибку в скрипте', fr: 'Trouver et corriger une erreur',
  hints: [
    'Сначала выясни, что скрипт делает на самом деле: пройди его по шагам (или нарисуй, что получится) и сравни с тем, что нужно.',
    'Частые ошибки: поворот на угол фигуры вместо 180° минус этот угол; на один повтор меньше или больше; ↺ вместо ↻; «mettre» вместо «ajouter»; строгий знак «>» там, где нужно «больше или равно».',
    'Проверь исправление: выполни исправленный скрипт ещё раз с тем же числом (или нарисуй фигуру) — получилось то, что нужно?'],
  gen(r, vi) {
    const w = scWho(r);
    if (vi === 0) {   /* which change gives the figure */
      let n, L, t, x0, y0, bug, bp, buggy, target, mods, right;
      for (let g = 0; g < 80; g++) {
        n = r.pick([3, 5, 6, 8]); L = n >= 6 ? r.pick([40, 50]) : r.pick([60, 70, 80]); t = 360 / n;
        [x0, y0] = scCentre(scPolyProg(0, 0, n, L, t)); target = scPolyProg(x0, y0, n, L, t);
        bug = r.pick(['ang', 'cnt', 'dir', 'len']); bp = { L, t, dir: 'turnL', k: n };
        if (bug === 'ang') bp.t = 180 - t; if (bug === 'cnt') bp.k = n - 1; if (bug === 'dir') bp.dir = 'turnR'; if (bug === 'len') bp.L = L + r.pick([-20, -10, 10, 20]);
        const P = o => { const q = Object.assign({}, bp, o); return scPolyProg(x0, y0, n, q.L, q.t, q.dir, q.k, q.swap); }, oth = bp.dir === 'turnL' ? 'turnR' : 'turnL';
        buggy = P({});
        const repl = (a, b, blk) => ({ fr: 'Remplacer ' + a + ' par ' + b + ' dans le bloc « ' + blk + ' ».', ru: 'Заменить ' + a + ' на ' + b + ' в блоке «' + blk + '».' });
        right = Object.assign({ p: P({ ang: { t }, cnt: { k: n }, dir: { dir: 'turnL' }, len: { L } }[bug]) },
          { ang: repl(bp.t, t, 'tourner'), cnt: repl(bp.k, n, 'répéter'), dir: { fr: 'Remplacer « tourner ↻ » par « tourner ↺ ».', ru: 'Заменить «tourner ↻» на «tourner ↺».' }, len: repl(bp.L, L, 'avancer') }[bug]);
        const cands = [Object.assign({ p: P({ k: bp.k + 1 }) }, repl(bp.k, bp.k + 1, 'répéter')), Object.assign({ p: P({ t: 180 - bp.t }) }, repl(bp.t, 180 - bp.t, 'tourner')),
          { p: P({ dir: oth }), fr: 'Remplacer ' + scTurnFr(bp.dir) + ' par ' + scTurnFr(oth) + '.', ru: 'Заменить ' + scTurnR(bp.dir) + ' на ' + scTurnR(oth) + '.' },
          Object.assign({ p: P({ L: bp.L * 2 }) }, repl(bp.L, bp.L * 2, 'avancer')),
          { p: P({ swap: true }), fr: 'Placer le bloc « tourner » avant le bloc « avancer », dans la boucle.', ru: 'Поставить блок «tourner» перед блоком «avancer» внутри цикла.' }];
        const seen = new Set([right.fr]); mods = [];
        for (const m of r.sh(cands)) { if (seen.has(m.fr) || scSameDraw(m.p, target) || !scOnStage(m.p)) continue; seen.add(m.fr); mods.push(m); if (mods.length === 3) break; }
        if (scSameDraw(right.p, target) && !scSameDraw(buggy, target) && mods.length === 3 && scOnStage(buggy) && scOnStage(target)) break;
      }
      const it = 180 - t, fig = scrFig(buggy) + scPolyFig(scRun(target), { segs: [[0, L + ' pas']], start: true, noNames: true, h: 170 });
      return { q: scL(w.n + ' veut que le lutin trace ' + SC_POLY[n][0] + ' de côté ' + L + ' pas, comme sur la figure ci-dessous (le point indique le départ du lutin, orienté vers la droite). Son script contient une erreur. Quelle modification permet de la corriger ?',
        w.n + ' хочет, чтобы спрайт нарисовал ' + SC_POLY[n][1] + ' со стороной ' + L + ' шагов, как на рисунке ниже (точка — место старта, спрайт смотрит вправо). В скрипте ошибка. Какое изменение её исправляет?'),
        fig, ans: MQ(r, [scL(right.fr, right.ru)].concat(mods.map(m => scL(m.fr, m.ru))), 0), run: buggy, sol: [
          'Нужно: ' + SC_POLY[n][1] + ' — ' + n + ' сторон по ' + L + ' шагов, поворот 360° ÷ ' + n + ' = ' + t + '° ' + scTurnHow('turnL') + ': фигура лежит над стартовой стороной.',
          { ang: 'В скрипте поворот ' + it + '° — это угол самой фигуры, а спрайт должен поворачивать на 180° − ' + it + '° = ' + t + '°.', cnt: 'В скрипте «répéter ' + (n - 1) + ' fois»: спрайт рисует только ' + (n - 1) + ' ' + scPl(n - 1, 'сторону', 'стороны', 'сторон') + ' и не замыкает фигуру.',
            dir: 'В скрипте «tourner ↻»: спрайт поворачивает по часовой стрелке, и фигура получается под стартовой стороной, а нужна над ней.', len: 'В скрипте стороны по ' + bp.L + ' шагов, а нужно ' + L + '.' }[bug],
          'Остальные изменения не дают нужную фигуру — это видно, если запустить изменённый скрипт.'] };
    }
    if (vi === 1) {   /* which line is wrong */
      const i = r.ri(0, 2);   /* the wrong line: 4, 5 or 6, each as often */
      let steps, j, ref, buggy, Xs = [];
      for (let g = 0; g < 80; g++) {
        steps = scSteps(r, 3, 0); j = r.ri(0, 1); ref = scCalcProg(steps);
        buggy = scrCopy(ref); buggy.s[3 + i] = scrCopy(steps[i].bad[j][0]);
        Xs = [2, 3, 4, 5, 6, 7].filter(x => scrCmp(scSaid(scRun(ref, { inputs: [x] })), scSaid(scRun(buggy, { inputs: [x] }))) !== 0);
        if (!scSameSay(buggy, ref) && Xs.length) break;
      }
      const X = r.pick(Xs), good = scSaid(scRun(ref, { inputs: [X] })), bad = scSaid(scRun(buggy, { inputs: [X] }));
      return { q: scL(w.n + ' veut un script qui réalise le programme de calcul ci-dessous, puis dit le résultat. Une seule ligne de son script est fausse. Laquelle ?',
        w.n + ' хочет скрипт, который выполняет программу вычислений ниже и говорит результат. В скрипте неверна ровно одна строка. Какая?'),
        fig: scCalcTbl(steps) + scrFig(buggy, { num: true }), ans: MQF([4, 5, 6].map(k => scL('Ligne ' + k, 'Строка ' + k)), i), run: buggy, sol: [
          'Строки 2 и 3 спрашивают число и кладут его в «résultat». Дальше строки 4, 5 и 6 должны выполнять шаги программы по порядку.',
          'Шаг «' + steps[i].fr + '» — строка ' + (i + 4) + ': там стоит «' + scBlk(steps[i].bad[j][0]) + '» — ' + steps[i].bad[j][1] + '. Нужно «' + scBlk(steps[i].b(steps[i].k)) + '».',
          'Проверка с числом ' + X + ': по программе получается ' + scVal(good) + ', а скрипт говорит ' + scVal(bad) + '.'] };
    }
    if (vi === 2) {   /* no «≥» in Scratch */
      const T = r.ri(0, 2), C = r.pick(SC_GE[T]), e = C.g === 'f' ? 'e' : '', S = r.ri(C.lo, C.hi), wd = C.wd || [2, 3], A = r.ri(C.lo, C.hi - wd[1]), B = A + r.ri(wd[0], wd[1]);
      const eqR = C.g === 'f' ? 'равна' : C.g === 'm' ? 'равен' : 'равно';
      let cond, key, cf, cr, tests, sol;
      if (T === 0) {
        cond = SB.gt(SB.ans(), SB.q('a')); key = { a: S - 1 }; cf = 'supérieur' + e + ' ou égal' + e + ' à ' + S; cr = 'больше или ' + eqR + ' ' + S;
        tests = [S - 2, S - 1, S, S + 1, S + 4].map(x => ({ inputs: [x] }));
        sol = ['«Больше или равно ' + S + '» для целых чисел — это ' + S + ', ' + (S + 1) + ', ' + (S + 2) + '… то есть все числа, которые строго больше ' + (S - 1) + '.',
          '① = ' + (S - 1) + ': условие «réponse > ' + (S - 1) + '» верно ровно для этих чисел. Ловушка — ' + S + ': «réponse > ' + S + '» не пропустит само число ' + S + '.'];
      } else if (T === 1) {
        cond = SB.lt(SB.ans(), SB.q('a')); key = { a: S + 1 }; cf = 'inférieur' + e + ' ou égal' + e + ' à ' + S; cr = 'меньше или ' + eqR + ' ' + S;
        tests = [S - 3, S - 1, S, S + 1, S + 2].map(x => ({ inputs: [x] }));
        sol = ['«Меньше или равно ' + S + '» для целых чисел — это ' + S + ', ' + (S - 1) + ', ' + (S - 2) + '… то есть все числа, которые строго меньше ' + (S + 1) + '.',
          '① = ' + (S + 1) + ': условие «réponse < ' + (S + 1) + '» верно ровно для этих чисел. Ловушка — ' + S + ': «réponse < ' + S + '» не пропустит само число ' + S + '.'];
      } else {
        cond = SB.and(SB.gt(SB.ans(), SB.q('a')), SB.lt(SB.ans(), SB.q('b'))); key = { a: A - 1, b: B + 1 }; cf = 'compris' + e + ' entre ' + A + ' et ' + B + ' (' + A + ' et ' + B + ' compris)'; cr = 'от ' + A + ' до ' + B + ' включительно';
        tests = [A - 2, A - 1, A, A + 1, B, B + 1, B + 2].map(x => ({ inputs: [x] }));
        sol = ['Нужны целые числа от ' + A + ' до ' + B + ' включительно. В условии «(réponse > ①) et (réponse < ②)» оба знака строгие, поэтому границы берём на единицу шире.',
          '① = ' + (A - 1) + ' (первое подходящее число — ' + A + '), ② = ' + (B + 1) + ' (последнее подходящее — ' + B + '). Ловушка — ① = ' + A + ' и ② = ' + B + ': тогда сами ' + A + ' и ' + B + ' не подходят.'];
      }
      const prog = SB.prog([SB.flag(), SB.ask(C.ask), SB.ifelse(cond, [SB.say(C.y)], [SB.say(C.no)])]), ref = scrFill(prog, key);
      return { q: scL('Le lutin doit dire « ' + C.y + ' » si ' + C.s + ' est ' + cf + ', et « ' + C.no + ' » sinon. On saisit uniquement des nombres entiers. Dans Scratch, il n\'y a pas de bloc « ≥ » ni de bloc « ≤ ». Par quel' + (T === 2 ? 's nombres' : ' nombre') + ' faut-il remplacer ' + (T === 2 ? '① et ②' : '①') + ' ?',
        'Спрайт должен говорить «' + C.y + '», если ' + C.sr + ' ' + cr + ', иначе «' + C.no + '». Вводят только целые числа. В Scratch нет блоков «≥» и «≤». Как' + (T === 2 ? 'ими числами' : 'им числом') + ' нужно заменить ' + (T === 2 ? '① и ②' : '①') + '?'),
        ans: SCRF(prog, key, { what: ['say'], tests }), run: ref, sol: sol.concat(['Проверь границы: в «Посмотреть, как выполняется» введи ' + (T === 2 ? A + ', потом ' + B : S) + ' — спрайт должен сказать «' + C.y + '».']) };
    }
    if (vi === 3) {   /* correct a drawing script in the editor */
      const B = r.ri(0, 2); let ref, buggy, why, fig, pal, vars = [], grid = false;
      if (B === 0) {   /* the angle of the figure instead of the turn */
        const n = r.pick([3, 5, 6]), L = n === 6 ? 50 : 70, t = 360 / n, [x0, y0] = scCentre(scPolyProg(0, 0, n, L, t));
        ref = scPolyProg(x0, y0, n, L, t); buggy = scPolyProg(x0, y0, n, L, 180 - t);
        fig = scPolyFig(scRun(ref), { segs: [[0, L + ' pas']], start: true, noNames: true, h: 170 }); pal = ['flag', 'clear', 'pd', 'pu', 'move', 'turnL', 'turnR', 'repeat', 'goto', 'point'];
        why = 'В скрипте поворот ' + (180 - t) + '° — это угол самой фигуры. Спрайт поворачивает на угол, на который меняется направление движения: 180° − ' + (180 - t) + '° = ' + t + '°.';
      } else if (B === 1) {   /* a spiral: «ajouter» before «avancer» */
        const a = 10 * r.ri(1, 2), s = 10 * r.ri(1, 2), k = r.ri(5, 7), mk = (x0, y0, body) => SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.set('côté', a), SB.repeat(k, body), SB.pu()]);
        const good = () => [SB.move(SB.v('côté')), SB.turnL(90), SB.change('côté', s)], [x0, y0] = scCentre(mk(0, 0, good()));
        ref = mk(x0, y0, good()); buggy = mk(x0, y0, [SB.change('côté', s), SB.move(SB.v('côté')), SB.turnL(90)]);
        fig = scrDrawing(scRun(ref), { grid: 10, start: [x0, y0], h: 220 }); pal = ['flag', 'clear', 'pd', 'pu', 'move', 'turnL', 'turnR', 'repeat', 'goto', 'point', 'set', 'change']; vars = ['côté']; grid = true;
        why = 'На образце первый отрезок — ' + a + ' шагов. В скрипте «ajouter ' + s + ' à côté» стоит до «avancer», поэтому первый отрезок получается ' + (a + s) + ' шагов. Блок «ajouter» нужно поставить после «avancer»' + (a >= s ? ' (или начать с «mettre côté à ' + (a - s) + '»)' : '') + '.';
      } else {   /* a dashed line: the pen is never raised */
        const k = r.ri(4, 6), a = r.pick([20, 30]), b = r.pick([10, 20]), x0 = -10 * Math.round(((k - 1) * (a + b) + a) / 20);
        ref = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, 0), SB.point(90), SB.repeat(k, [SB.pd(), SB.move(a), SB.pu(), SB.move(b)])]);
        buggy = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, 0), SB.point(90), SB.repeat(k, [SB.pd(), SB.move(a), SB.move(b)])]);
        fig = scrDrawing(scRun(ref), { grid: 10, start: [x0, 0], h: 90 }); pal = ['flag', 'clear', 'pd', 'pu', 'move', 'turnL', 'turnR', 'repeat', 'goto', 'point']; grid = true;
        why = 'В скрипте перо опускается, но ни разу не поднимается: линия получается сплошной. После «avancer de ' + a + ' pas» нужен «relever le stylo» — тогда следующие ' + b + ' шагов спрайт пройдёт без следа.';
      }
      return { q: scL(w.n + ' a écrit le script ci-dessous pour tracer la figure ci-dessous (le point indique le départ du lutin' + (grid ? ' ; un carreau représente 10 pas' : '') + '). Son script contient une erreur. La corriger.',
        w.n + ' написал' + (w.f ? 'а' : '') + ' скрипт ниже, чтобы нарисовать фигуру ниже (точка — место старта спрайта' + (grid ? '; одна клетка — 10 шагов' : '') + '). В скрипте ошибка. Исправь её.'),
        fig, ans: SCRX(buggy, ref, { pal, vars }), sol: [why, 'Запусти исправленный скрипт: рисунок должен совпасть с образцом.'] };
    }
    /* vi 4: correct a calculation script in the editor */
    let steps, ref, buggy, i, j;
    for (let g = 0; g < 80; g++) { steps = scSteps(r, 3, 0); i = r.ri(0, 2); j = r.ri(0, 1); ref = scCalcProg(steps); buggy = scrCopy(ref); buggy.s[3 + i] = scrCopy(steps[i].bad[j][0]); if (!scSameSay(buggy, ref)) break; }
    return { q: scL(w.n + ' veut un script qui réalise le programme de calcul ci-dessous, puis dit le résultat. Son script contient une erreur. La corriger.', w.n + ' хочет скрипт, который выполняет программу вычислений ниже и говорит результат. В скрипте ошибка. Исправь её.'),
      fig: scCalcTbl(steps), ans: SCRX(buggy, ref, { pal: ['flag', 'ask', 'answer', 'set', 'change', 'say', 'add', 'sub', 'mul'], vars: ['résultat'], what: ['last'], tests: SC_IN }), sol: [
        'Шаг «' + steps[i].fr + '»: в скрипте стоит «' + scBlk(steps[i].bad[j][0]) + '» — ' + steps[i].bad[j][1] + '. Нужно «' + scBlk(steps[i].b(steps[i].k)) + '».',
        'Исправленный скрипт проверяется с числами 3, −2, 0,5 и 10: он должен говорить то же, что программа вычислений.'] };
  } });

/* =====================================================================================================
   Уроки «с нуля»: the stage → moving → the pen → loops → variables → conditions and chance → own blocks
   ===================================================================================================== */
/* the four directions of «s'orienter à» around the sprite */
function scCompassFig() {
  const cx = 170, cy = 112, R = 66;
  let h = '';
  [[0, '0'], [90, '90'], [180, '180'], [-90, nf(-90)]].forEach(([d, t]) => {
    const ux = Math.sin(d * Math.PI / 180), uy = -Math.cos(d * Math.PI / 180), ex = cx + R * ux, ey = cy + R * uy;
    h += scLn(cx + 24 * ux, cy + 24 * uy, ex, ey, 'fl');
    h += '<polygon points="' + [[ex + 9 * ux, ey + 9 * uy], [ex - 5 * uy, ey + 5 * ux], [ex + 5 * uy, ey - 5 * ux]].map(p => fx(p[0], 1) + ',' + fx(p[1], 1)).join(' ') + '" class="fpt"/>';
    h += scTx(cx + (R + 30) * ux, cy + (R + 24) * uy + 5, t, 'ftx', 'middle');
  });
  return svgFig(340, 224, h + scSpr(cx, cy, 90), 'directions');
}
/* an equilateral triangle: the angle of the figure (60°) and the turn of the sprite (120°) at the same vertex */
function scTurnFig() {
  const A = [50, 172], B = [210, 172], C = [130, 172 - 80 * Math.sqrt(3)], E = [300, 172];
  const P = (c, r, a) => [c[0] + r * Math.cos(a * Math.PI / 180), c[1] - r * Math.sin(a * Math.PI / 180)];
  const arc = (c, r, a1, a2, cls) => { const p = P(c, r, a1), q = P(c, r, a2); return '<path d="M' + fx(p[0], 1) + ',' + fx(p[1], 1) + 'A' + r + ',' + r + ' 0 0 0 ' + fx(q[0], 1) + ',' + fx(q[1], 1) + '" class="' + cls + '"/>'; };
  const arrow = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return '<polygon points="' + [[m[0] + 7 * ux, m[1] + 7 * uy], [m[0] - 5 * ux - 5 * uy, m[1] - 5 * uy + 5 * ux], [m[0] - 5 * ux + 5 * uy, m[1] - 5 * uy - 5 * ux]].map(z => fx(z[0], 1) + ',' + fx(z[1], 1)).join(' ') + '" class="fpt"/>'; };
  let h = scLn(A[0], A[1], B[0], B[1]) + scLn(B[0], B[1], C[0], C[1]) + scLn(C[0], C[1], A[0], A[1]) + scLn(B[0], B[1], E[0], E[1], 'fdash');
  h += arrow(A, B) + arrow(B, C) + arrow(C, A) + arc(B, 18, 120, 180, 'fang') + arc(B, 34, 0, 120, 'fang');
  const l1 = P(B, 34, 152), l2 = P(B, 52, 58);
  h += scTx(l1[0], l1[1] + 5, '60°', 'ftm', 'middle') + scTx(l2[0], l2[1] + 5, '120°', 'ftx', 'middle') + scDot(A[0], A[1], 4.5) + scTx(A[0] - 4, A[1] + 22, 'Départ', 'ftm', 'start');
  return svgFig(340, 200, h, 'triangle');
}
const SC_D4 = { 0: ['Vers le haut', 'Вверх'], 90: ['Vers la droite', 'Вправо'], 180: ['Vers le bas', 'Вниз'], 270: ['Vers la gauche', 'Влево'] };
const scD360 = d => ((Math.round(d) % 360) + 360) % 360;
const scCap = s => s[0].toUpperCase() + s.slice(1);
const scPar = x => (x < 0 ? '(' + fx(x) + ')' : fx(x));                     /* a number in a formula: (−30) */
/* Russian genitive names of the regular polygons */
const SC_POLY_G = { 3: 'равностороннего треугольника', 4: 'квадрата', 5: 'правильного пятиугольника', 6: 'правильного шестиугольника', 8: 'правильного восьмиугольника', 10: 'правильного десятиугольника' };

lecon({ id: 'lc.al.scene', ch: 'al', ru: 'Сцена и координаты', fr: 'La scène et les coordonnées', steps: [
  { t: ['**Scratch** — язык программирования из цветных **блоков**. Блоки складывают друг под друга в **скрипт** («un script»), и компьютер выполняет их по очереди, сверху вниз. Команды выполняет персонаж — **спрайт**, по-французски «le lutin». У нас это птичка.',
    'Скрипт начинается с блока «quand drapeau est cliqué» — «когда нажат зелёный флажок»: нажали флажок — блоки под ним выполняются. Подписи блоков в заданиях бревета — по-французски, как в Scratch с французским языком.'] },
  { t: 'Спрайт двигается по **сцене** («la scène») — прямоугольнику 480 × 360 шагов с осями координат. Положение спрайта — две координаты: **абсцисса x** («l\'abscisse») — по горизонтали, от −240 у левого края до 240 у правого; **ордината y** («l\'ordonnée») — по вертикали, от −180 внизу до 180 вверху. Центр сцены — точка (0 ; 0). На рисунке точки A (−160 ; 100) и B (120 ; −60): сначала x, потом y, как в тетради.',
    fig: scPlane({ x0: -240, x1: 240, y0: -180, y1: 180, g: 40, lab: 80, pts: [[-160, 100, 'A'], [120, -60, 'B']] }) },
  { t: 'Блок «aller à x: … y: …» сразу ставит спрайт в точку с этими координатами. Нажимай «Шаг» и следи за строкой под сценой: там x и y спрайта.',
    scr: SB.prog([SB.flag(), SB.goto(-160, 100), SB.goto(120, 100), SB.goto(120, -60), SB.goto(0, 0)]) },
  { t: 'Сдвинуть спрайт можно и не называя точку. «ajouter 50 à x» — x увеличивается на 50: спрайт сдвигается на 50 шагов вправо; «ajouter -50 à x» — на 50 влево. «ajouter 30 à y» — вверх, «ajouter -30 à y» — вниз. «mettre x à 100» — x становится равным 100, а y не меняется.',
    scr: SB.prog([SB.flag(), SB.goto(0, 0), SB.chx(50), SB.chy(30), SB.chx(-120), SB.setx(100)]) },
  { task: r => {
    let x0, y0, c, x, y;
    do { x0 = 10 * r.nz(-18, 18); y0 = 10 * r.nz(-14, 14); c = 10 * r.nz(-15, 15); x = x0 + c; y = y0; } while (Math.abs(x) < 30 || Math.abs(y) < 30 || Math.abs(x) > 220);
    const prog = SB.prog([SB.flag(), SB.goto(x0, y0), SB.chx(c)]), S = scRun(prog); x = scrSnap(S.x); y = scrSnap(S.y);
    const opts = [['En haut à droite', 'Вверху справа'], ['En haut à gauche', 'Вверху слева'], ['En bas à droite', 'Внизу справа'], ['En bas à gauche', 'Внизу слева']], k = (y > 0 ? 0 : 2) + (x > 0 ? 0 : 1);
    return { q: scL('Le lutin exécute le script ci-dessous. À la fin, dans quelle partie de la scène se trouve-t-il ?', 'Спрайт выполняет скрипт ниже. В какой части сцены он окажется в конце?'),
      fig: scrFig(prog), ans: MQF(opts.map(o => scL(o[0], o[1])), k), run: prog, sol: [
        '«aller à x: ' + x0 + ' y: ' + y0 + '» ставит спрайт в точку ' + scP(x0, y0) + '. «ajouter ' + c + ' à x» меняет только x: ' + nf(x0) + ' + ' + (c < 0 ? '(' + nf(c) + ')' : c) + ' = ' + nf(x) + '.',
        'x = ' + nf(x) + (x > 0 ? ' > 0 — правее центра' : ' < 0 — левее центра') + ', y = ' + nf(y) + (y > 0 ? ' > 0 — выше центра' : ' < 0 — ниже центра') + ': спрайт ' + opts[k][1].toLowerCase() + '.'] };
  } },
  { task: r => {
    let x0, y0, a, b, S, prog;
    do { x0 = 10 * r.ri(-15, 15); y0 = 10 * r.ri(-12, 12); a = 10 * r.nz(-8, 8); b = 10 * r.nz(-8, 8); prog = SB.prog([SB.flag(), SB.goto(x0, y0), SB.chx(a), SB.chy(b)]); S = scRun(prog); } while (!scOnStage(prog) || Math.abs(S.x) > 200 || Math.abs(S.y) > 150);
    return { q: scL('Quelles sont les coordonnées du lutin à la fin du script ci-dessous ?', 'Какие координаты будут у спрайта в конце скрипта ниже?'),
      fig: scrFig(prog), ans: multi([scL('abscisse x :', 'абсцисса x:'), N(scrSnap(S.x))], [scL('ordonnée y :', 'ордината y:'), N(scrSnap(S.y))]), run: prog, sol: scWalkRu(prog).concat(['Координаты в конце: ' + scP(scrSnap(S.x), scrSnap(S.y)) + '.']) };
  } },
  { task: r => {
    let x0, y0, x1; do { x0 = 10 * r.ri(-15, 15); y0 = 10 * r.ri(-10, 10); x1 = 10 * r.ri(-15, 15); } while (Math.abs(x1 - x0) < 30);
    const prog = SB.prog([SB.flag(), SB.goto(x0, y0), SB.chx(SB.q('a'))]), key = { a: x1 - x0 };
    return { q: scL('Le lutin doit arriver au point ' + scP(x1, y0) + '. Par quel nombre faut-il remplacer ① ?', 'Спрайт должен прийти в точку ' + scP(x1, y0) + '. Каким числом нужно заменить ①?'),
      ans: SCRF(prog, key, { what: ['pos'] }), run: scrFill(prog, key), sol: [
        'После «aller à» спрайт в точке ' + scP(x0, y0) + '. Ордината уже нужная, меняется только абсцисса: от ' + nf(x0) + ' до ' + nf(x1) + '.',
        ['На сколько сдвинуться:', fx(x1) + '-' + scPar(x0) + '=' + fx(x1 - x0)],
        x1 - x0 < 0 ? 'Число отрицательное: спрайт сдвигается влево.' : 'Число положительное: спрайт сдвигается вправо.'] };
  } }] });

lecon({ id: 'lc.al.mouvement', ch: 'al', ru: 'Движение и повороты', fr: 'Avancer et tourner', steps: [
  { t: 'Спрайт всегда смотрит в какую-то сторону — это его **направление** («la direction»), в градусах: 90 — вправо, −90 — влево, 0 — вверх, 180 — вниз (углы отсчитывают от направления «вверх» по часовой стрелке, как на компасе). Блок «s\'orienter à 90» поворачивает спрайт вправо, куда бы он ни смотрел до этого.',
    fig: scCompassFig() },
  { t: ['«avancer de 50 pas» — спрайт проходит 50 шагов туда, куда смотрит. Шаг — это единица координат: смотрит вправо — x растёт на 50, смотрит вниз — y уменьшается на 50.',
    '«tourner ↻ de 90 degrés» — поворот по часовой стрелке (направо), «tourner ↺ de 90 degrés» — против часовой (налево). Поворот отсчитывается от того, куда спрайт смотрит сейчас. Нажимай «Шаг» и следи под сценой за x, y и direction.'],
    scr: SB.prog([SB.flag(), SB.goto(-100, -60), SB.point(90), SB.move(150), SB.turnL(90), SB.move(100), SB.turnL(90), SB.move(80), SB.turnR(90), SB.move(40)]) },
  { t: 'Повороты складываются: два раза «tourner ↻ de 90 degrés» — то же, что «tourner ↻ de 180 degrés», спрайт развернулся назад. Четыре поворота по 90° в одну сторону — полный оборот, 360°: спрайт снова смотрит туда же, куда в начале. Это пригодится для многоугольников.' },
  { task: r => {
    const n = r.ri(2, 3), turns = [];
    for (let i = 0; i < n; i++) turns.push(SB[r.pick(['turnR', 'turnL'])](r.pick([90, 90, 180])));
    const prog = SB.prog([SB.flag(), SB.point(90)].concat(turns)), dd = scD360(scRun(prog).d), keys = [0, 90, 180, 270];
    return { q: scL('Le lutin exécute le script ci-dessous. Vers où est-il orienté à la fin ?', 'Спрайт выполняет скрипт ниже. Куда он смотрит в конце?'),
      fig: scrFig(prog), ans: MQF(keys.map(k => scL(SC_D4[k][0], SC_D4[k][1])), keys.indexOf(dd)), run: prog, sol: scWalkRu(prog).concat([
        '↻ — поворот по часовой стрелке, ↺ — против. В конце спрайт смотрит ' + SC_D4[dd][1].toLowerCase() + '.']) };
  } },
  { task: r => {
    let prog;
    do { const d0 = r.pick([0, 90, 180, -90]), a = 10 * r.ri(3, 10), t = r.pick(['turnR', 'turnL']), b = 10 * r.ri(2, 8); prog = SB.prog([SB.flag(), SB.goto(0, 0), SB.point(d0), SB.move(a), SB[t](90), SB.move(b)]); } while (!scOnStage(prog));
    const S = scRun(prog);
    return { q: scL('Quelles sont les coordonnées du lutin à la fin du script ci-dessous ?', 'Какие координаты будут у спрайта в конце скрипта ниже?'),
      fig: scrFig(prog), ans: multi([scL('abscisse x :', 'абсцисса x:'), N(scrSnap(S.x))], [scL('ordonnée y :', 'ордината y:'), N(scrSnap(S.y))]), run: prog, sol: scWalkRu(prog) };
  } },
  { task: r => {
    const d = r.pick([0, 90, 180, -90]), L = 10 * r.ri(4, 9), x1 = Math.round(L * Math.sin(d * Math.PI / 180)), y1 = Math.round(L * Math.cos(d * Math.PI / 180));
    const prog = SB.prog([SB.flag(), SB.goto(0, 0), SB.point(SB.q('a')), SB.move(L)]), key = { a: d };
    return { q: scL('Le lutin part du point (0 ; 0). Il doit arriver au point ' + scP(x1, y1) + '. Par quel nombre faut-il remplacer ① ?', 'Спрайт начинает в точке (0 ; 0). Он должен прийти в точку ' + scP(x1, y1) + '. Каким числом нужно заменить ①?'),
      ans: SCRF(prog, key, { what: ['pos'] }), run: scrFill(prog, key), sol: [
        'Точка ' + scP(x1, y1) + ' — на ' + L + ' шагов ' + scDir(d) + ' от (0 ; 0): ' + (x1 ? 'меняется x, y остаётся 0.' : 'меняется y, x остаётся 0.'),
        'Значит, перед «avancer de ' + L + ' pas» спрайт должен смотреть ' + scDir(d) + ': «s\'orienter à ' + d + '».'] };
  } }] });

lecon({ id: 'lc.al.stylo', ch: 'al', ru: 'Перо: спрайт рисует', fr: 'Le stylo', steps: [
  { t: ['Чтобы спрайт рисовал, у него есть **перо** («le stylo», категория «Stylo»). «stylo en position d\'écriture» — перо опущено: двигаясь, спрайт оставляет след. «relever le stylo» — перо поднято: спрайт перемещается без следа. Повороты ничего не рисуют.',
    '«effacer tout» стирает всё, что нарисовано на сцене; спрайт и перо при этом остаются, как были.'] },
  { t: 'Обычное начало рисующего скрипта: стереть всё, поднять перо, перейти в начальную точку, задать направление — и только потом опустить перо. Если перо опущено во время «aller à», спрайт нарисует лишний отрезок до начальной точки. Запусти скрипт по шагам: он рисует прямоугольник 120 × 60.',
    scr: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-60, -30), SB.point(90), SB.pd(), SB.move(120), SB.turnL(90), SB.move(60), SB.turnL(90), SB.move(120), SB.turnL(90), SB.move(60), SB.pu()]) },
  { t: 'Перо можно поднимать и опускать по дороге: так получается пунктир. Здесь спрайт рисует штрих 60 шагов, поднимает перо, проходит 30 шагов без следа, опускает перо — и так три раза.',
    scr: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-120, 0), SB.point(90), SB.pd(), SB.move(60), SB.pu(), SB.move(30), SB.pd(), SB.move(60), SB.pu(), SB.move(30), SB.pd(), SB.move(60), SB.pu()]) },
  { task: r => {
    const a = 10 * r.ri(3, 8), b = 10 * r.ri(1, 4), c = 10 * r.ri(2, 6), t = r.pick(['turnL', 'turnR']);
    const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-100, 0), SB.point(90), SB.pd(), SB.move(a), SB.pu(), SB.move(b), SB.pd(), SB[t](90), SB.move(c), SB.pu()]), len = Math.round(scLen(scRun(prog)));
    return { q: scL('Quelle est la longueur totale du trait tracé par le lutin ?', 'Какова общая длина линии, которую нарисует спрайт?'), fig: scrFig(prog), ans: N(len, { unit: 'pas' }), run: prog, sol: [
      'Перо опущено: «avancer de ' + a + ' pas» рисует отрезок длиной ' + a + '.', 'Перо поднято: ' + b + ' шагов без следа — они не считаются.',
      'Перо снова опущено: поворот ничего не рисует, «avancer de ' + c + ' pas» — отрезок длиной ' + c + '.', ['Всего:', a + '+' + c + '=' + len, 'шагов']] };
  } },
  { task: r => {
    const a = 10 * r.ri(4, 7), b = 10 * r.ri(2, 4), mk = body => SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-30, -40), SB.point(90)].concat(body, [SB.pu()]));
    const good = mk([SB.pd(), SB.move(a), SB.turnL(90), SB.pu(), SB.move(b), SB.pd(), SB.move(b)]);
    const bad = [{ p: mk([SB.pd(), SB.move(a), SB.turnL(90), SB.move(b), SB.move(b)]), why: 'перо ни разу не поднимали — вертикальная линия сплошная' },
      { p: mk([SB.pd(), SB.move(a), SB.turnR(90), SB.pu(), SB.move(b), SB.pd(), SB.move(b)]), why: 'спрайт повернул по часовой стрелке (↻) — вниз, а не вверх' },
      { p: mk([SB.move(a), SB.turnL(90), SB.pu(), SB.move(b), SB.pd(), SB.move(b)]), why: 'нет горизонтального отрезка — так было бы, если бы перо опустили только в конце' }];
    const k = r.ri(0, 3), list = r.sh(bad); list.splice(k, 0, { p: good }); const Ss = list.map(x => scRun(x.p)), Lt = 'ABCD';
    return { q: scL('Quel dessin obtient-on avec le script ci-dessous ? Le point indique le départ du lutin.', 'Какой рисунок получится по скрипту ниже? Точка — место старта спрайта.'),
      fig: scrFig(good) + scrDrawings(Ss, { start: [-30, -40], ch: 120 }), ans: MQF(['A', 'B', 'C', 'D'].map(x => scL(x, x)), k), run: good, sol: [
        'Перо опущено: отрезок ' + a + ' шагов вправо. Поворот ↺ на 90° — спрайт смотрит вверх.',
        'Перо поднято: ' + b + ' шагов вверх без следа. Перо опущено: ещё ' + b + ' шагов вверх — вертикальный отрезок с промежутком. Это рисунок ' + Lt[k] + '.',
        'Остальные: ' + list.map((x, i) => (x.why ? Lt[i] + ' — ' + x.why : '')).filter(Boolean).join('; ') + '.'] };
  } },
  { task: r => {
    const a = 10 * r.ri(3, 6), b = 10 * r.ri(2, 4), opts = r.sh([SB.pu(), SB.pd(), SB.clear()]), key = { a: opts.findIndex(o => o.o === 'pu') };
    const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-100, 0), SB.point(90), SB.pd(), SB.move(a), { q: 'a', t: 'b', opts }, SB.move(b), SB.pd(), SB.move(a), SB.pu()]), ref = scrFill(prog, key);
    return { q: scL('Quelle instruction faut-il placer en ① pour que le lutin trace la figure ci-dessous ? Le point indique le départ du lutin ; un carreau représente 10 pas.', 'Какой блок нужно поставить в ①, чтобы спрайт нарисовал фигуру ниже? Точка — место старта; одна клетка — 10 шагов.'),
      fig: scrDrawing(scRun(ref), { grid: 10, start: [-100, 0], h: 70 }), ans: SCRF(prog, key, { what: ['draw'] }), run: ref, sol: [
        'На рисунке два отрезка по ' + a + ' шагов и между ними промежуток ' + b + ' шагов: эти ' + b + ' шагов спрайт идёт без следа.',
        'Значит, перед «avancer de ' + b + ' pas» перо нужно поднять: в ① — «relever le stylo». С «stylo en position d\'écriture» линия была бы сплошной, а «effacer tout» стёр бы первый отрезок.'] };
  } }] });

lecon({ id: 'lc.al.boucles', ch: 'al', ru: 'Циклы и многоугольники', fr: 'Répéter : les boucles', steps: [
  { t: 'Чтобы не писать одни и те же блоки много раз, есть **цикл** «répéter 4 fois» (категория «Contrôle»): блоки внутри него выполняются 4 раза подряд, потом скрипт идёт дальше. Квадрат — это 4 раза «avancer de 80 pas» и «tourner ↺ de 90 degrés».',
    scr: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-40, -40), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(80), SB.turnL(90)]), SB.pu()]) },
  { t: ['В каждой вершине спрайт поворачивает не на угол фигуры, а на угол, на который меняется направление движения. Обойдя фигуру, он снова смотрит в начальную сторону — значит, все повороты вместе дают **360°**. У правильного многоугольника с $n$ сторонами каждый поворот равен $360 ÷ n$.',
    'Треугольник: 3 поворота по 360° ÷ 3 = 120°. Не 60°: 60° — угол самого треугольника (маленькая дуга), а спрайт поворачивает на 180° − 60° = 120° (большая дуга, пунктир — куда он шёл бы без поворота).'],
    fig: scTurnFig() },
  { t: 'Попробуй сам: добавь цикл «répéter» с блоками «avancer» и «tourner ↺», чтобы спрайт нарисовал правильный шестиугольник со стороной 60 шагов. Сколько нужно повторов и на какой угол поворачивать? Запусти и проверь.',
    ed: { prog: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-30, -100), SB.point(90), SB.pd()]), pal: ['move', 'turnL', 'turnR', 'repeat', 'pd', 'pu'] } },
  { task: r => {
    const n = r.pick([3, 5, 6, 8, 10]), L = r.pick([40, 50, 60]), t = 360 / n;
    return { q: scL('Le lutin doit tracer ' + SC_POLY[n][0] + ' : il répète ' + n + ' fois « avancer de ' + L + ' pas » puis « tourner ↺ de … degrés ». De combien de degrés doit-il tourner à chaque fois ?',
      'Спрайт должен нарисовать ' + SC_POLY[n][1] + ': он ' + scNum(n, 'раз', 'раза', 'раз') + ' повторяет «avancer de ' + L + ' pas» и «tourner ↺ de … degrés». На сколько градусов он должен поворачивать каждый раз?'),
      ans: N(t, { unit: '°' }), sol: ['За ' + scNum(n, 'поворот', 'поворота', 'поворотов') + ' спрайт делает полный оборот — 360°: в конце он снова смотрит в начальную сторону.', ['Каждый поворот:', '360÷' + n + '=' + t, '°'],
        'Это не угол фигуры: у ' + SC_POLY_G[n] + ' угол ' + (180 - t) + '°, а поворот — 180° − ' + (180 - t) + '° = ' + t + '°.'] };
  } },
  { task: r => {
    const n = r.pick([3, 4, 5, 6, 8]), L = n >= 6 ? 40 : 60, base = scPolyProg(0, 0, n, L, 360 / n), [x0, y0] = scCentre(base), prog = scPolyProg(x0, y0, n, L, 360 / n);
    const others = r.sh([3, 4, 5, 6, 8].filter(m => m !== n)).slice(0, 3);
    return { q: scL('Quelle figure le lutin trace-t-il avec le script ci-dessous ?', 'Какую фигуру нарисует спрайт по скрипту ниже?'), fig: scrFig(prog),
      ans: MQ(r, [n].concat(others).map(m => scL(scCap(SC_POLY[m][0]), scCap(SC_POLY[m][1]))), 0), run: prog, sol: [
        'Цикл повторяется ' + scNum(n, 'раз', 'раза', 'раз') + ': ' + scNum(n, 'сторона', 'стороны', 'сторон') + ' по ' + L + ' шагов, и каждый раз поворот на ' + 360 / n + '°.',
        n + ' × ' + 360 / n + '° = 360°: спрайт возвращается в начало, фигура замкнута. Все стороны равны и все повороты одинаковые — это ' + SC_POLY[n][1] + '.'] };
  } },
  { task: r => {
    const n = r.pick([3, 5, 6, 8]), L = n >= 6 ? 40 : 60, [x0, y0] = scCentre(scPolyProg(0, 0, n, L, 360 / n));
    const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.repeat(SB.q('a'), [SB.move(L), SB.turnL(SB.q('b'))]), SB.pu()]), key = { a: n, b: 360 / n }, ref = scrFill(prog, key);
    return { q: scL('Le lutin doit tracer ' + SC_POLY[n][0] + ' de côté ' + L + ' pas, comme sur la figure ci-dessous (le point indique le départ du lutin, orienté vers la droite). Par quels nombres faut-il remplacer ① et ② ?',
      'Спрайт должен нарисовать ' + SC_POLY[n][1] + ' со стороной ' + L + ' шагов, как на рисунке ниже (точка — место старта, спрайт смотрит вправо). Какими числами нужно заменить ① и ②?'),
      fig: scPolyFig(scRun(ref), { segs: [[0, L + ' pas']], start: true, noNames: true, h: 170 }), ans: SCRF(prog, key, { what: ['draw', 'pos'] }), run: ref, sol: [
        'У фигуры ' + scNum(n, 'сторона', 'стороны', 'сторон') + ', за один повтор спрайт рисует одну сторону: ① = ' + n + '.', ['Поворот:', '360÷' + n + '=' + 360 / n, '°'], '② = ' + 360 / n + '.'] };
  } }] });

lecon({ id: 'lc.al.variables', ch: 'al', ru: 'Переменные', fr: 'Les variables', steps: [
  { t: ['**Переменная** («une variable», категория «Variables») — ячейка памяти с именем, в ней хранится число. «mettre côté à 50» — записать в côté число 50; то, что там было, стирается. «ajouter 10 à côté» — увеличить côté на 10: было 50, стало 60.',
    'Имя переменной можно вставить в поле другого блока: «avancer de côté pas» — пройти столько шагов, сколько сейчас записано в côté. Значения переменных видны в углу сцены.'] },
  { t: 'Спираль: после каждого отрезка côté увеличивается на 15, поэтому каждый следующий отрезок длиннее предыдущего. Запусти по шагам и следи за côté в углу сцены.',
    scr: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.set('côté', 20), SB.repeat(8, [SB.move(SB.v('côté')), SB.turnL(90), SB.change('côté', 15)]), SB.pu()]) },
  { t: ['«demander … et attendre» (категория «Capteurs») — спрайт задаёт вопрос и ждёт, пока введут ответ; ответ попадает в блок «réponse». Так устроены программы вычислений: «mettre résultat à réponse» запоминает введённое число.',
    '«mettre résultat à résultat * 3» — взять то, что сейчас в résultat, умножить на 3 и записать обратно. Запусти и введи, например, 4: спрайт скажет (4 × 3) + 5 = 17.'],
    scr: SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('résultat', SB.ans()), SB.set('résultat', SB.mul(SB.v('résultat'), 3)), SB.change('résultat', 5), SB.say(SB.v('résultat'))]) },
  { task: r => {
    const p = r.ri(2, 9), q = r.ri(2, 9), k = r.ri(2, 4), prog = SB.prog([SB.flag(), SB.set('a', p), SB.change('a', q), SB.set('a', SB.mul(SB.v('a'), k)), SB.say(SB.v('a'))]);
    return { q: scL('Quel nombre le lutin dit-il à la fin du script ci-dessous ?', 'Какое число скажет спрайт в конце скрипта ниже?'), fig: scrFig(prog), ans: N(scSaid(scRun(prog))), run: prog, sol: scCalcRu(prog) };
  } },
  { task: r => {
    const X = r.ri(2, 9), m = r.ri(2, 5), c = r.ri(1, 9), prog = SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.set('résultat', SB.ans()), SB.change('résultat', c), SB.set('résultat', SB.mul(SB.v('résultat'), m)), SB.say(SB.v('résultat'))]);
    return { q: scL('On exécute le script ci-dessous et on saisit le nombre ' + X + '. Quel nombre le lutin dit-il ?', 'Запускают скрипт ниже и вводят число ' + X + '. Какое число скажет спрайт?'),
      fig: scrFig(prog), ans: N(scSaid(scRun(prog, { inputs: [X] }))), run: prog, sol: scCalcRu(prog, { inputs: [X] }) };
  } },
  { task: r => {
    const k = r.ri(2, 9), mk = b => '« ' + scBlk(b) + ' »';
    const opts = [[SB.change('résultat', k), 'прибавляет ' + k + ' к тому, что записано в résultat'], [SB.set('résultat', k), 'записывает в résultat число ' + k + ' — старое значение пропадает'],
      [SB.set('résultat', SB.mul(SB.v('résultat'), k)), 'умножает на ' + k], [SB.set('résultat', SB.add(SB.ans(), k)), 'прибавляет ' + k + ' к введённому числу («réponse»), а не к тому, что сейчас в résultat']];
    return { q: scL('La variable « résultat » contient un nombre. Quelle instruction permet d\'ajouter ' + k + ' à ce nombre ?', 'В переменной «résultat» записано число. Какой блок прибавляет к этому числу ' + k + '?'),
      ans: MQ(r, opts.map(o => scL(mk(o[0]), mk(o[0]))), 0), sol: ['Прибавить к переменной — «ajouter ' + k + ' à résultat»: он ' + opts[0][1] + '.', 'Остальные: ' + opts.slice(1).map(o => mk(o[0]) + ' ' + o[1]).join('; ') + '.'] };
  } }] });

lecon({ id: 'lc.al.conditions', ch: 'al', ru: 'Условия и случайные числа', fr: 'Conditions et hasard', steps: [
  { t: ['**Условие**: блок «si … alors … sinon» (категория «Contrôle»). Если условие верно, выполняются блоки из первой части, иначе — из части «sinon». У блока «si … alors» без «sinon» при неверном условии просто ничего не происходит.',
    'Условия — зелёные блоки с острыми краями: «… > …», «… < …», «… = …». Их соединяют: «… et …» — верны оба, «… ou …» — верно хотя бы одно, «non …» — наоборот. Знаки строгие: при réponse = 10 условие «réponse > 10» неверно.'] },
  { t: 'Запусти скрипт несколько раз и введи разные оценки, например 9, 10 и 15.',
    scr: SB.prog([SB.flag(), SB.ask('Quelle est ta note ?'), SB.ifelse(SB.gt(SB.ans(), 9), [SB.say('Bravo !')], [SB.say('Courage !')])]) },
  { t: ['**Случай**: «nombre aléatoire entre 1 et 6» (категория «Opérateurs») выдаёт случайное целое число от 1 до 6, все шесть равновозможны — как бросок кубика. При каждом запуске число новое. Вероятность события — число благоприятных исходов, делённое на число всех исходов.',
    '«dé modulo 2» — остаток от деления dé на 2: 0 у чётных чисел и 1 у нечётных. Запусти скрипт несколько раз.'],
    scr: SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6)), SB.ifelse(SB.eq(SB.mod(SB.v('dé'), 2), 0), [SB.say(SB.join('Pair : ', SB.v('dé')))], [SB.say(SB.join('Impair : ', SB.v('dé')))])]) },
  { task: r => {
    const s = r.ri(5, 15), X = r.pick([s - r.ri(1, 4), s, s + r.ri(1, 4)]), m = r.ri(2, 4), c = r.ri(2, 9);
    const prog = SB.prog([SB.flag(), SB.ask('Choisis un nombre'), SB.ifelse(SB.gt(SB.ans(), s), [SB.say(SB.mul(SB.ans(), m))], [SB.say(SB.add(SB.ans(), c))])]), v = scSaid(scRun(prog, { inputs: [X] }));
    return { q: scL('On exécute le script ci-dessous et on saisit le nombre ' + X + '. Quel nombre le lutin dit-il ?', 'Запускают скрипт ниже и вводят число ' + X + '. Какое число скажет спрайт?'),
      fig: scrFig(prog), ans: N(v), run: prog, sol: [
        'Условие «réponse > ' + s + '» при réponse = ' + X + ': ' + (X > s ? X + ' > ' + s + ' — верно, выполняется первая часть.' : X === s ? s + ' > ' + s + ' — неверно (знак строгий), выполняется часть «sinon».' : X + ' > ' + s + ' — неверно, выполняется часть «sinon».'),
        X > s ? ['Спрайт говорит', X + '*' + m + '=' + v] : ['Спрайт говорит', X + '+' + c + '=' + v]] };
  } },
  { task: r => {
    const k = r.ri(1, 4), prog = SB.prog([SB.flag(), SB.set('dé', SB.rand(1, 6)), SB.ifelse(SB.gt(SB.v('dé'), k), [SB.say('Gagné !')], [SB.say('Perdu !')])]), W = scWins(prog);
    return { q: scL(SC_RAND(6) + ' Quelle est la probabilité que le lutin dise « Gagné ! » ? Donner le résultat sous forme de fraction irréductible.', SC_RANDR(6) + ' Какова вероятность, что спрайт скажет «Gagné !»? Запиши ответ несократимой дробью.'),
      fig: scrFig(prog), ans: FRA(W.p), run: prog, sol: [
        'Всего 6 равновозможных исходов: 1, 2, 3, 4, 5, 6. «Gagné !» — когда dé > ' + k + ': ' + W.win.map(x => x.vals[0]).join(', ') + ' — ' + scNum(W.w, 'исход', 'исхода', 'исходов') + '.',
        ['Вероятность:', W.w + '/6' + (W.p.d !== 6 ? '=' + Fr.str(W.p) : '')]] };
  } },
  { task: r => {
    const n = SB.v('n'), opts = [[SB.eq(SB.mod(n, 2), 0), 'остаток от деления на 2 равен 0 ровно у чётных чисел'], [SB.eq(SB.mod(n, 2), 1), 'верно для нечётных чисел'],
      [SB.eq(n, 2), 'верно только для числа 2'], [SB.eq(SB.mod(n, 2), 2), 'никогда не верно: остаток от деления на 2 — это 0 или 1']];
    return { q: scL('Quelle condition permet de tester si le nombre n est pair ?', 'Какое условие проверяет, что число n чётное?'),
      ans: MQ(r, opts.map(o => scL('« ' + scRep(o[0]) + ' »', '«' + scRep(o[0]) + '»')), 0), sol: ['Чётное число делится на 2 без остатка: «' + scRep(opts[0][0]) + '».', 'Остальные: ' + opts.slice(1).map(o => '«' + scRep(o[0]) + '» — ' + o[1]).join('; ') + '.'] };
  } }] });

lecon({ id: 'lc.al.blocs', ch: 'al', ru: 'Свои блоки', fr: 'Créer un bloc', steps: [
  { t: ['В категории «Mes blocs» можно **создать свой блок**: придумать ему имя и под шапкой «définir …» собрать, что он делает. После этого блок можно ставить в скрипт, как обычный, сколько угодно раз. Скрипт становится короче и понятнее.',
    'Когда скрипт доходит до блока «carré», выполняются блоки из «définir carré», а потом скрипт продолжается со следующего блока. В заданиях бревета «définir …» печатают рядом с главным скриптом. Запусти по шагам.'],
    scr: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-150, -20), SB.point(90), SB.repeat(3, [SB.pd(), SB.call('carré'), SB.pu(), SB.move(80)])], [SB.def('carré', [], [SB.repeat(4, [SB.move(50), SB.turnL(90)])])]) },
  { t: 'У блока может быть **параметр** — число, которое указывают при каждом вызове. «définir carré (côté)»: внутри вместо числа стоит côté. Вызов «carré (30)» рисует квадрат со стороной 30, «carré (60)» — со стороной 60. Один блок — квадраты разных размеров.',
    scr: SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-170, -40), SB.point(90), SB.pd(), SB.call('carré', 30), SB.pu(), SB.move(50), SB.pd(), SB.call('carré', 60), SB.pu(), SB.move(80), SB.pd(), SB.call('carré', 90), SB.pu()],
      [SB.def('carré %1', ['côté'], [SB.repeat(4, [SB.move(SB.p('côté')), SB.turnL(90)])])]) },
  { task: r => {
    const a = 10 * r.ri(2, 5), b = a + 10 * r.ri(1, 4);
    const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-120, -40), SB.point(90), SB.pd(), SB.call('carré', a), SB.pu(), SB.move(a + 20), SB.pd(), SB.call('carré', b), SB.pu()],
      [SB.def('carré %1', ['côté'], [SB.repeat(4, [SB.move(SB.p('côté')), SB.turnL(90)])])]), len = Math.round(scLen(scRun(prog)));
    return { q: scL('Quelle est la longueur totale du trait tracé par le lutin ?', 'Какова общая длина линии, которую нарисует спрайт?'), fig: scrFig(prog), ans: N(len, { unit: 'pas' }), run: prog, sol: [
      '«carré (' + a + ')» рисует квадрат со стороной ' + a + ': 4 × ' + a + ' = ' + 4 * a + ' шагов. «carré (' + b + ')» — 4 × ' + b + ' = ' + 4 * b + ' шагов.',
      'Между квадратами перо поднято — эти ' + (a + 20) + ' шагов не считаются.', ['Всего:', 4 * a + '+' + 4 * b + '=' + len, 'шагов']] };
  } },
  { task: r => {
    const n = r.pick([3, 5, 6]), name = SC_NG[n], L = n === 6 ? 40 : 60, [x0, y0] = scCentre(scPolyProg(0, 0, n, L, 360 / n));
    const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(x0, y0), SB.point(90), SB.pd(), SB.call(name), SB.pu()], [SB.def(name, [], [SB.repeat(n, [SB.move(L), SB.turnL(SB.q('a'))])])]), key = { a: 360 / n };
    return { q: scL('Le bloc « ' + name + ' » doit tracer ' + SC_POLY[n][0] + ' de côté ' + L + ' pas. Par quel nombre faut-il remplacer ① ?', 'Блок «' + name + '» должен рисовать ' + SC_POLY[n][1] + ' со стороной ' + L + ' шагов. Каким числом нужно заменить ①?'),
      ans: SCRF(prog, key, { what: ['draw'] }), run: scrFill(prog, key), sol: ['В блоке ' + scNum(n, 'повтор', 'повтора', 'повторов') + ' — ' + scNum(n, 'сторона', 'стороны', 'сторон') + '; все повороты вместе дают 360°.', ['Поворот:', '360÷' + n + '=' + 360 / n, '°'], 'Не ' + (180 - 360 / n) + '°: это угол самой фигуры.'] };
  } },
  { task: r => {
    const p = r.ri(2, 5), def = SB.def('carré', [], [SB.repeat(4, [SB.move(20), SB.turnL(90)])]);
    const prog = SB.prog([SB.flag(), SB.clear(), SB.pu(), SB.goto(-150, 0), SB.point(90), SB.repeat(p, [SB.pd(), SB.call('carré'), SB.pu(), SB.move(40)]), SB.pd(), SB.call('carré'), SB.pu()], [def]);
    const cnt = scrCopy(prog); cnt.d[0].b.push(SB.change('§n', 1)); const k = scRun(cnt).vars['§n'];
    return { q: scL('Combien de fois le bloc « carré » est-il exécuté quand on lance le script ci-dessous ?', 'Сколько раз выполнится блок «carré», если запустить скрипт ниже?'), fig: scrFig(prog), ans: N(k), run: prog, sol: [
      'В цикле «répéter ' + p + ' fois» блок «carré» стоит один раз — значит, выполняется ' + scNum(p, 'раз', 'раза', 'раз') + '.', 'После цикла — ещё один вызов «carré».', ['Всего:', p + '+1=' + k]] };
  } }] });

/* ---------- dictionary of the chapter: the new words («un lutin», «une boucle», «une variable», «une instruction conditionnelle», «l'abscisse» are in other files) ---------- */
gloss('un script', 'скрипт', 'блоки, сцепленные друг с другом; выполняется сверху вниз, по одному блоку');
gloss('un bloc', 'блок', 'одна команда Scratch; цвет блока — его группа: движение, перо, переменные…');
gloss('la scène', 'сцена', 'поле, по которому ходит спрайт: 480 × 360 шагов, центр — точка (0 ; 0)');
gloss('les coordonnées', 'координаты', '(abscisse ; ordonnée) = (x ; y): сначала положение по горизонтали, потом по вертикали');
gloss('l\'ordonnée', 'ордината', 'вторая координата точки, y: положение по вертикали');
gloss('un pas', 'шаг', 'единица длины в Scratch: «avancer de 50 pas»');
gloss('s\'orienter à', 'повернуться в направлении', '90 — вправо, −90 — влево, 0 — вверх, 180 — вниз');
gloss('le stylo', 'перо', '«stylo en position d\'écriture» — спрайт оставляет след; «relever le stylo» — перестаёт');
gloss('un polygone régulier', 'правильный многоугольник', 'все стороны равны и все углы равны');
gloss('un motif', 'узор', 'рисунок, который повторяется');
gloss('une frise', 'бордюр', 'полоса из одинаковых узоров, сдвинутых друг относительно друга');
gloss('un nombre aléatoire', 'случайное число', '«nombre aléatoire entre 1 et 6» — целое число от 1 до 6, все равновозможны');
gloss('modulo', 'остаток от деления', '«17 modulo 5» = 2, потому что 17 = 3 × 5 + 2');
gloss('demander … et attendre', 'спросить и ждать ответа', 'введённое значение хранится в «réponse»');
gloss('définir un bloc', 'создать свой блок', 'блок «définir …» описывает, что делает новый блок; потом его можно использовать сколько угодно раз');
