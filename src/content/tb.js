/* ===================== LE TABLEUR (tb) =====================
   The chapter «Таблицы (tableur)»: trainers, lessons «с нуля», the fiche and the dictionary. Every top-level name of this file starts with tb.
   A sheet is what was typed in its cells, as text: { A1: 'x', B1: '-2', B2: '=3*B1+5' } (src/js/21-tab.js). Every value that is shown or
   expected is computed by the engine (tabCalc, tabFill), never by hand. In the texts a formula of the sheet goes in backquotes: `=3*B1+5`.
   What the exam asks (catalog of 54 sujets 2017–2026 and the 2027 references, 33 exercises with a spreadsheet):
   «Quelle formule a-t-on pu saisir dans la cellule B2 avant de l'étirer…» (open answer 19, choice of 3–5 formulas 13), finding x in the
   table (11), statistics read in the table (8). Functions: SOMME and MOYENNE only; the sign $ never (so it is not trained here).
   Most tables are horizontal: x in row 1, the formula of B2 stretched to the right. A decimal point instead of a comma inside a formula is
   never what makes an option of a QCM wrong (the sujets print both «203.2» and «3,5»). */

/* ---------- sheets ---------- */
const tbQ = f => '`' + f + '`';                                   /* a formula (or a range) of the sheet inside a text */
const tbC = v => fx(v).replace('.', ',');                         /* a number as it is typed in a cell: 7,5 · -3 */
const tbVal = (sh, a) => tabCalc(sh, () => 0.5).v(a);             /* what a cell shows (a number, a text, an error) */
const tbNum = (sh, a) => { const v = tbVal(sh, a); return typeof v === 'number' ? +v.toFixed(9) : NaN; };
function tbPut(sh, a, v) { sh[a] = typeof v === 'number' ? tbC(v) : v; return sh; }
/* a row: its name in column A, then the values from column B */
function tbRow(sh, row, lab, vals) { if (lab != null) sh['A' + row] = lab; vals.forEach((v, i) => tbPut(sh, tabA(i + 1, row), v)); return sh; }
/* a column: its name in row 1, then the values from row 2 */
function tbCol(sh, col, lab, vals) { if (lab != null) sh[col + '1'] = lab; vals.forEach((v, i) => tbPut(sh, col + (i + 2), v)); return sh; }
/* the sheet without some cells (the cells the student has to fill) */
function tbWithout(sh, cells) { const o = Object.assign({}, sh); [].concat(...cells.map(tabCells)).forEach(a => { delete o[a]; }); return o; }
/* the formulas of a block, as text for a step of a solution: B2 → `=3*B1+5`, C2 → `=3*C1+5` */
const tbList = (sh, cells) => cells.map(a => a + ' : ' + tbQ(sh[a])).join(', ');
/* how many cells: «5 ячеек» */
function tbPl(n, one, few, many) { const a = Math.abs(n) % 100, b = a % 10; return n + ' ' + (a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many); }
/* people: a first name and its gender (for the Russian verbs) */
const tbWho = r => (r() < 0.5 ? { n: r.pick(PRENOMS_F), f: true } : { n: r.pick(PRENOMS_M), f: false });
function tbPeople(r, k) { const all = PRENOMS_F.map(n => ({ n, f: true })).concat(PRENOMS_M.map(n => ({ n, f: false }))); return r.sh(all).slice(0, k); }
const tbG = (p, m, f) => (p.f ? f : m);
const tbDe = n => (/^[AEIOUÉÈH]/.test(n) ? 'd\'' : 'de ') + n;   /* «les notes de Léa», «d'Emma», «d'Hugo», «de Yanis» */
/* the options of a QCM: the right one first, then the mistakes { f, why } that differ from it and from each other (by what they show
   and by how they are written); k of them at random */
function tbOpts(r, right, wrongs, k) {
  const seen = new Set([right.replace(/\s+/g, '')]), out = [];
  r.sh(wrongs).forEach(w => { const key = w.f.replace(/\s+/g, ''); if (out.length < (k || 3) && !seen.has(key)) { seen.add(key); out.push(w); } });
  return out;
}
const tbWhy = ws => 'Почему не другие варианты: ' + ws.map(w => tbQ(w.f) + ' — ' + w.why).join('; ') + '.';

/* =====================================================================================================
   tb.adresses — cells, columns, rows, addresses, blocks of cells
   ===================================================================================================== */
/* small tables «people × three columns» */
const TB_GRIDS = [
  { corner: 'Prénom', cols: ['Maths', 'Français', 'Anglais'], lo: 6, hi: 19,
    fr: 'La feuille de calcul ci-dessous donne les notes sur 20 de quatre élèves.',
    ru: 'В таблице — оценки четырёх учеников по 20-балльной шкале («Prénom» — имя; «Maths», «Français», «Anglais» — математика, французский, английский).',
    it: (p, j) => ['la note obtenue par ' + p.n + ' en ' + ['maths', 'français', 'anglais'][j], 'оценка ' + p.n + ' по ' + ['математике', 'французскому', 'английскому'][j]],
    col: j => ['les notes de maths', 'оценки по математике', 'les notes de français', 'оценки по французскому', 'les notes d\'anglais', 'оценки по английскому'].slice(2 * j, 2 * j + 2),
    row: p => ['toutes les notes ' + tbDe(p.n), 'все оценки ' + p.n] },
  { corner: 'Prénom', cols: ['janvier', 'février', 'mars'], lo: 0, hi: 15,
    fr: 'La feuille de calcul ci-dessous donne le nombre de livres lus par quatre élèves en janvier, en février et en mars.',
    ru: 'В таблице — сколько книг прочитали четыре ученика в январе, феврале и марте («Prénom» — имя; janvier, février, mars — январь, февраль, март).',
    it: (p, j) => ['le nombre de livres lus par ' + p.n + ' en ' + ['janvier', 'février', 'mars'][j], 'число книг, которые ' + p.n + ' ' + tbG(p, 'прочитал', 'прочитала') + ' в ' + ['январе', 'феврале', 'марте'][j]],
    col: j => ['les nombres de livres lus en ' + ['janvier', 'février', 'mars'][j], 'числа за ' + ['январь', 'февраль', 'март'][j]],
    row: p => ['les nombres de livres lus par ' + p.n, 'числа ' + p.n + ' за три месяца'] },
  { corner: 'Prénom', cols: ['Match 1', 'Match 2', 'Match 3'], lo: 2, hi: 28,
    fr: 'La feuille de calcul ci-dessous donne le nombre de points marqués par quatre joueurs de basket pendant trois matchs.',
    ru: 'В таблице — сколько очков набрали четыре баскетболиста в трёх матчах («Prénom» — имя; «Match 1» — матч 1 и т. д.).',
    it: (p, j) => ['le nombre de points marqués par ' + p.n + ' au match ' + (j + 1), 'число очков, которые ' + p.n + ' ' + tbG(p, 'набрал', 'набрала') + ' в матче ' + (j + 1)],
    col: j => ['les points marqués au match ' + (j + 1), 'очки, набранные в матче ' + (j + 1)],
    row: p => ['les points marqués par ' + p.n, 'все очки, которые ' + p.n + ' ' + tbG(p, 'набрал', 'набрала')] }
];
/* a table: rows 2–5 are the people, columns B–D the three columns; all the numbers are different */
function tbGrid(r) {
  const G = r.pick(TB_GRIDS), ps = tbPeople(r, 4), vals = r.distinct(12, G.lo, G.hi);
  const sh = { A1: G.corner, B1: G.cols[0], C1: G.cols[1], D1: G.cols[2] };
  ps.forEach((p, i) => { sh['A' + (i + 2)] = p.n; for (let j = 0; j < 3; j++) tbPut(sh, tabA(j + 1, i + 2), vals[i * 3 + j]); });
  return { G, ps, sh };
}
const TB_COLN = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const TB_ORD = ['первый', 'второй', 'третий', 'четвёртый', 'пятый', 'шестой', 'седьмой', 'восьмой', 'девятый', 'десятый'];
const TB_ORDF = ['первая', 'вторая', 'третья', 'четвёртая', 'пятая', 'шестая', 'седьмая', 'восьмая', 'девятая', 'десятая'];

topic({ id: 'tb.adresses', ch: 'tb', lvl: 1, calc: false, variants: 4, inter: [3],
  ru: 'Ячейки, столбцы и строки', fr: 'Cellules, colonnes et lignes',
  hints: [
    'Столбцы («colonnes») обозначены буквами — они в серой полосе сверху. Строки («lignes») — числами в серой полосе слева. Ячейка («cellule») — пересечение столбца и строки, её адрес: буква столбца и номер строки. C4 — столбец C, строка 4.',
    'Порядок всегда такой: сначала буква, потом число. Строка 1 — это тоже строка, даже если в ней заголовки: второй ученик в таблице с заголовками стоит в строке 3.',
    'Двоеточие между адресами — «от … до»: ' + tbQ('B2:B6') + ' — все ячейки от B2 до B6. Обе крайние входят: строки 2, 3, 4, 5, 6 — это 6 − 2 + 1 = 5 ячеек.'],
  gen(r, vi) {
    const { G, ps, sh } = tbGrid(r);
    if (vi === 0) {   /* what is in a cell */
      const i = r.ri(0, 3), j = r.ri(0, 2), a = tabA(j + 1, i + 2), v = tbNum(sh, a);
      /* the usual slips: counting the rows (or the columns) from the first one with data */
      const slips = (i + 3 <= 5 ? [tabA(j + 1, i + 3)] : []).concat(j + 2 <= 3 ? [tabA(j + 2, i + 2)] : []);
      return { q: L(G.fr + ' Quel nombre contient la cellule ' + a + ' ?', G.ru + ' Какое число стоит в ячейке ' + a + '?'),
        fig: tabFig(sh), ans: N(v), live: sh, sol: [
          a + ': буква ' + TB_COLN[j + 1] + ' — столбец, ' + TB_ORD[j + 1] + ' слева (столбец A с именами тоже считается); число ' + (i + 2) + ' — строка, ' + TB_ORDF[i + 1] + ' сверху (строка 1 с заголовками тоже считается).',
          'На их пересечении — число ' + nf(v) + ': это ' + G.it(ps[i], j)[1] + '.',
          slips.length ? 'Частая ошибка — считать строки или столбцы только с данными, без заголовков: тогда попадёшь в ' + slips.join(' или в ') + '.' : 'Проверь себя по строке формул: нажми на ячейку — слева появится её адрес.'] };
    }
    if (vi === 1) {   /* in which cell */
      const i = r.ri(0, 3), j = r.ri(0, 2), col = TB_COLN[j + 1], row = i + 2, right = col + row, [itF, itR] = G.it(ps[i], j);
      const W = [{ f: col + (row - 1), why: 'так выйдет, если начать счёт строк с первого имени, а строка 1 занята заголовками' },
        { f: TB_COLN[j] + row, why: 'так выйдет, если начать счёт столбцов с первого столбца с числами, а столбец A с именами тоже считается' },
        { f: row + col, why: 'в адресе сначала буква столбца, потом номер строки' }];
      return { q: L(G.fr + ' Dans quelle cellule se trouve ' + itF + ' ?', G.ru + ' В какой ячейке стоит ' + itR + '?'),
        fig: tabFig(sh), ans: MQ(r, [right].concat(W.map(w => w.f)), 0), live: sh, sol: [
          ps[i].n + ' — в строке ' + row + ' (строка 1 занята заголовками). «' + G.cols[j] + '» — заголовок столбца ' + col + '.',
          'Пересечение столбца ' + col + ' и строки ' + row + ' — ячейка ' + right + ': сначала буква, потом число.',
          'Почему не другие варианты: ' + W.map(w => w.f + ' — ' + w.why).join('; ') + '.'] };
    }
    if (vi === 2) {   /* blocks of cells */
      if (r() < 0.5) {   /* how many cells */
        const K = r.ri(0, 2); let a, b, n, why, nc = 6, nr = 9;
        if (K === 0) { const c = r.pick(['B', 'C', 'D']), r1 = r.ri(1, 4), r2 = r1 + r.ri(3, 7); a = c + r1; b = c + r2; n = r2 - r1 + 1; nr = Math.max(9, r2); why = 'Это один столбец ' + c + ', строки с ' + r1 + ' по ' + r2 + ': ' + r2 + ' − ' + r1 + ' + 1 = ' + n + '. Единицу прибавляем, потому что обе крайние ячейки входят в блок.'; }
        else if (K === 1) { const rr = r.ri(1, 6), c1 = r.ri(1, 2), c2 = c1 + r.ri(3, 4); a = TB_COLN[c1] + rr; b = TB_COLN[c2] + rr; n = c2 - c1 + 1; nc = Math.max(6, c2 + 1); why = 'Это одна строка ' + rr + ', столбцы от ' + TB_COLN[c1] + ' до ' + TB_COLN[c2] + ': ' + TB_COLN.slice(c1, c2 + 1).join(', ') + ' — ' + tbPl(n, 'столбец', 'столбца', 'столбцов') + '.'; }
        else { const c1 = r.ri(0, 2), c2 = c1 + r.ri(1, 2), r1 = r.ri(1, 3), r2 = r1 + r.ri(2, 4); a = TB_COLN[c1] + r1; b = TB_COLN[c2] + r2; n = (c2 - c1 + 1) * (r2 - r1 + 1); why = 'Это прямоугольник: столбцы от ' + TB_COLN[c1] + ' до ' + TB_COLN[c2] + ' (' + tbPl(c2 - c1 + 1, 'столбец', 'столбца', 'столбцов') + ') и строки с ' + r1 + ' по ' + r2 + ' (' + tbPl(r2 - r1 + 1, 'строка', 'строки', 'строк') + '): ' + (c2 - c1 + 1) + ' × ' + (r2 - r1 + 1) + ' = ' + n + '.'; }
        const rg = a + ':' + b;
        return { q: L('Dans un tableur, combien de cellules contient la plage de cellules ' + tbQ(rg) + ' ?', 'Сколько ячеек в диапазоне ' + tbQ(rg) + ' электронной таблицы?'),
          ans: N(n), sol: [
            'Двоеточие означает «от … до»: ' + tbQ(rg) + ' — все ячейки от ' + a + ' до ' + b + '.',
            { t: why, svg: tabFig({}, { cols: nc, rows: nr, hl: [rg] }) }] };
      }
      const byCol = r() < 0.5, i = r.ri(0, 3), j = r.ri(0, 2), col = TB_COLN[j + 1], row = i + 2;
      const [whF, whR] = byCol ? G.col(j) : G.row(ps[i]);
      const right = byCol ? col + '2:' + col + '5' : 'B' + row + ':D' + row;
      const W = byCol ? [{ f: col + '1:' + col + '5', why: 'в ' + col + '1 заголовок «' + G.cols[j] + '», а не число' },
        { f: col + '2;' + col + '5', why: 'точка с запятой не «до»: это только две ячейки, ' + col + '2 и ' + col + '5' },
        { f: 'B2:D2', why: 'это строка 2 — все числа ' + ps[0].n + ', а не один столбец' }, { f: 'A2:A5', why: 'в столбце A имена' }]
        : [{ f: 'A' + row + ':D' + row, why: 'в A' + row + ' имя ' + ps[i].n + ', а не число' },
          { f: 'B' + row + ';D' + row, why: 'точка с запятой не «до»: это только две ячейки, B' + row + ' и D' + row },
          { f: col + '2:' + col + '5', why: 'это столбец ' + col + ' — числа всех учеников в одном столбце' }, { f: 'B1:D1', why: 'в строке 1 заголовки' }];
      const ws = tbOpts(r, right, W, 3);
      return { q: L(G.fr + ' Quelle plage de cellules contient ' + whF + ' ?', G.ru + ' Какой диапазон ячеек содержит ' + whR + '?'),
        fig: tabFig(sh), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), live: sh, sol: [
          byCol ? 'Нужные числа стоят в столбце ' + col + ', в строках со 2-й по 5-ю (строка 1 — заголовок): от ' + col + '2 до ' + col + '5, то есть ' + tbQ(right) + '.'
            : ps[i].n + ' — в строке ' + row + '; числа стоят в столбцах B, C, D: от B' + row + ' до D' + row + ', то есть ' + tbQ(right) + '.',
          tbWhy(ws)] };
    }
    /* vi 3: live sheet — type two numbers at their addresses (they use the same figures: B4 and D2) */
    const pair = r.pick([[[1, 4], [3, 2]], [[1, 3], [2, 2]], [[2, 4], [3, 3]], [[3, 2], [1, 4]], [[2, 2], [1, 3]], [[2, 5], [1, 2]], [[3, 5], [1, 4]]]);
    const swap = pair[0][0] + 1 === pair[1][1] && pair[1][0] + 1 === pair[0][1];   /* B4 and D2: the same figures */
    const tg = pair.map(([c, rr]) => TB_COLN[c] + rr);
    const others = r.sh(['B2', 'C2', 'D2', 'B3', 'C3', 'D3', 'B4', 'C4', 'D4', 'B5', 'C5', 'D5'].filter(a => !tg.includes(a))).slice(0, 2);
    const base = tbWithout(sh, tg.concat(others)), v1 = r.ri(G.lo, G.hi); let v2; do v2 = r.ri(G.lo, G.hi); while (v2 === v1);
    const key = { [tg[0]]: tbC(v1), [tg[1]]: tbC(v2) };
    const sp = (a, cr) => a + ' — столбец ' + a[0] + ' (' + TB_ORD[cr[0]] + ' слева), строка ' + a.slice(1);
    return { q: L('Il manque des nombres dans la feuille de calcul ci-dessous. Saisir le nombre ' + v1 + ' dans la cellule ' + tg[0] + ', puis le nombre ' + v2 + ' dans la cellule ' + tg[1] + '.',
      'В таблице ниже не хватает чисел. Введи число ' + v1 + ' в ячейку ' + tg[0] + ', а потом число ' + v2 + ' — в ячейку ' + tg[1] + '.'),
      ans: SHEET(base, key, tg, { edit: ['B2:D5'], cols: 4, rows: 5 }), sol: [
        'Нажми на ячейку — её адрес появится слева в строке формул. Так легко проверить, что выбрана нужная.',
        'Ответ: в ' + tg[0] + ' — число ' + v1 + ', в ' + tg[1] + ' — число ' + v2 + '. ' + sp(tg[0], pair[0]) + '; ' + sp(tg[1], pair[1]) + '.',
        swap ? 'Не перепутай: ' + tg[0] + ' — ' + TB_ORD[pair[0][0]] + ' столбец и строка ' + pair[0][1] + ', а ' + tg[1] + ' — ' + TB_ORD[pair[1][0]] + ' столбец и строка ' + pair[1][1] + '. Числа те же, но буква — всегда столбец, а число — строка.'
          : 'Буква — всегда столбец, число — строка, как в «морском бое».'] };
  } });

/* =====================================================================================================
   tb.ecrire — a formula in one cell: «=», the signs + - * / ^, addresses instead of numbers, parentheses
   ===================================================================================================== */
/* a calculation program: steps { t: 'mul' | 'add' | 'sub' | 'sq' | 'addx' (add k times the start) | 'subsq' (minus the square of the
   start) | 'mulx' (times the start), a }; first — the step right after «Choisir un nombre» */
function tbOp(o, first) {
  const k = o.a === 2 ? ['le double', 'удвоенное'] : o.a === 3 ? ['le triple', 'утроенное'] : null;
  switch (o.t) {
    case 'mul': return ['Multiplier par ' + nf(o.a), 'умножить на ' + nf(o.a)];
    case 'add': return ['Ajouter ' + nf(o.a), 'прибавить ' + nf(o.a)];
    case 'sub': return ['Soustraire ' + nf(o.a), 'вычесть ' + nf(o.a)];
    case 'sq': return first ? ['Calculer son carré', 'возвести в квадрат'] : ['Élever le résultat au carré', 'возвести результат в квадрат'];
    case 'addx': return o.a === 1 ? ['Ajouter le nombre de départ', 'прибавить исходное число'] : ['Ajouter ' + k[0] + ' du nombre de départ', 'прибавить ' + k[1] + ' исходное число'];
    case 'subsq': return ['Soustraire le carré du nombre de départ', 'вычесть квадрат исходного числа'];
    default: return ['Multiplier par le nombre de départ', 'умножить на исходное число'];
  }
}
/* the formula of the result for the number of cell c (without «=»), step by step: ['B1', '3*B1', '3*B1+5'];
   parentheses only where the order of the steps needs them */
function tbProgChain(ops, c) {
  let e = c, lv = 0;                                /* lv: 0 — one term (B1, (…), B1^2), 1 — a product, 2 — a sum */
  const out = [c], par = s => '(' + s + ')';
  ops.forEach(o => {
    switch (o.t) {
      case 'mul': e = e === c ? tbC(o.a) + '*' + c : (lv === 2 ? par(e) : e) + '*' + tbC(o.a); lv = 1; break;
      case 'mulx': e = (lv === 2 ? par(e) : e) + '*' + c; lv = 1; break;
      case 'add': e += '+' + tbC(o.a); lv = 2; break;
      case 'sub': e += '-' + tbC(o.a); lv = 2; break;
      case 'addx': e += '+' + (o.a === 1 ? c : o.a + '*' + c); lv = 2; break;
      case 'subsq': e += '-' + c + '^2'; lv = 2; break;
      default: e = (lv ? par(e) : e) + '^2'; lv = 0;
    }
    out.push(e);
  });
  return out;
}
const tbProgF = (ops, c) => '=' + tbProgChain(ops, c).pop();
/* a number put instead of an address, as a pupil would write it: =((-1)+9)*(-1) → =(-1+9)*(-1) (not before ^: (-1)^2 keeps them) */
const tbTidyNum = f => f.replace(/([=(])\((-[\d,]+)\)(?![\^\d,])/g, '$1$2');
const tbFig2 = (a, b) => a + '<div style="height:12px"></div>' + b;   /* two figures, one under the other */
const tbProgFig = ops => tbl([['Programme de calcul'], ['Choisir un nombre']].concat(ops.map((o, i) => [tbOp(o, i === 0)[0]])));
const tbProgRu = ops => 'выбрать число; ' + ops.map((o, i) => tbOp(o, i === 0)[1]).join('; ');
/* the parentheses of a formula, explained */
function tbParWhy(ops, c) {
  const i = ops.findIndex((o, j) => j > 0 && (o.t === 'sq' || ((o.t === 'mul' || o.t === 'mulx') && ['add', 'sub', 'addx', 'subsq'].includes(ops[j - 1].t))));
  if (i < 0) return '';
  const f = tbProgF(ops, c || 'B1'), then = ops[i].t === 'sq' ? 'возвести в квадрат' : tbOp(ops[i])[1];
  return 'Скобки нужны: по программе сначала нужно ' + tbOp(ops[i - 1], i === 1)[1] + ', а потом весь результат ' + then + '. Без скобок (' + tbQ(f.replace(/[()]/g, '')) + ') таблица выполнит действия по обычным правилам — сначала степень и умножение, потом сложение и вычитание — и результат будет другим.';
}
/* two-step programs (one cell) */
function tbProg2(r) {
  const a = r.ri(2, 9), b = r.ri(1, 12);
  return r.pick([[{ t: 'mul', a }, { t: 'add', a: b }], [{ t: 'mul', a }, { t: 'sub', a: b }], [{ t: 'add', a: b }, { t: 'mul', a }],
    [{ t: 'sub', a: b }, { t: 'mul', a }], [{ t: 'sq' }, { t: 'add', a: b }], [{ t: 'add', a: r.ri(1, 6) }, { t: 'sq' }]]);
}

const TB_ART = [['Cahier', 'cahiers', 'тетрадей', 12, 40], ['Stylo', 'stylos', 'ручек', 6, 25], ['Classeur', 'classeurs', 'папок', 20, 60], ['Règle', 'règles', 'линеек', 8, 30],
  ['Gomme', 'gommes', 'ластиков', 5, 15], ['Compas', 'compas', 'циркулей', 40, 90], ['Trousse', 'trousses', 'пеналов', 45, 120], ['Agenda', 'agendas', 'ежедневников', 50, 110]];
/* a bill: rows 2–5 — the articles, B — the price of one (in tenths or hundredths of €), C — how many, D — the total (formulas) */
function tbBill(r, n) {
  const arts = r.sh(TB_ART.slice()).slice(0, n || 4), sh = { A1: 'Article', B1: 'Prix (€)', C1: 'Quantité', D1: 'Total (€)' };
  arts.forEach((t, i) => { const rw = i + 2, p = r.ri(t[3], t[4]) * (r() < 0.5 ? 10 : 5); sh['A' + rw] = t[0]; tbPut(sh, 'B' + rw, p / 100); tbPut(sh, 'C' + rw, r.ri(2, 12)); sh['D' + rw] = '=B' + rw + '*C' + rw; });
  return { arts, sh };
}
/* a figure and its formulas: the inputs in row 2, the results next to them */
const TB_GEO = [
  { fr: 'le périmètre et l\'aire d\'un rectangle à partir de sa longueur et de sa largeur', ru: 'периметр и площадь прямоугольника по его длине и ширине',
    head: ['Longueur (cm)', 'Largeur (cm)', 'Périmètre (cm)', 'Aire (cm²)'], n: 2, lo: [8, 2], hi: [30, 7],
    asks: [{ at: 'C2', key: '=2*(A2+B2)', w: ['le périmètre du rectangle', 'периметр прямоугольника'], how: 'Периметр прямоугольника: P = 2 × (длина + ширина). Длина — в A2, ширина — в B2.', alt: '`=2*A2+2*B2` или `=A2+B2+A2+B2`', trap: '`=2*A2+B2` удвоит только длину: умножение выполняется раньше сложения' },
      { at: 'D2', key: '=A2*B2', w: ['l\'aire du rectangle', 'площадь прямоугольника'], how: 'Площадь прямоугольника: S = длина × ширина. Длина — в A2, ширина — в B2.', alt: '`=B2*A2`', trap: '`=A2+B2` — это сумма, а не площадь' }] },
  { fr: 'le périmètre et l\'aire d\'un carré à partir de la longueur de son côté', ru: 'периметр и площадь квадрата по длине его стороны',
    head: ['Côté (cm)', 'Périmètre (cm)', 'Aire (cm²)'], n: 1, lo: [3], hi: [25],
    asks: [{ at: 'B2', key: '=4*A2', w: ['le périmètre du carré', 'периметр квадрата'], how: 'Периметр квадрата: P = 4 × сторона. Сторона — в A2.', alt: '`=A2*4` или `=A2+A2+A2+A2`', trap: '`=A2^4` — это четвёртая степень, а не 4 × сторона' },
      { at: 'C2', key: '=A2^2', w: ['l\'aire du carré', 'площадь квадрата'], how: 'Площадь квадрата: S = сторона² = сторона × сторона. Сторона — в A2.', alt: '`=A2*A2`', trap: '`=A2*2` — это удвоение, а не квадрат' }] },
  { fr: 'l\'aire d\'un triangle rectangle à partir des longueurs des deux côtés de l\'angle droit', ru: 'площадь прямоугольного треугольника по длинам двух катетов',
    head: ['Côté 1 (cm)', 'Côté 2 (cm)', 'Aire (cm²)'], n: 2, lo: [3, 3], hi: [20, 20],
    asks: [{ at: 'C2', key: '=A2*B2/2', w: ['l\'aire du triangle rectangle', 'площадь прямоугольного треугольника'], how: 'Площадь прямоугольного треугольника — половина произведения катетов: S = катет × катет ÷ 2. Катеты — в A2 и B2.', alt: '`=(A2*B2)/2` или `=A2*B2*0,5`', trap: '`=A2*B2` — это площадь прямоугольника, вдвое больше' }] },
  { fr: 'l\'aire d\'un triangle à partir de la longueur d\'une base et de la hauteur relative à cette base', ru: 'площадь треугольника по основанию и высоте, проведённой к нему',
    head: ['Base (cm)', 'Hauteur (cm)', 'Aire (cm²)'], n: 2, lo: [4, 3], hi: [20, 15],
    asks: [{ at: 'C2', key: '=A2*B2/2', w: ['l\'aire du triangle', 'площадь треугольника'], how: 'Площадь треугольника — половина произведения основания на высоту: S = основание × высота ÷ 2. Основание — в A2, высота — в B2.', alt: '`=(A2*B2)/2` или `=A2*B2*0,5`', trap: '`=A2*B2` — без деления на 2 получится вдвое больше' }] },
  { fr: 'le volume d\'un pavé droit à partir de sa longueur, de sa largeur et de sa hauteur', ru: 'объём прямоугольного параллелепипеда по длине, ширине и высоте',
    head: ['Longueur (cm)', 'Largeur (cm)', 'Hauteur (cm)', 'Volume (cm³)'], n: 3, lo: [5, 2, 2], hi: [20, 10, 12],
    asks: [{ at: 'D2', key: '=A2*B2*C2', w: ['le volume du pavé droit', 'объём параллелепипеда'], how: 'Объём прямоугольного параллелепипеда: V = длина × ширина × высота. Они — в A2, B2 и C2.', alt: '`=C2*B2*A2` (порядок множителей не важен)', trap: '`=A2+B2+C2` — это сумма, а не объём' }] },
  { fr: 'le volume d\'un cube à partir de la longueur de son arête', ru: 'объём куба по длине его ребра',
    head: ['Arête (cm)', 'Volume (cm³)'], n: 1, lo: [2], hi: [15],
    asks: [{ at: 'B2', key: '=A2^3', w: ['le volume du cube', 'объём куба'], how: 'Объём куба: V = ребро³ = ребро × ребро × ребро. Ребро — в A2.', alt: '`=A2*A2*A2`', trap: '`=A2*3` — это утроение, а не куб' }] },
  { fr: 'le périmètre d\'un cercle et l\'aire du disque à partir de leur rayon', ru: 'длину окружности и площадь круга по их радиусу',
    frn: ' On prend 3,14 comme valeur approchée de π.', run: ' Число π берут приближённо: 3,14.',
    head: ['Rayon (cm)', 'Périmètre (cm)', 'Aire (cm²)'], n: 1, lo: [2], hi: [20],
    asks: [{ at: 'B2', key: '=2*3,14*A2', w: ['le périmètre du cercle', 'длину окружности'], how: 'Длина окружности: 2 × π × радиус, а π ≈ 3,14 — по условию. Радиус — в A2.', alt: '`=3,14*2*A2` или `=6,28*A2`', trap: '`=3,14*A2^2` — это площадь круга, а не длина окружности' },
      { at: 'C2', key: '=3,14*A2^2', w: ['l\'aire du disque', 'площадь круга'], how: 'Площадь круга: π × радиус², а π ≈ 3,14 — по условию. Радиус — в A2.', alt: '`=3,14*A2*A2`', trap: '`=3,14*A2*2` — это длина окружности (2 × π × r), а не площадь: квадрат — не удвоение' }] }
];
function tbGeo(r) {
  const G = r.pick(TB_GEO), sh = {};
  G.head.forEach((h, j) => { sh[TB_COLN[j] + '1'] = h; });
  for (let j = 0; j < G.n; j++) tbPut(sh, TB_COLN[j] + '2', r.ri(G.lo[j], G.hi[j]));
  G.asks.forEach(k => { sh[k.at] = k.key; });
  return { G, sh };
}
/* QCM: one formula in one cell, the usual slips of writing */
const TB_SYN = [
  { at: 'D1', n: 3, fr: 'la somme des nombres des cellules A1, B1 et C1', ru: 'сумму чисел из ячеек A1, B1 и C1',
    rights: ['=A1+B1+C1', '=SOMME(A1:C1)'], how: 'Сумма трёх ячеек: `=A1+B1+C1` или функцией: `=SOMME(A1:C1)` — от A1 до C1.',
    W: f => [{ f: '=(A1:C1)', why: 'диапазон без функции: таблица не знает, что с ним делать, и покажет ошибку — нужна функция SOMME' },
      { f: f.slice(1), why: 'нет знака «=»: таблица покажет этот текст, а не сумму' },
      { f: '=SOMME(A1;C1)', why: 'точка с запятой означает «и»: сложатся только A1 и C1, без B1' },
      { f: '=A1+C1', why: 'забыта ячейка B1' }, { f: '=SUM(A1:C1)', why: 'это английское название, во французской таблице функция называется SOMME' },
      { f: '=A1*B1*C1', why: 'это произведение, а не сумма' }] },
  { at: 'C1', n: 2, fr: 'le produit des nombres des cellules A1 et B1', ru: 'произведение чисел из ячеек A1 и B1',
    rights: ['=A1*B1'], how: 'Произведение — знак `*`: `=A1*B1`.',
    W: () => [{ f: '=A1×B1', why: 'знак × таблица не понимает: умножение — звёздочка `*`' }, { f: 'A1*B1', why: 'нет знака «=»: таблица покажет этот текст' },
      { f: '=A1+B1', why: 'это сумма, а не произведение' }, { f: '=SOMME(A1:B1)', why: 'SOMME складывает, а нужно умножить' }, { f: '=A1B1', why: 'между адресами нет знака действия — таблица покажет ошибку' }] },
  { at: 'C1', n: 2, fr: 'la moyenne des nombres des cellules A1 et B1', ru: 'среднее чисел из ячеек A1 и B1',
    rights: ['=(A1+B1)/2', '=MOYENNE(A1:B1)'], how: 'Среднее двух чисел — их сумма, делённая на 2: `=(A1+B1)/2`; или функцией: `=MOYENNE(A1:B1)`.',
    W: f => [{ f: '=A1+B1/2', why: 'деление выполняется раньше сложения: на 2 разделится только B1' },
      { f: f.slice(1), why: 'нет знака «=»: таблица покажет этот текст' }, { f: '=(A1+B1):2', why: 'двоеточие в таблице — это «от … до», а не деление; деление — знак `/`' },
      { f: '=SOMME(A1:B1)', why: 'это сумма — её ещё нужно разделить на 2' }, { f: '=(A1+B1)÷2', why: 'знак ÷ таблица не понимает: деление — косая черта `/`' }] },
  { at: 'C1', n: 2, fr: 'la différence entre le double du nombre de la cellule A1 et le nombre de la cellule B1', ru: 'разность удвоенного числа из A1 и числа из B1',
    rights: ['=2*A1-B1'], how: 'Удвоенное число из A1 — `2*A1`, из него вычитаем число из B1: `=2*A1-B1`.',
    W: () => [{ f: '=2A1-B1', why: 'между 2 и A1 нет знака умножения — таблица покажет ошибку' }, { f: '=2*(A1-B1)', why: 'так удваивается вся разность, а не только A1' },
      { f: '=2*B1-A1', why: 'перепутаны ячейки: удваивать нужно A1' }, { f: '2*A1-B1', why: 'нет знака «=»: таблица покажет этот текст' }, { f: '=2×A1-B1', why: 'знак × таблица не понимает: умножение — звёздочка `*`' }] },
  { at: 'B1', n: 1, fr: 'le triple du nombre de la cellule A1 augmenté de 4', ru: 'утроенное число из A1, увеличенное на 4',
    rights: ['=3*A1+4'], how: 'Утроенное число из A1 — `3*A1`, потом прибавляем 4: `=3*A1+4`. Умножение выполняется раньше сложения, скобки не нужны.',
    W: () => [{ f: '=3*x+4', why: 'в таблице нет «x»: вместо неизвестного пишут адрес ячейки' }, { f: '=3*(A1+4)', why: 'так 4 прибавляется до умножения: получится 3 × (A1 + 4)' },
      { f: '=3A1+4', why: 'между 3 и A1 нет знака умножения — таблица покажет ошибку' }, { f: '=4*A1+3', why: 'перепутаны числа: умножать нужно на 3, а прибавлять 4' }] },
  { at: 'B1', n: 1, fr: 'le carré du nombre de la cellule A1', ru: 'квадрат числа из ячейки A1',
    rights: ['=A1^2', '=A1*A1'], how: 'Квадрат — число, умноженное само на себя: `=A1*A1`, или степень: `=A1^2`.',
    W: () => [{ f: '=A1*2', why: 'это удвоение, а не квадрат' }, { f: '=A1²', why: 'знак ² таблица не понимает: степень пишут через `^`' },
      { f: '=2^A1', why: 'это 2 в степени A1, а не A1 в квадрате' }, { f: 'A1^2', why: 'нет знака «=»: таблица покажет этот текст' }] }
];

topic({ id: 'tb.ecrire', ch: 'tb', lvl: 1, calc: false, variants: 5, inter: [4],
  ru: 'Формула в ячейке', fr: 'Saisir une formule',
  hints: [
    'Формула начинается со знака «=». Без него таблица покажет набранный текст, а не результат.',
    'Вместо чисел пиши адреса ячеек, где они стоят: `=B3*C3`, а не `=1,5*4`. Тогда при другом числе в ячейке результат пересчитается сам.',
    'Знаки действий: `+`, `-`, `*` (умножить), `/` (разделить), `^` (степень). Порядок действий обычный, скобки — как в математике: `=(B1+4)*2`.'],
  gen(r, vi) {
    if (vi === 0) {   /* a bill: price × quantity */
      const { arts, sh } = tbBill(r), i = r.ri(0, 3), rw = i + 2, at = 'D' + rw, key = '=B' + rw + '*C' + rw, t = arts[i];
      const p = tbNum(sh, 'B' + rw), n = tbNum(sh, 'C' + rw), v = tbNum(sh, at);
      return { q: L('Une papeterie prépare une facture à l\'aide de la feuille de calcul ci-dessous. Quelle formule peut-on saisir dans la cellule ' + at + ' pour calculer le prix total des ' + t[1] + ' ?',
        'Магазин канцтоваров готовит счёт в таблице ниже («Article» — товар, «Prix» — цена за штуку, «Quantité» — количество, «Total» — итог). Какую формулу можно ввести в ячейку ' + at + ', чтобы вычислить общую стоимость ' + t[2] + '?'),
        fig: tabFig(sh, { q: { [at]: '?' } }), ans: FX(sh, at, key), live: sh, sol: [
          'Общая стоимость = цена за штуку × количество. Товар «' + t[0] + '» — в строке ' + rw + ': цена в B' + rw + ', количество в C' + rw + '.',
          'Формула: ' + tbQ(key) + ' (или ' + tbQ('=C' + rw + '*B' + rw) + '). Знак «=» в начале обязателен, умножение — звёздочка `*`.',
          'Почему адреса, а не числа: ' + tbQ('=' + tbC(p) + '*' + n) + ' тоже покажет ' + nf(v) + ', но если поменять цену или количество, итог не пересчитается.'] };
    }
    if (vi === 1) {   /* a formula of geometry */
      const { G, sh } = tbGeo(r), k = r.pick(G.asks), shown = Object.assign({}, sh);
      return { q: L('La feuille de calcul ci-dessous permet de calculer ' + G.fr + '.' + (G.frn || '') + ' Quelle formule peut-on saisir dans la cellule ' + k.at + ' pour calculer ' + k.w[0] + ' ?',
        'Таблица ниже вычисляет ' + G.ru + '.' + (G.run || '') + ' Какую формулу можно ввести в ячейку ' + k.at + ', чтобы вычислить ' + k.w[1] + '?'),
        fig: tabFig(shown, { q: { [k.at]: '?' } }), ans: FX(sh, k.at, k.key), live: sh, sol: [
          k.how,
          'Формула: ' + tbQ(k.key) + '; подойдёт и ' + k.alt + '. Таблица покажет ' + nf(tbNum(sh, k.at)) + '.',
          'Частая ошибка: ' + k.trap + '.'] };
    }
    if (vi === 2) {   /* a two-step program in one cell */
      const ops = tbProg2(r), x0 = r.nz(-6, 9), sh = { A1: 'Nombre choisi', B1: tbC(x0), A2: 'Résultat', B2: tbProgF(ops, 'B1') };
      const ch = tbProgChain(ops, 'B1'), key = sh.B2, par = tbParWhy(ops);
      return { q: L('Voici un programme de calcul. Le nombre choisi est saisi dans la cellule B1 de la feuille de calcul. Quelle formule faut-il saisir dans la cellule B2 pour obtenir le résultat du programme ?',
        'Вот программа вычислений (' + tbProgRu(ops) + '). Выбранное число вводят в ячейку B1 таблицы. Какую формулу нужно ввести в ячейку B2, чтобы получить результат программы?'),
        fig: tbFig2(tbProgFig(ops), tabFig(sh, { q: { B2: '?' } })), ans: FX(sh, 'B2', key), live: sh, sol: [
          'Число берём из ячейки B1 и выполняем шаги по порядку: ' + ch.slice(1).map(tbQ).join(' → ') + '. Формула: ' + tbQ(key) + '.',
          par || 'Скобки не нужны: умножение (и степень) таблица и так выполнит раньше сложения и вычитания — как в программе.',
          'Проверка для числа ' + nf(x0) + ' из B1: таблица покажет ' + nf(tbNum(sh, 'B2')) + '. Подставь число сам и пройди программу — должно совпасть.'] };
    }
    if (vi === 3) {   /* QCM: how a formula is written */
      const S = r.pick(TB_SYN), right = r.pick(S.rights), sh = {};
      let vs; do vs = r.distinct(S.n, 2, 15); while (S.n === 1 && (vs[0] === 2 || vs[0] === 4));   /* A1 = 2 or 4: `=A1*2` and `=2^A1` would show the square too */
      vs.forEach((v, j) => tbPut(sh, TB_COLN[j] + '1', v));
      const ws = tbOpts(r, right, S.W(right), 3);
      return { q: L('On veut obtenir dans la cellule ' + S.at + ' ' + S.fr + '. Quelle formule peut-on saisir dans cette cellule ?', 'Нужно получить в ячейке ' + S.at + ' ' + S.ru + '. Какую формулу можно ввести в эту ячейку?'),
        fig: tabFig(sh, { cols: S.n + 1, rows: 1, q: { [S.at]: '?' } }), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0),
        live: Object.assign({}, sh, { [S.at]: right }), sol: [S.how, tbWhy(ws)] };
    }
    /* vi 4: live sheet — type the formula and change the numbers */
    if (r() < 0.5) {
      const ops = tbProg2(r), x0 = r.nz(-6, 9), base = { A1: 'Nombre choisi', B1: tbC(x0), A2: 'Résultat' }, key = tbProgF(ops, 'B1');
      return { q: L('Voici un programme de calcul. Saisir dans la cellule B2 une formule qui affiche le résultat du programme pour le nombre de la cellule B1. Modifier ensuite le nombre de la cellule B1 pour vérifier.',
        'Вот программа вычислений (' + tbProgRu(ops) + '). Введи в ячейку B2 формулу, которая показывает результат программы для числа из ячейки B1. Потом поменяй число в B1 и проверь.'),
        fig: tbProgFig(ops), ans: SHEET(base, { B2: key }, ['B2'], { edit: ['B1'], cols: 3, rows: 3 }), sol: [
          'Шаги программы по порядку, начиная с адреса B1: ' + tbProgChain(ops, 'B1').slice(1).map(tbQ).join(' → ') + '. Формула: ' + tbQ(key) + '.',
          tbParWhy(ops) || 'Скобки не нужны: умножение (и степень) таблица и так выполнит раньше сложения и вычитания.',
          'Поменяй число в B1 — результат в B2 пересчитается сам. Ради этого в формуле и пишут адрес, а не число.'] };
    }
    const { G, sh } = tbGeo(r), k = r.pick(G.asks), base = tbWithout(sh, G.asks.map(a => a.at)), inputs = TB_COLN.slice(0, G.n).map(c => c + '2');
    G.asks.forEach(a => { if (a !== k) base[a.at] = a.key; });
    return { q: L('La feuille de calcul ci-dessous doit permettre de calculer ' + G.fr + '.' + (G.frn || '') + ' Saisir dans la cellule ' + k.at + ' une formule qui calcule ' + k.w[0] + '. Modifier ensuite ' + (G.n > 1 ? 'les nombres de la ligne 2' : 'le nombre de la cellule A2') + ' pour vérifier.',
      'Таблица ниже должна вычислять ' + G.ru + '.' + (G.run || '') + ' Введи в ячейку ' + k.at + ' формулу, которая вычисляет ' + k.w[1] + '. Потом поменяй ' + (G.n > 1 ? 'числа в строке 2' : 'число в A2') + ' и проверь.'),
      ans: SHEET(base, { [k.at]: k.key }, [k.at], { edit: [inputs[0] + ':' + inputs[inputs.length - 1]], cols: G.head.length + 1, rows: 3 }), sol: [
        k.how,
        'Формула: ' + tbQ(k.key) + '; подойдёт и ' + k.alt + '.',
        'Частая ошибка: ' + k.trap + '.'] };
  } });

/* =====================================================================================================
   tb.fonctions — SOMME and MOYENNE (MAX and MIN only now and then): a range «first:last», «;» is «and»
   ===================================================================================================== */
/* a series by values: row 1 — the values, row 2 — how many (horizontal, as in the sujets); G — the total */
const TB_EFF = [
  { fr: 'la répartition par âge des élèves inscrits au club d\'échecs', ru: 'сколько учеников каждого возраста записались в шахматный клуб',
    tot: ['le nombre total d\'élèves inscrits au club d\'échecs', 'общее число учеников, записавшихся в клуб'], lab: 'Âge (ans)', short: 'Âge', vals: [11, 12, 13, 14, 15], lo: 1, hi: 9,
    row1: 'возрасты', many: 'учеников', moy: ['l\'âge moyen des élèves inscrits au club d\'échecs', 'средний возраст учеников клуба', 'возраст'],
    half: v => ['Plus de la moitié des élèves inscrits ont ' + v + ' ans ou plus.', 'Больше половины записавшихся учеников — в возрасте ' + v + ' лет и старше.'] },
  { fr: 'les pointures des élèves d\'une classe de 3e', ru: 'размеры обуви учеников 3e', tot: ['le nombre total d\'élèves de la classe', 'общее число учеников класса'],
    lab: 'Pointure', short: 'Pointure', vals: [36, 37, 38, 39, 40], lo: 1, hi: 9, row1: 'размеры обуви', many: 'учеников', moy: ['la pointure moyenne des élèves de la classe', 'средний размер обуви учеников класса', 'размер'],
    half: v => ['Plus de la moitié des élèves de la classe chaussent du ' + v + ' ou plus.', 'Больше половины учеников класса носят обувь ' + v + '-го размера или больше.'] },
  { fr: 'les notes obtenues par les élèves d\'une classe à un contrôle', ru: 'оценки учеников класса за контрольную', tot: ['le nombre total d\'élèves qui ont passé le contrôle', 'общее число учеников, писавших контрольную'],
    lab: 'Note', short: 'Note', vals: [8, 10, 12, 14, 16], lo: 1, hi: 8, row1: 'оценки', many: 'учеников', moy: ['la note moyenne de la classe', 'среднюю оценку класса', 'оценка'],
    half: v => ['Plus de la moitié des élèves ont obtenu une note supérieure ou égale à ' + v + '.', 'Больше половины учеников получили ' + v + ' или больше.'] },
  { fr: 'le nombre de buts marqués par une équipe de football à chaque match de la saison', ru: 'сколько голов забивала футбольная команда в матчах сезона',
    tot: ['le nombre total de matchs joués', 'общее число сыгранных матчей'], lab: 'Buts marqués', short: 'Buts', vals: [0, 1, 2, 3, 4], lo: 1, hi: 9, row1: 'числа голов', many: 'матчей',
    moy: ['le nombre moyen de buts marqués par match', 'среднее число голов за матч', 'число голов'],
    half: v => ['Lors de plus de la moitié des matchs, l\'équipe a marqué au moins ' + (v === 1 ? 'un but' : v + ' buts') + '.', 'Больше чем в половине матчей команда забила ' + (v === 1 ? 'хотя бы один гол' : 'не меньше ' + v + ' голов') + '.'] },
  { fr: 'le nombre de frères et sœurs des élèves d\'une classe', ru: 'сколько братьев и сестёр у учеников класса', tot: ['le nombre total d\'élèves de la classe', 'общее число учеников класса'],
    lab: 'Frères et sœurs', short: 'Frères et sœurs', vals: [0, 1, 2, 3, 4], lo: 1, hi: 9, row1: 'числа братьев и сестёр', many: 'учеников',
    moy: ['le nombre moyen de frères et sœurs par élève', 'среднее число братьев и сестёр на ученика', 'число братьев и сестёр'],
    half: v => ['Plus de la moitié des élèves ont au moins ' + (v === 1 ? 'un frère ou une sœur' : v + ' frères et sœurs') + '.', 'Больше половины учеников имеют ' + (v === 1 ? 'хотя бы одного брата или сестру' : 'не меньше ' + (v === 2 ? 'двух' : 'трёх') + ' братьев и сестёр') + '.'] },
  { fr: 'le nombre de livres lus pendant les vacances par les élèves d\'une classe', ru: 'сколько книг прочитали ученики класса за каникулы', tot: ['le nombre total d\'élèves de la classe', 'общее число учеников класса'],
    lab: 'Livres lus', short: 'Livres lus', vals: [0, 1, 2, 3, 4], lo: 1, hi: 9, row1: 'числа книг', many: 'учеников',
    moy: ['le nombre moyen de livres lus par élève', 'среднее число прочитанных книг на ученика', 'число книг'],
    half: v => ['Plus de la moitié des élèves ont lu au moins ' + (v === 1 ? 'un livre' : v + ' livres') + '.', 'Больше половины учеников прочитали хотя бы ' + (v === 1 ? 'одну книгу' : v === 2 ? 'две книги' : 'три книги') + '.'] }
];
function tbEff(r) {
  const E = r.pick(TB_EFF), sh = {};
  tbRow(sh, 1, E.lab, E.vals); tbRow(sh, 2, 'Effectif', E.vals.map(() => r.ri(E.lo, E.hi)));
  sh.G1 = 'Total'; sh.G2 = '=SOMME(B2:F2)';
  return { E, sh };
}
/* a series by days or months (vertical): rows 2–7, the result in row 8 */
const TB_FLAV = [['Vanille', 'à la vanille', 'ванильного'], ['Chocolat', 'au chocolat', 'шоколадного'], ['Fraise', 'à la fraise', 'клубничного'], ['Citron', 'au citron', 'лимонного'],
  ['Pistache', 'à la pistache', 'фисташкового'], ['Café', 'au café', 'кофейного'], ['Framboise', 'à la framboise', 'малинового'], ['Mangue', 'à la mangue', 'мангового']];
const TB_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const TB_MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'];
const TB_MONTHS_RU = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь'];
const TB_SER = [
  { fr: 'La feuille de calcul ci-dessous donne le nombre de livres vendus chaque mois par une librairie.', ru: 'В таблице — сколько книг продавал книжный магазин каждый месяц.',
    head: ['Mois', 'Livres vendus'], rows: TB_MONTHS, lo: 120, hi: 480, tot: ['le nombre total de livres vendus de janvier à juin', 'общее число книг, проданных с января по июнь'] },
  { fr: 'La feuille de calcul ci-dessous donne le nombre de visiteurs d\'un musée chaque jour de la semaine.', ru: 'В таблице — сколько посетителей было в музее каждый день недели.',
    head: ['Jour', 'Visiteurs'], rows: TB_DAYS, lo: 35, hi: 160, tot: ['le nombre total de visiteurs de la semaine', 'общее число посетителей за неделю'] },
  { fr: 'La feuille de calcul ci-dessous donne le nombre de spectateurs d\'un cinéma chaque jour de la semaine.', ru: 'В таблице — сколько зрителей было в кинотеатре каждый день недели.',
    head: ['Jour', 'Spectateurs'], rows: TB_DAYS, lo: 60, hi: 250, tot: ['le nombre total de spectateurs de la semaine', 'общее число зрителей за неделю'] }
];
function tbSer(r, lab8, small) {
  const S = r.pick(TB_SER), sh = { A1: S.head[0], B1: S.head[1] };
  S.rows.forEach((d, i) => { sh['A' + (i + 2)] = d; tbPut(sh, 'B' + (i + 2), small ? r.ri(12, 98) : r.ri(S.lo, S.hi)); });
  sh.A8 = lab8;
  return { S, sh };
}
/* temperatures (horizontal, as in the sujets: «On a oublié de calculer la moyenne…») and the marks of a student (vertical) */
function tbTemp(r) {
  const y0 = r.ri(2018, 2021), sh = {}, t = r.ri(180, 330);
  tbRow(sh, 1, 'Année', [0, 1, 2, 3, 4].map(k => y0 + k)); tbRow(sh, 2, 'Température (°C)', [0, 1, 2, 3, 4].map(() => (t + r.ri(-45, 45)) / 10));
  sh.A4 = 'Moyenne';
  return { sh, y0 };
}
function tbMarks(r) {
  const p = tbWho(r), sh = { A1: 'Contrôle', B1: 'Note' };
  const ns = [0, 1, 2, 3, 4].map(() => r.ri(6, 19) + (r() < 0.3 ? 0.5 : 0));
  ns.forEach((v, i) => { sh['A' + (i + 2)] = 'Contrôle ' + (i + 1); tbPut(sh, 'B' + (i + 2), v); });
  return { p, sh };
}

topic({ id: 'tb.fonctions', ch: 'tb', lvl: 1, calc: false, variants: 5, inter: [4],
  ru: 'Функции SOMME и MOYENNE', fr: 'Les fonctions SOMME et MOYENNE',
  hints: [
    '`=SOMME(B2:B7)` складывает все числа от B2 до B7, `=MOYENNE(B2:B7)` находит их среднее. В скобках — диапазон: первая ячейка, двоеточие, последняя.',
    'Двоеточие — «от … до», точка с запятой — «и»: `=SOMME(B2;B7)` сложит только две ячейки, B2 и B7.',
    'В диапазон берут только данные: не захватывай ячейку, в которую пишешь формулу (таблица покажет ошибку), и не путай строку значений со строкой количеств.'],
  gen(r, vi) {
    if (vi === 0) {   /* the total: SOMME */
      if (r() < 0.5) {
        const { E, sh } = tbEff(r), key = '=SOMME(B2:F2)';
        return { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. Quelle formule peut-on saisir dans la cellule G2 pour obtenir ' + E.tot[0] + ' ?',
          'В таблице — ' + E.ru + ' («Effectif» — количество, «Total» — итог). Какую формулу можно ввести в ячейку G2, чтобы получить ' + E.tot[1] + '?'),
          fig: tabFig(sh, { q: { G2: '?' } }), ans: FX(sh, 'G2', key), live: sh, sol: [
            'Количества ' + E.many + ' — в строке 2, от B2 до F2. Итог — их сумма: ' + tbQ(key) + '. Подойдёт и ' + tbQ('=B2+C2+D2+E2+F2') + '. Таблица покажет ' + nf(tbNum(sh, 'G2')) + '.',
            'Строку 1 не складываем: там ' + E.row1 + ', а не количества.',
            'Саму G2 в диапазон не включаем: ' + tbQ('=SOMME(B2:G2)') + ' ссылается на свою же ячейку — таблица покажет ошибку.'] };
      }
      const { S, sh } = tbSer(r, 'Total'), key = '=SOMME(B2:B7)';
      sh.B8 = key;
      return { q: L(S.fr + ' Quelle formule peut-on saisir dans la cellule B8 pour calculer ' + S.tot[0] + ' ?', S.ru + ' Какую формулу можно ввести в ячейку B8, чтобы вычислить ' + S.tot[1] + '?'),
        fig: tabFig(sh, { q: { B8: '?' } }), ans: FX(sh, 'B8', key), live: sh, sol: [
          'Числа стоят в столбце B, от B2 до B7 (в B1 — заголовок). Их сумма: ' + tbQ(key) + '; подойдёт и ' + tbQ('=B2+B3+B4+B5+B6+B7') + '. Таблица покажет ' + nf(tbNum(sh, 'B8')) + '.',
          'Двоеточие — «от … до»: в диапазон входят все шесть ячеек. ' + tbQ('=SOMME(B2;B7)') + ' сложила бы только две — B2 и B7.',
          'B8 в диапазон не включаем: формула не может ссылаться на свою же ячейку.'] };
    }
    if (vi === 1) {   /* the mean: MOYENNE (sometimes MAX, MIN) */
      if (r() < 0.5) {
        const { sh, y0 } = tbTemp(r), key = '=MOYENNE(B2:F2)';
        sh.B4 = key;
        return { q: L('La feuille de calcul ci-dessous donne la température maximale relevée le 15 août dans un village, de ' + y0 + ' à ' + (y0 + 4) + '. La moyenne de ces températures n\'a pas encore été calculée. Quelle formule peut-on saisir dans la cellule B4 pour l\'obtenir ?',
          'В таблице — самая высокая температура 15 августа в одной деревне с ' + y0 + ' по ' + (y0 + 4) + ' год («Année» — год). Среднее этих температур ещё не посчитано. Какую формулу можно ввести в ячейку B4, чтобы его получить?'),
          fig: tabFig(sh, { q: { B4: '?' } }), ans: FX(sh, 'B4', key), live: sh, sol: [
            'Температуры — в строке 2, от B2 до F2 (в строке 1 — годы). Их среднее: ' + tbQ(key) + '. Таблица покажет ' + nf(tbNum(sh, 'B4')) + '.',
            'Так же верно ' + tbQ('=SOMME(B2:F2)/5') + ' или ' + tbQ('=(B2+C2+D2+E2+F2)/5') + ': сумма пяти температур, делённая на 5.',
            'Ловушка: ' + tbQ('=B2+C2+D2+E2+F2/5') + ' — без скобок на 5 разделится только F2. И не путай строки: ' + tbQ('=MOYENNE(B1:F1)') + ' — это средний год.'] };
      }
      const { p, sh } = tbMarks(r), k = r() < 0.8 ? 0 : r.ri(1, 2), fn = ['MOYENNE', 'MAX', 'MIN'][k], key = '=' + fn + '(B2:B6)';
      sh.A7 = ['Moyenne', 'Meilleure note', 'Moins bonne note'][k]; sh.B7 = key;
      const what = [['la moyenne de ses notes', 'среднее её оценок', 'среднее его оценок'], ['sa meilleure note', 'её лучшую оценку', 'его лучшую оценку'], ['sa moins bonne note', 'её худшую оценку', 'его худшую оценку']][k];
      return { q: L('La feuille de calcul ci-dessous donne les notes ' + tbDe(p.n) + ' en mathématiques ce trimestre. Quelle formule doit-on saisir en cellule B7 pour calculer ' + what[0] + ' ?',
        'В таблице — оценки ' + p.n + ' по математике за триместр («Contrôle» — контрольная, «Note» — оценка). Какую формулу нужно ввести в ячейку B7, чтобы вычислить ' + tbG(p, what[2], what[1]) + '?'),
        fig: tabFig(sh, { q: { B7: '?' } }), ans: FX(sh, 'B7', key), live: sh, sol: [
          'Оценки — в столбце B, от B2 до B6 (в B1 — заголовок).',
          k === 0 ? 'Среднее — функция MOYENNE: ' + tbQ(key) + '. Так же верно ' + tbQ('=SOMME(B2:B6)/5') + ' — сумма пяти оценок, делённая на 5. Таблица покажет ' + nf(tbNum(sh, 'B7')) + '.'
            : (k === 1 ? 'Наибольшее число диапазона — функция MAX: ' : 'Наименьшее число диапазона — функция MIN: ') + tbQ(key) + '. Таблица покажет ' + nf(tbNum(sh, 'B7')) + '.',
          k === 0 ? 'Ловушка: ' + tbQ('=B2+B3+B4+B5+B6/5') + ' — без скобок на 5 разделится только B6.' : 'Формула лучше числа ' + nf(tbNum(sh, 'B7')) + ': если оценку исправят, ответ пересчитается сам.'] };
    }
    if (vi === 2) {   /* what a function shows */
      const { S, sh } = tbSer(r, 'Résultat', true), u = r();
      let f, rows;
      if (u < 0.35) { const i = r.ri(2, 4), j = r.ri(i + 2, Math.min(7, i + 3)); f = '=SOMME(B' + i + ':B' + j + ')'; rows = [i, j]; }
      else if (u < 0.65) {
        const i = r.ri(2, 5), j = r.ri(i + 1, Math.min(7, i + 3)), k = j - i + 1;
        let s = 0; for (let x = i; x <= j; x++) s += tbNum(sh, 'B' + x);
        const fix = (k - s % k) % k; tbPut(sh, 'B' + j, tbNum(sh, 'B' + j) + fix);
        f = '=MOYENNE(B' + i + ':B' + j + ')'; rows = [i, j];
      } else if (u < 0.8) { const i = r.ri(2, 4), j = r.ri(i + 2, 7); f = '=SOMME(B' + i + ';B' + j + ')'; rows = [i, j]; }
      else { f = '=' + r.pick(['MAX', 'MIN']) + '(B2:B7)'; rows = [2, 7]; }
      sh.B8 = f;
      const v = tbNum(sh, 'B8'), cells = []; for (let x = rows[0]; x <= rows[1]; x++) cells.push('B' + x);
      const nums = cells.map(a => nf(tbNum(sh, a)));
      let how;
      if (/;/.test(f)) how = ['Внимание: между адресами точка с запятой, а не двоеточие. Это «и», а не «от … до»: функция берёт только две ячейки — B' + rows[0] + ' и B' + rows[1] + '.', nf(tbNum(sh, 'B' + rows[0])) + ' + ' + nf(tbNum(sh, 'B' + rows[1])) + ' = ' + nf(v) + '.'];
      else if (/SOMME/.test(f)) how = ['Двоеточие — «от … до»: складываются ячейки ' + cells.join(', ') + ' (' + tbPl(cells.length, 'ячейка', 'ячейки', 'ячеек') + ', обе крайние входят).', nums.join(' + ') + ' = ' + nf(v) + '.'];
      else if (/MOYENNE/.test(f)) how = ['MOYENNE — среднее ячеек ' + cells.join(', ') + ': их сумма, делённая на их количество (' + cells.length + ').', '(' + nums.join(' + ') + ') ÷ ' + cells.length + ' = ' + nf(v * cells.length) + ' ÷ ' + cells.length + ' = ' + nf(v) + '.'];
      else how = [(/MAX/.test(f) ? 'MAX — наибольшее' : 'MIN — наименьшее') + ' из чисел от B2 до B7: ' + nums.join(', ') + '.', 'Ответ: ' + nf(v) + '.'];
      return { q: L(S.fr + ' Dans la cellule B8, on a saisi la formule ' + tbQ(f) + '. Quel nombre s\'affiche dans la cellule B8 ?',
        S.ru + ' В ячейку B8 ввели формулу ' + tbQ(f) + '. Какое число появится в ячейке B8?'),
        fig: tabFig(sh, { sel: 'B8', q: { B8: '?' } }), ans: N(v), live: sh, sol: how };
    }
    if (vi === 3) {   /* QCM: the slips with functions */
      if (r() < 0.5) {
        const { E, sh } = tbEff(r), right = '=SOMME(B2:F2)';
        const W = [{ f: '=SOMME(B1:F1)', why: 'в строке 1 ' + E.row1 + ', а не количества' }, { f: '=SOMME(B2;F2)', why: 'точка с запятой — «и»: сложатся только B2 и F2' },
          { f: '=SUM(B2:F2)', why: 'английское название, во французской таблице — SOMME' }, { f: 'SOMME(B2:F2)', why: 'нет знака «=»: таблица покажет этот текст' },
          { f: '=(B2:F2)', why: 'диапазон без функции — таблица покажет ошибку' }, { f: '=SOMME(B2:G2)', why: 'в диапазон попала сама G2 — формула ссылается на свою ячейку, таблица покажет ошибку' },
          { f: '=MOYENNE(B2:F2)', why: 'это среднее количество, а не итог' }];
        const ws = tbOpts(r, right, W, 3);
        return { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. Quelle formule peut-on saisir dans la cellule G2 pour obtenir ' + E.tot[0] + ' ?',
          'В таблице — ' + E.ru + ' («Effectif» — количество, «Total» — итог). Какую формулу можно ввести в ячейку G2, чтобы получить ' + E.tot[1] + '?'),
          fig: tabFig(sh, { q: { G2: '?' } }), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), live: sh, sol: [
            'Итог — сумма количеств из строки 2, от B2 до F2: ' + tbQ(right) + '.', tbWhy(ws)] };
      }
      let t; do t = tbMarks(r); while (Math.abs(tbNum(t.sh, 'B2') + tbNum(t.sh, 'B6') - 2 * [2, 3, 4, 5, 6].reduce((s, k) => s + tbNum(t.sh, 'B' + k), 0) / 5) < 1e-9);   /* `=MOYENNE(B2;B6)` must not show the mean too */
      const { p, sh } = t, right = '=MOYENNE(B2:B6)';
      sh.A7 = 'Moyenne'; sh.B7 = right;
      const W = [{ f: '=SOMME(B2:B6)', why: 'это сумма оценок, её ещё нужно разделить на 5' }, { f: '=B2+B3+B4+B5+B6/5', why: 'без скобок на 5 разделится только B6' },
        { f: '=MOYENNE(B2;B6)', why: 'точка с запятой — «и»: это среднее только двух оценок, B2 и B6' }, { f: '=AVERAGE(B2:B6)', why: 'английское название, во французской таблице — MOYENNE' },
        { f: '=MOYENNE(B2:B7)', why: 'в диапазон попала сама B7 — формула ссылается на свою ячейку, таблица покажет ошибку' }];
      const ws = tbOpts(r, right, W, 3);
      return { q: L('La feuille de calcul ci-dessous donne les notes ' + tbDe(p.n) + ' en mathématiques ce trimestre. Quelle formule peut-on saisir dans la cellule B7 pour calculer la moyenne de ses notes ?',
        'В таблице — оценки ' + p.n + ' по математике за триместр. Какую формулу можно ввести в ячейку B7, чтобы вычислить среднее ' + tbG(p, 'его', 'её') + ' оценок?'),
        fig: tabFig(sh, { q: { B7: '?' } }), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), live: sh, sol: [
          'Среднее пяти оценок от B2 до B6: ' + tbQ(right) + '. Таблица покажет ' + nf(tbNum(sh, 'B7')) + '.', tbWhy(ws)] };
    }
    /* vi 4: live sheet — the total of a column, then copied to the right */
    const fl = r.sh(TB_FLAV.slice()).slice(0, 3);
    const base = { A1: 'Jour', B1: fl[0][0], C1: fl[1][0], D1: fl[2][0], A8: 'Total' };
    TB_DAYS.forEach((d, i) => { base['A' + (i + 2)] = d; ['B', 'C', 'D'].forEach(c => tbPut(base, c + (i + 2), r.ri(8, 60))); });
    const key = { B8: '=SOMME(B2:B7)', C8: '=SOMME(C2:C7)', D8: '=SOMME(D2:D7)' };
    return { q: L('Un glacier a noté le nombre de glaces vendues chaque jour pour chaque parfum. Saisir dans la cellule B8 une formule qui calcule le nombre total de glaces ' + fl[0][1] + ' vendues dans la semaine, puis la recopier vers la droite jusqu\'à la cellule D8.',
      'Продавец мороженого записал, сколько порций каждого вкуса он продавал каждый день («Jour» — день). Введи в ячейку B8 формулу, которая считает, сколько всего порций ' + fl[0][2] + ' мороженого продано за неделю, и скопируй её вправо до ячейки D8.'),
      ans: SHEET(base, key, ['B8:D8'], { cols: 4, rows: 8 }), sol: [
        'Числа столбца B — от B2 до B7. В B8: ' + tbQ(key.B8) + ' (или ' + tbQ('=B2+B3+B4+B5+B6+B7') + ').',
        'Копируем вправо: «Recopier →», потом касание D8. Буквы в адресах сдвигаются, и в C8 получится ' + tbQ(key.C8) + ', в D8 — ' + tbQ(key.D8) + '. Каждый итог считает свой столбец.'] };
  } });

/* =====================================================================================================
   tb.etirer — «étirer», «recopier»: one formula for the first cell, its addresses move with it
   ===================================================================================================== */
/* prices: b € once (0 — none), then a € per unit; x in row 1 (B1:F1), the price in row 2 */
const TB_TARIF = [
  { fr: (a, b) => 'Une salle de sport propose le tarif suivant : ' + eur(b) + ' d\'inscription, puis ' + eur(a) + ' par séance.', ru: (a, b) => 'Спортзал: ' + eur(b) + ' за запись, потом ' + eur(a) + ' за каждое занятие.',
    lab: 'Nombre de séances', labRu: 'число занятий', b: [20, 25, 30, 40, 50], a: [4, 5, 6, 7, 8, 4.5, 5.5], xs: [[1, 2, 3, 4, 5], [2, 4, 6, 8, 10], [5, 10, 15, 20, 25]] },
  { fr: (a, b) => 'Un centre de loisirs propose le tarif suivant : ' + eur(b) + ' d\'inscription, puis ' + eur(a) + ' par demi-journée.', ru: (a, b) => 'Центр досуга: ' + eur(b) + ' за запись, потом ' + eur(a) + ' за каждые полдня.',
    lab: 'Nombre de demi-journées', labRu: 'число полудней', b: [10, 12, 15, 20], a: [2.5, 3, 3.5, 4, 4.5], xs: [[1, 2, 3, 4, 5], [2, 4, 6, 8, 10]] },
  { fr: (a, b) => 'Un loueur de vélos propose le tarif suivant : ' + eur(b) + ' de forfait, puis ' + eur(a) + ' par heure de location.', ru: (a, b) => 'Прокат велосипедов: фиксированная плата ' + eur(b) + ', потом ' + eur(a) + ' за каждый час.',
    lab: 'Nombre d\'heures', labRu: 'число часов', b: [3, 4, 5, 6], a: [1.5, 2, 2.5, 3], xs: [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]] },
  { fr: (a, b) => 'Une compagnie de taxis applique le tarif suivant : ' + eur(b) + ' de prise en charge, puis ' + eur(a) + ' par kilomètre parcouru.', ru: (a, b) => 'Такси: ' + eur(b) + ' за посадку, потом ' + eur(a) + ' за каждый километр.',
    lab: 'Distance (km)', labRu: 'расстояние в км', b: [3, 4, 5], a: [1.2, 1.5, 1.8, 2], xs: [[5, 10, 15, 20, 25], [2, 4, 6, 8, 10]] },
  { fr: a => 'Dans un cinéma, une place coûte ' + eur(a) + '.', ru: a => 'В кинотеатре билет стоит ' + eur(a) + '.',
    lab: 'Nombre de places', labRu: 'число билетов', b: [0], a: [6.5, 7, 7.5, 8.5, 9], xs: [[1, 2, 3, 4, 5], [2, 4, 6, 8, 10]] },
  { fr: a => 'À la piscine, une entrée coûte ' + eur(a) + '.', ru: a => 'Вход в бассейн стоит ' + eur(a) + '.',
    lab: 'Nombre d\'entrées', labRu: 'число посещений', b: [0], a: [2.8, 3.2, 3.5, 4.1], xs: [[1, 2, 3, 4, 5], [5, 10, 15, 20, 25]] }
];
function tbTarif(r) {
  const T = r.pick(TB_TARIF), a = r.pick(T.a), b = r.pick(T.b), xs = r.pick(T.xs), sh = {};
  tbRow(sh, 1, T.lab, xs); sh.A2 = 'Prix (€)';
  const key = b ? '=' + tbC(b) + '+' + tbC(a) + '*B1' : '=' + tbC(a) + '*B1';
  sh.B2 = key;
  const full = tabFill(sh, 'B2', 'F2');
  return { T, a, b, xs, key, sh: full, fr: T.fr(a, b), ru: T.ru(a, b) };
}
/* the usual wrong formulas for a price «b + a × x» */
function tbTarifW(t) {
  const { a, b, xs } = t, A = tbC(a), B = tbC(b), x1 = xs[0];
  return b ? [{ f: '=' + B + '+' + A + '*x', why: 'в таблице нет «x»: вместо неизвестного пишут адрес ячейки, B1' },
    { f: '=' + B + '+' + A + '*' + x1, why: 'вместо адреса B1 стоит число ' + x1 + ': после протягивания во всех ячейках будет одна и та же цена' },
    { f: '=' + A + '+' + B + '*B1', why: 'перепутаны числа: ' + eur(b) + ' платят один раз, а ' + eur(a) + ' — за каждую единицу' },
    { f: '=' + B + '*B1+' + A + '*B1', why: 'так и ' + eur(b) + ' умножаются на число из B1, а их платят один раз' },
    { f: '=' + B + '+' + A + '*A1', why: 'в A1 — текст «' + t.T.lab + '», а не число: таблица покажет ошибку' }]
    : [{ f: '=' + A + '*x', why: 'в таблице нет «x»: вместо неизвестного пишут адрес ячейки, B1' },
      { f: '=' + A + '*' + x1, why: 'вместо адреса B1 стоит число ' + x1 + ': после протягивания во всех ячейках будет одна и та же цена' },
      { f: '=' + A + '+B1', why: 'цену нужно умножить на число, а не прибавить к нему' },
      { f: '=' + A + '*A1', why: 'в A1 — текст «' + t.T.lab + '», а не число: таблица покажет ошибку' },
      { f: '=B1/' + A, why: 'нужно умножить на цену, а не разделить' }];
}
/* a column filled down: totals of a row, a bill, a conversion */
const TB_PAYS = ['France', 'Italie', 'Japon', 'Brésil', 'Canada', 'Espagne', 'Kenya', 'Norvège', 'Chine', 'Australie'];
/* with the article (« obtenues par la Norvège ») and in Russian, in the genitive (« медалей Норвегии ») */
const TB_PAYS_ART = { France: 'la France', Italie: 'l\'Italie', Japon: 'le Japon', 'Brésil': 'le Brésil', Canada: 'le Canada', Espagne: 'l\'Espagne', Kenya: 'le Kenya', 'Norvège': 'la Norvège', Chine: 'la Chine', Australie: 'l\'Australie' };
const TB_PAYS_RU = { France: 'Франции', Italie: 'Италии', Japon: 'Японии', 'Brésil': 'Бразилии', Canada: 'Канады', Espagne: 'Испании', Kenya: 'Кении', 'Norvège': 'Норвегии', Chine: 'Китая', Australie: 'Австралии' };
function tbDown(r) {
  const u = r.ri(0, 2), n = r.ri(4, 6), last = n + 1;
  if (u === 0) {
    const sh = { A1: 'Pays', B1: 'Or', C1: 'Argent', D1: 'Bronze', E1: 'Total' };
    r.sh(TB_PAYS.slice()).slice(0, n).forEach((p, i) => { const rw = i + 2; sh['A' + rw] = p; ['B', 'C', 'D'].forEach(c => tbPut(sh, c + rw, r.ri(2, 40))); sh['E' + rw] = '=SOMME(B' + rw + ':D' + rw + ')'; });
    return { sh, at: 'E2', to: 'E' + last, key: '=SOMME(B2:D2)', fr: 'La feuille de calcul ci-dessous donne le nombre de médailles obtenues par quelques pays lors d\'une compétition sportive. Quelle formule a pu être saisie en E2 avant d\'être étirée vers le bas jusqu\'à la cellule E' + last + ' ?',
      ru: 'В таблице — сколько медалей получили несколько стран на соревнованиях («Pays» — страна, «Or», «Argent», «Bronze» — золото, серебро, бронза). Какую формулу могли ввести в E2, прежде чем протянуть её вниз до ячейки E' + last + '?',
      how: 'Total — все медали страны: золото + серебро + бронза. Для страны из строки 2 это ячейки от B2 до D2: ' + tbQ('=SOMME(B2:D2)') + ' или ' + tbQ('=B2+C2+D2') + '.',
      trap: 'Ловушка — ' + tbQ('=SOMME(B2:B' + last + ')') + ': это золотые медали всех стран (столбец), а не все медали одной страны (строка).' };
  }
  if (u === 1) {
    const { sh } = tbBill(r, n);
    return { sh, at: 'D2', to: 'D' + last, key: '=B2*C2', fr: 'Une papeterie prépare une facture à l\'aide de la feuille de calcul ci-dessous. Quelle formule peut-on entrer dans la cellule D2 afin de la recopier vers le bas jusqu\'à la cellule D' + last + ' ?',
      ru: 'Магазин канцтоваров готовит счёт в таблице ниже («Prix» — цена за штуку, «Quantité» — количество). Какую формулу можно ввести в ячейку D2, чтобы потом скопировать её вниз до ячейки D' + last + '?',
      how: 'Total — цена за штуку × количество. Для строки 2: ' + tbQ('=B2*C2') + ' (или ' + tbQ('=C2*B2') + ').',
      trap: 'Ловушка — числа вместо адресов, например ' + tbQ('=' + sh.B2 + '*' + sh.C2) + ': в D2 ответ верный, но после копирования во всех строках будет одно и то же.' };
  }
  const sh = { A1: 'Vitesse (km/h)', B1: 'Vitesse (m/s)' };
  r.distinct(n, 1, 8).sort((x, y) => x - y).forEach((k, i) => { tbPut(sh, 'A' + (i + 2), 18 * k); sh['B' + (i + 2)] = '=A' + (i + 2) + '/3,6'; });
  return { sh, at: 'B2', to: 'B' + last, key: '=A2/3,6', fr: 'La feuille de calcul ci-dessous sert à convertir des vitesses en mètres par seconde. On rappelle que, pour convertir une vitesse de km/h en m/s, on la divise par 3,6. Quelle formule peut-on saisir dans la cellule B2 avant de la recopier vers le bas jusqu\'à la cellule B' + last + ' ?',
    ru: 'Таблица переводит скорости в метры в секунду («Vitesse» — скорость). Напоминание: чтобы перевести скорость из км/ч в м/с, её делят на 3,6. Какую формулу можно ввести в ячейку B2, прежде чем скопировать её вниз до ячейки B' + last + '?',
    how: 'Скорость в км/ч — в A2, её делим на 3,6: ' + tbQ('=A2/3,6') + '. (Почему 3,6: 1 км/ч — это 1000 м за 3600 с, то есть 1000 ÷ 3600 = 1 ÷ 3,6 м/с.)',
    trap: 'Ловушка — ' + tbQ('=A2*3,6') + ': так переводят обратно, из м/с в км/ч.' };
}
/* CE 2025: the value of a formula after it is stretched one cell */
function tbStretch1(r) {
  for (let g = 0; g < 50; g++) {
    const a = r.sgn() * r.ri(2, 6), b = r.sgn() * r.ri(1, 15), p = r.nz(-6, 9); let q; do q = r.nz(-6, 9); while (q === p);
    const f = x => a * x + b, right = f(q), w = [f(p), f(f(p)), -a * q + b];
    if (new Set([right].concat(w)).size === 4 && [right].concat(w).every(v => Math.abs(v) < 400)) return { a, b, p, q, right, w };
  }
  return null;
}

topic({ id: 'tb.etirer', ch: 'tb', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Протянуть формулу', fr: 'Étirer une formule',
  hints: [
    'Протягивают («étirer», «recopier») вниз — номера строк в адресах растут: `=B2*C2` в D2 становится `=B3*C3` в D3. Вправо — сдвигаются буквы столбцов: `=3*B1+5` в B2 становится `=3*C1+5` в C2.',
    'Поэтому формулу пишут только для первой ячейки, с адресами её строки или её столбца, — остальное таблица сделает сама.',
    'Проверь формулу на одной ячейке: подставь числа из таблицы и сравни с тем, что там стоит. Число вместо адреса или буква x в формуле — ошибка.'],
  gen(r, vi) {
    if (vi === 0) {   /* horizontal: x in row 1, the formula of B2 stretched to the right */
      const t = tbTarif(r), x1 = t.xs[0], ex = tbNum(t.sh, 'B2');
      return { q: L(t.fr + ' Le prix à payer est calculé à l\'aide de la feuille de calcul ci-dessous. Quelle formule a-t-on pu saisir dans la cellule B2 avant de l\'étirer vers la droite jusqu\'à la cellule F2 ?',
        t.ru + ' Цена считается в таблице ниже («' + t.T.lab + '» — ' + t.T.labRu + ', «Prix» — цена). Какую формулу могли ввести в ячейку B2, прежде чем протянуть её вправо до ячейки F2?'),
        fig: tabFig(t.sh), ans: FX(t.sh, 'B2', t.key, { fill: 'F2' }), live: t.sh, sol: [
          'В B2 — цена для числа из B1: ' + (t.b ? eur(t.b) + ' + ' : '') + eur(t.a) + ' × (число из B1). Формула: ' + tbQ(t.key) + (t.b ? ' (или ' + tbQ('=' + tbC(t.a) + '*B1+' + tbC(t.b)) + ')' : '') + '.',
          'Проверка: в B1 — ' + x1 + ', ' + (t.b ? nf(t.b) + ' + ' : '') + nf(t.a) + ' × ' + x1 + ' = ' + nf(ex) + ' — как в B2.',
          'При протягивании вправо в C2 окажется ' + tbQ(tabShift(t.key, 1, 0)) + ', в D2 — ' + tbQ(tabShift(t.key, 2, 0)) + ': каждая ячейка берёт число над собой. Поэтому в формуле — адрес B1, а не буква x и не число ' + x1 + '.'] };
    }
    if (vi === 1) {   /* vertical: a column stretched down */
      const d = tbDown(r), full = tabFill(d.sh, d.at, d.to), at2 = d.at[0] + '3';
      return { q: L(d.fr, d.ru), fig: tabFig(full), ans: FX(full, d.at, d.key, { fill: d.to }), live: full, sol: [
        d.how,
        'При протягивании вниз номер строки в адресах растёт: в ' + at2 + ' окажется ' + tbQ(tabShift(d.key, 0, 1)) + ' — формула каждой строки берёт числа своей строки.',
        d.trap] };
    }
    if (vi === 2) {   /* QCM: which formula was stretched */
      const t = tbTarif(r), ws = tbOpts(r, t.key, tbTarifW(t), 3);
      return { q: L(t.fr + ' Le prix à payer est calculé à l\'aide de la feuille de calcul ci-dessous. Parmi les quatre formules suivantes, laquelle a pu être saisie dans la cellule B2 avant d\'être étirée vers la droite ?',
        t.ru + ' Цена считается в таблице ниже. Какую из четырёх формул могли ввести в ячейку B2, прежде чем протянуть её вправо?'),
        fig: tabFig(t.sh), ans: MQ(r, [tbQ(t.key)].concat(ws.map(w => tbQ(w.f))), 0), live: t.sh, sol: [
          'Цена для числа из B1: ' + (t.b ? eur(t.b) + ' + ' : '') + eur(t.a) + ' × (число из B1) — это ' + tbQ(t.key) + '. Проверка: ' + (t.b ? nf(t.b) + ' + ' : '') + nf(t.a) + ' × ' + t.xs[0] + ' = ' + nf(tbNum(t.sh, 'B2')) + ' — как в B2.',
          tbWhy(ws)] };
    }
    if (vi === 3) {   /* QCM (CE 2025): the value after stretching one cell */
      const s = tbStretch1(r), hor = r() < 0.5, f0 = '=' + s.a + '*A1' + (s.b > 0 ? '+' : '-') + Math.abs(s.b);
      const sh = hor ? { A1: tbC(s.p), B1: tbC(s.q), A2: f0 } : { A1: tbC(s.p), A2: tbC(s.q), B1: f0 };
      const from = hor ? 'A2' : 'B1';
      const f1 = hor ? tabShift(f0, 1, 0) : tabShift(f0, 0, 1), src = hor ? 'B1' : 'A2';
      const live = Object.assign({}, sh, { B2: f1 });
      const opts = [s.right].concat(s.w).map(v => nf(v));
      const ab = v => (v < 0 ? '(' + nf(v) + ')' : nf(v));
      return { q: L('On a saisi la formule ' + tbQ(f0) + ' dans la cellule ' + from + ', puis on l\'a étirée jusqu\'à la cellule B2. Quel nombre s\'affiche alors dans la cellule B2 ?',
        'В ячейку ' + from + ' ввели формулу ' + tbQ(f0) + ' и протянули её до ячейки B2. Какое значение получится в ячейке B2?'),
        fig: tabFig(sh, { cols: 2, rows: 2, q: { B2: '?' } }), ans: MQ(r, opts, 0), live, sol: [
          (hor ? 'Формулу протянули вправо: буква в адресе сдвигается на один столбец, A1 → B1.' : 'Формулу протянули вниз: номер строки в адресе растёт на 1, A1 → A2.') + ' В B2 окажется ' + tbQ(f1) + '.',
          'В ' + src + ' — число ' + nf(s.q) + ': ' + nf(s.a) + ' × ' + ab(s.q) + (s.b > 0 ? ' + ' : ' − ') + Math.abs(s.b) + ' = ' + nf(s.right) + '.',
          'Почему не другие варианты: ' + nf(s.w[0]) + ' — значение самой ' + from + ' (как будто формула не сдвинулась); ' + nf(s.w[1]) + ' — так вышло бы, если взять число из ' + from + ' (' + nf(s.w[0]) + ') вместо ' + src + '; ' + nf(s.w[2]) + ' — перепутан знак множителя: ' + nf(-s.a) + ' вместо ' + nf(s.a) + '.'] };
    }
    /* vi 4: live sheet — the price, stretched to the right */
    const t = tbTarif(r), base = tbWithout(t.sh, ['B2:F2']);
    base.A2 = 'Prix (€)';
    const key = {}; ['B', 'C', 'D', 'E', 'F'].forEach(c => { key[c + '2'] = t.sh[c + '2']; });
    return { q: L(t.fr + ' Saisir dans la cellule B2 une formule qui calcule le prix à payer pour le nombre de la cellule B1, puis l\'étirer vers la droite jusqu\'à la cellule F2.',
      t.ru + ' Введи в ячейку B2 формулу, которая считает цену для числа из ячейки B1, и протяни её вправо до ячейки F2.'),
      ans: SHEET(base, key, ['B2:F2'], { cols: 6, rows: 2 }), sol: [
        'В B2: ' + tbQ(t.key) + ' — цена для числа из B1.',
        'Протягиваем вправо: «Recopier →», потом касание F2. В C2 будет ' + tbQ(key.C2) + ', в F2 — ' + tbQ(key.F2) + '. Каждая ячейка берёт число над собой.'] };
  } });

/* =====================================================================================================
   tb.programme — a calculation program in the sheet: one formula for the whole program (stretched), one row per step,
   reading the start number that gives a result
   ===================================================================================================== */
/* programs of two or three steps; lin — only those whose result is an affine function of the start number
   (then a result comes from one start number only) */
function tbProg3(r, lin) {
  const a = r.ri(2, 5), b = r.ri(1, 9), c = r.ri(2, 5), d = r.ri(1, 9);
  const L = [[{ t: 'sub', a: b }, { t: 'mul', a: c }], [{ t: 'add', a: b }, { t: 'mul', a: c }], [{ t: 'mul', a }, { t: 'add', a: b }, { t: 'mul', a: c }],
    [{ t: 'mul', a }, { t: 'sub', a: b }, { t: 'mul', a: c }], [{ t: 'add', a: r.ri(1, 5) }, { t: 'sq' }, { t: 'subsq' }], [{ t: 'add', a: b }, { t: 'mul', a: c }, { t: 'sub', a: d }]];
  const Q = [[{ t: 'add', a: r.ri(1, 6) }, { t: 'sq' }], [{ t: 'sq' }, { t: 'addx', a: r.pick([1, 2, 3]) }, { t: 'add', a: b }], [{ t: 'add', a: b }, { t: 'mulx' }],
    [{ t: 'mul', a }, { t: 'sub', a: b }, { t: 'sq' }], [{ t: 'sub', a: b }, { t: 'mulx' }, { t: 'add', a: d }]];
  return r.pick(lin ? L : L.concat(Q, Q));
}
/* the program run on a number, in words for a solution: «−2 + 3 = 1; 1 × 4 = 4» */
function tbRunRu(ops, x0) {
  let v = x0; const ab = u => (u < 0 ? '(' + nf(u) + ')' : nf(u)), out = [];
  ops.forEach(o => {
    let w, t;
    switch (o.t) {
      case 'add': w = v + o.a; t = nf(v) + ' + ' + nf(o.a); break;
      case 'sub': w = v - o.a; t = nf(v) + ' − ' + nf(o.a); break;
      case 'mul': w = v * o.a; t = ab(v) + ' × ' + nf(o.a); break;
      case 'sq': w = v * v; t = ab(v) + '²'; break;
      case 'addx': w = v + o.a * x0; t = nf(v) + ' + ' + (o.a === 1 ? ab(x0) : o.a + ' × ' + ab(x0)); break;
      case 'subsq': w = v - x0 * x0; t = nf(v) + ' − ' + ab(x0) + '²'; break;
      default: w = v * x0; t = ab(v) + ' × ' + ab(x0);
    }
    out.push(t + ' = ' + nf(w)); v = w;
  });
  return out.join('; ');
}
/* the sheet of a program: start numbers in row 1 (B1…), the results in row 2 (the formula of B2 stretched) */
function tbProgSheet(ops, xs) {
  const sh = {}, last = TB_COLN[xs.length];
  tbRow(sh, 1, 'Nombre choisi', xs); sh.A2 = 'Résultat'; sh.B2 = tbProgF(ops, 'B1');
  return { sh: tabFill(sh, 'B2', last + '2'), last };
}
/* one row per step: the formula of a step uses the cell above it (and B1 for «le nombre de départ») */
function tbStepF(o, prev, i) {
  switch (o.t) {
    case 'add': return '=' + prev + '+' + tbC(o.a);
    case 'sub': return '=' + prev + '-' + tbC(o.a);
    case 'mul': return i === 0 ? '=' + tbC(o.a) + '*' + prev : '=' + prev + '*' + tbC(o.a);
    case 'sq': return '=' + prev + '^2';
    case 'addx': return '=' + prev + '+' + (o.a === 1 ? 'B1' : o.a + '*B1');
    case 'subsq': return '=' + prev + '-B1^2';
    default: return '=' + prev + '*B1';
  }
}
const TB_STEPS = [
  () => [{ t: 'add', a: 2 }, { t: 'sq' }, { t: 'subsq' }],
  r => [{ t: 'add', a: r.ri(3, 9) }, { t: 'sq' }, { t: 'subsq' }],
  r => [{ t: 'mul', a: r.ri(2, 5) }, { t: 'add', a: r.ri(1, 9) }, { t: 'mulx' }],
  r => [{ t: 'sub', a: r.ri(1, 9) }, { t: 'mulx' }, { t: 'add', a: r.ri(1, 9) }],
  r => [{ t: 'add', a: r.ri(1, 9) }, { t: 'mul', a: r.ri(2, 5) }, { t: 'sub', a: r.ri(1, 9) }],
  r => [{ t: 'sq' }, { t: 'addx', a: r.pick([2, 3]) }, { t: 'sub', a: r.ri(1, 9) }]
];
/* a wrong formula of a step, and why */
function tbStepTrap(o, prev, i, x0) {
  if (i === 0) return o.t === 'sq' ? '`=B1*2` — это удвоение, а не квадрат' : 'число вместо адреса (например, ' + tbQ(tbTidyNum(tbStepF(o, x0 < 0 ? '(' + tbC(x0) + ')' : tbC(x0), 0))) + ') — после протягивания во всех столбцах будет одно и то же';
  switch (o.t) {
    case 'sq': return tbQ('=B1^2') + ' — это квадрат исходного числа, а нужен квадрат результата предыдущего шага (' + prev + ')';
    case 'subsq': return tbQ('=' + prev + '-' + prev + '^2') + ' — вычитать нужно квадрат исходного числа (B1), а не результата';
    case 'mulx': return tbQ('=' + prev + '*' + prev) + ' — умножать нужно на исходное число (B1), а не на результат';
    case 'addx': return tbQ('=' + prev + '+' + (o.a === 1 ? prev : o.a + '*' + prev)) + ' — прибавлять нужно ' + (o.a === 1 ? 'исходное число' : (o.a === 2 ? 'удвоенное' : 'утроенное') + ' исходное число') + ' (B1), а не результат';
    default: return tbQ(tbStepF(o, 'B1', i)) + ' — шаг выполняется с результатом предыдущего шага (' + prev + '), а не с исходным числом';
  }
}

topic({ id: 'tb.programme', ch: 'tb', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Программа вычислений в таблице', fr: 'Programme de calcul et tableur',
  hints: [
    'Каждый шаг программы — действие с числом из ячейки: «Multiplier par 3» — `*3`, «Ajouter 5» — `+5`, «Élever le résultat au carré» — `^2`. Вместо выбранного числа — адрес его ячейки.',
    'Вся программа в одной формуле — расставь скобки, чтобы действия шли в порядке программы: `=(B1+4)*3`. Если шаги в разных строках, формула шага берёт результат из ячейки над ней.',
    'Найти исходное число по результату: найди результат в строке результатов и посмотри, какое число стоит над ним.'],
  gen(r, vi) {
    if (vi === 0) {   /* the whole program in one formula, stretched to the right */
      const ops = tbProg3(r), s0 = r.ri(-4, 0), xs = [0, 1, 2, 3, 4].map(k => s0 + k), { sh } = tbProgSheet(ops, xs), key = sh.B2;
      return { q: L('Voici un programme de calcul. On a utilisé un tableur pour calculer le résultat de ce programme pour plusieurs nombres de départ. Quelle formule a-t-on pu saisir dans la cellule B2 avant de l\'étirer vers la droite jusqu\'à la cellule F2 ?',
        'Вот программа вычислений (' + tbProgRu(ops) + '). Её результаты для нескольких исходных чисел посчитали в таблице. Какую формулу могли ввести в ячейку B2, прежде чем протянуть её вправо до ячейки F2?'),
        fig: tbFig2(tbProgFig(ops), tabFig(sh)), ans: FX(sh, 'B2', key, { fill: 'F2' }), live: sh, sol: [
          'Исходное число для B2 — в B1. Шаги по порядку: ' + tbProgChain(ops, 'B1').slice(1).map(tbQ).join(' → ') + '. Формула: ' + tbQ(key) + '.',
          tbParWhy(ops) || 'Скобки не нужны: умножение и степень таблица и так выполнит раньше сложения и вычитания — как в программе.',
          'Проверка: для ' + nf(xs[0]) + ' из B1 таблица показывает ' + nf(tbNum(sh, 'B2')) + '. После протягивания в C2 будет ' + tbQ(sh.C2) + ' — каждая ячейка берёт число над собой.'] };
    }
    if (vi === 1) {   /* one row per step */
      const ops = r.pick(TB_STEPS)(r), xs = r.distinct(3, -5, 9).sort((p, q) => p - q), sh = {};
      tbRow(sh, 1, 'Nombre choisi', xs);
      ops.forEach((o, i) => { const rw = i + 2; sh['A' + rw] = tbOp(o, i === 0)[0]; sh['B' + rw] = tbStepF(o, 'B' + (rw - 1), i); });
      let full = sh; ops.forEach((o, i) => { full = tabFill(full, 'B' + (i + 2), 'D' + (i + 2)); });
      const k = r.ri(0, ops.length - 1), rw = k + 2, at = 'B' + rw, key = full[at], prev = 'B' + (rw - 1), o = ops[k];
      return { q: L('Voici un programme de calcul. Dans la feuille de calcul ci-dessous, chaque ligne correspond à une étape du programme, et chaque colonne à un nombre de départ. Quelle formule a-t-on pu saisir dans la cellule ' + at + ' avant de l\'étirer vers la droite jusqu\'à la cellule D' + rw + ' ?',
        'Вот программа вычислений (' + tbProgRu(ops) + '). В таблице каждая строка — шаг программы, каждый столбец — своё исходное число. Какую формулу могли ввести в ячейку ' + at + ', прежде чем протянуть её вправо до ячейки D' + rw + '?'),
        fig: tabFig(full, { q: { [at]: '?' } }), ans: FX(full, at, key, { fill: 'D' + rw }), live: full, sol: [
          'Строка ' + rw + ' — шаг «' + tbOp(o, k === 0)[0] + '» (' + tbOp(o, k === 0)[1] + '). ' + (k === 0 ? 'Это первый шаг: он применяется к выбранному числу из B1.' : 'Результат предыдущего шага — в ячейке над ней, ' + prev + '.'),
          'Формула: ' + tbQ(key) + (o.t === 'sq' ? ' (или ' + tbQ('=' + prev + '*' + prev) + ')' : '') + '. Для ' + nf(xs[0]) + ' таблица покажет ' + nf(tbNum(full, at)) + '.',
          'Ловушка: ' + tbStepTrap(o, prev, k, xs[0]) + '.'] };
    }
    if (vi === 2) {   /* the start number that gives a result */
      const ops = tbProg3(r, true), s0 = r.ri(-4, 0), n = r.pick([5, 6]), xs = [0, 1, 2, 3, 4, 5].slice(0, n).map(k => s0 + k), { sh, last } = tbProgSheet(ops, xs);
      const vals = xs.map((_, j) => tbNum(sh, TB_COLN[j + 1] + '2')), j0 = vals.indexOf(0), j = j0 >= 0 && r() < 0.6 ? j0 : r.ri(0, n - 1), t = vals[j], col = TB_COLN[j + 1];
      return { q: L('Voici un programme de calcul. On a utilisé un tableur pour calculer le résultat de ce programme pour plusieurs nombres de départ. À l\'aide de la feuille de calcul, donner un nombre de départ pour lequel le programme donne ' + nf(t) + ' comme résultat.',
        'Вот программа вычислений (' + tbProgRu(ops) + '). Её результаты для нескольких исходных чисел посчитали в таблице. По таблице назови исходное число, для которого программа даёт результат ' + nf(t) + '.'),
        fig: tbFig2(tbProgFig(ops), tabFig(sh)), ans: N(xs[j]), live: sh, sol: [
          'Результаты — в строке 2. Число ' + nf(t) + ' стоит в ячейке ' + col + '2; над ним, в ' + col + '1, — исходное число ' + nf(xs[j]) + '.',
          'Проверка по программе: ' + tbRunRu(ops, xs[j]) + '.',
          'Другого ответа нет: формула ' + tbQ(sh.B2) + ' — это ' + (ops.some(o => o.t === 'subsq') ? 'после раскрытия скобок ' : '') + 'линейное выражение, и каждый результат получается ровно из одного исходного числа.'] };
    }
    if (vi === 3) {   /* QCM: which formula was stretched down */
      const ops = tbProg3(r), s0 = r.ri(-4, 0), xs = [0, 1, 2, 3, 4, 5].map(k => s0 + k), sh = { A1: 'Nombre choisi', B1: 'Résultat' };
      xs.forEach((x, i) => tbPut(sh, 'A' + (i + 2), x));
      sh.B2 = tbProgF(ops, 'A2');
      const full = tabFill(sh, 'B2', 'B7'), right = sh.B2, x0 = xs[0], num = x0 < 0 ? '(' + tbC(x0) + ')' : tbC(x0);
      const W = [{ f: tbTidyNum(right.replace(/A2/g, num)), why: 'вместо адреса A2 стоит число ' + nf(x0) + ': после протягивания во всех строках был бы один и тот же результат' },
        { f: right.replace(/A2/g, 'x'), why: 'в таблице нет «x»: вместо неизвестного пишут адрес ячейки, A2' },
        { f: right.replace(/A2/g, 'A1'), why: 'в A1 — заголовок «Nombre choisi», а не число: таблица покажет ошибку' }];
      const P = /\(/.test(right) ? { f: right.replace(/[()]/g, ''), why: 'без скобок таблица выполнит действия в другом порядке: сначала степень и умножение, потом сложение и вычитание' } : null;
      const S2 = /\^2/.test(right) ? { f: right.replace(/\^2/g, '*2'), why: '«*2» — это удвоение, а не квадрат' } : null;
      W.push({ f: right.replace(/A2/g, 'B2'), why: 'B2 — сама ячейка с формулой: формула ссылается на себя, таблица покажет ошибку' });
      const forced = [S2, P].filter(w => w && r() < 0.6).slice(0, 2);
      const ws = forced.concat(tbOpts(r, right, W.concat([S2, P].filter(w => w && !forced.includes(w))), 3 - forced.length));
      return { q: L('Voici un programme de calcul. On a utilisé un tableur pour calculer ses résultats pour plusieurs nombres de départ. Parmi les quatre formules ci-dessous, laquelle a été saisie dans la cellule B2, puis étirée vers le bas ?',
        'Вот программа вычислений (' + tbProgRu(ops) + '). Её результаты для нескольких исходных чисел посчитали в таблице. Какую из четырёх формул ввели в ячейку B2, а потом протянули вниз?'),
        fig: tbFig2(tbProgFig(ops), tabFig(full)), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), live: full, sol: [
          'Исходное число для строки 2 — в A2. Шаги программы по порядку: ' + tbProgChain(ops, 'A2').slice(1).map(tbQ).join(' → ') + '. Это ' + tbQ(right) + '; проверка: для ' + nf(x0) + ' получается ' + nf(tbNum(full, 'B2')) + ', как в B2.',
          tbWhy(ws)] };
    }
    /* vi 4: live sheet — the program, stretched to the right */
    const ops = tbProg3(r), s0 = r.ri(-4, 0), xs = [0, 1, 2, 3, 4].map(k => s0 + k), { sh } = tbProgSheet(ops, xs), base = tbWithout(sh, ['B2:F2']);
    base.A2 = 'Résultat';
    const key = {}; ['B', 'C', 'D', 'E', 'F'].forEach(c => { key[c + '2'] = sh[c + '2']; });
    return { q: L('Voici un programme de calcul. Saisir dans la cellule B2 une formule qui calcule le résultat du programme pour le nombre de la cellule B1, puis l\'étirer vers la droite jusqu\'à la cellule F2.',
      'Вот программа вычислений (' + tbProgRu(ops) + '). Введи в ячейку B2 формулу, которая считает результат программы для числа из ячейки B1, и протяни её вправо до ячейки F2.'),
      fig: tbProgFig(ops), ans: SHEET(base, key, ['B2:F2'], { cols: 6, rows: 2 }), sol: [
        'Шаги по порядку, начиная с B1: ' + tbProgChain(ops, 'B1').slice(1).map(tbQ).join(' → ') + '. В B2: ' + tbQ(key.B2) + '.',
        tbParWhy(ops) || 'Скобки не нужны: умножение и степень таблица и так выполнит раньше сложения и вычитания.',
        'Протягиваем вправо: «Recopier →», потом касание F2. В C2 будет ' + tbQ(key.C2) + ' — каждая ячейка берёт число над собой.'] };
  } });

/* =====================================================================================================
   tb.fonction — a function in the sheet: x in row 1, f(x) in row 2 (g(x) in row 3), the formula of B2 stretched to the right;
   reading an image, an antecedent, a solution of f(x) = g(x)
   ===================================================================================================== */
/* a polynomial [c0, c1, c2] as a formula of cell c: [-5, 0, 3] → '3*B1^2-5' (never «-B1^2»: a sheet reads it as (−B1)²) */
function tbPolyF(P, c) {
  let e = '';
  for (let i = P.length - 1; i >= 0; i--) {
    const k = P[i]; if (!k) continue;
    const v = i === 2 ? c + '^2' : i === 1 ? c : '', t = !v ? tbC(k) : k === 1 ? v : k === -1 ? '-' + v : tbC(k) + '*' + v;
    e += e && t[0] !== '-' ? '+' + t : t;
  }
  return e || '0';
}
/* a function: { tex (input syntax, for $…$), F(c) — the formula of cell c without «=», f(x), lin — affine } */
function tbFun(r, kind) {
  const k = kind || r.pick(['aff', 'aff', 'sq1', 'sq2', 'fact', 'sq3']);
  if (k === 'aff') { const a = r.sgn() * r.ri(2, 9), b = r.sgn() * r.ri(1, 12); return { tex: lin(a, b), F: c => tbPolyF([b, a], c), f: x => a * x + b, lin: true, a, b }; }
  if (k === 'sq1') { const b = r.sgn() * r.ri(1, 6), c0 = r.sgn() * r.ri(1, 9); return { tex: quad(1, b, c0), F: c => tbPolyF([c0, b, 1], c), f: x => x * x + b * x + c0, sq: true }; }
  if (k === 'sq2') { const a = r.pick([2, 3, 4, 5, -2, -3]), c0 = r.sgn() * r.ri(1, 12); return { tex: quad(a, 0, c0), F: c => tbPolyF([c0, 0, a], c), f: x => a * x * x + c0, sq: true }; }
  if (k === 'sq3') { const a = r.pick([2, 3, -2]), b = r.sgn() * r.ri(1, 9); return { tex: quad(a, b, 0), F: c => tbPolyF([0, b, a], c), f: x => a * x * x + b * x, sq: true }; }
  const p = r.nz(-6, 6); let q; do q = r.nz(-6, 6); while (q === p || q === -p);
  const sg = v => (v > 0 ? '+' + v : String(v));
  return { tex: '(x' + sg(p) + ')(x' + sg(q) + ')', F: c => '(' + c + sg(p) + ')*(' + c + sg(q) + ')', f: x => (x + p) * (x + q), fact: true };
}
/* the sheet: x from s to s+4 in B1:F1, f(x) in row 2 (and g(x) in row 3) */
function tbFunSheet(fs, xs) {
  const sh = {}; tbRow(sh, 1, 'x', xs);
  let out = sh;
  fs.forEach((F, i) => { out['A' + (i + 2)] = i ? 'g(x)' : 'f(x)'; out['B' + (i + 2)] = '=' + F.F('B1'); out = tabFill(out, 'B' + (i + 2), 'F' + (i + 2)); });
  return out;
}
const tbXs = r => { const s0 = r.ri(-3, 0); return [0, 1, 2, 3, 4].map(k => s0 + k); };
/* f and g affine, f(x) = g(x) for one x of the table */
function tbMeet(r, xs) {
  for (let g = 0; g < 60; g++) {
    const xm = r.pick(xs), a1 = r.sgn() * r.ri(1, 6), a2 = r.sgn() * r.ri(1, 6), b1 = r.sgn() * r.ri(1, 9);
    if (a1 === a2) continue;
    const b2 = b1 + (a1 - a2) * xm;
    if (!b2 || Math.abs(b2) > 20 || Math.abs(a1) === 1 && Math.abs(a2) === 1) continue;
    const f = { tex: lin(a1, b1), F: c => tbPolyF([b1, a1], c), f: x => a1 * x + b1, lin: true }, gg = { tex: lin(a2, b2), F: c => tbPolyF([b2, a2], c), f: x => a2 * x + b2, lin: true };
    return { f, g: gg, xm };
  }
  return null;
}

topic({ id: 'tb.fonction', ch: 'tb', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Функция в таблице', fr: 'Fonction et tableur',
  hints: [
    'В строке 1 — значения $x$, в строке 2 — их образы $f(x)$. В формуле вместо $x$ пишут адрес ячейки с $x$: для B2 это B1. Буквы x таблица не знает.',
    'Квадрат: `B1^2` или `B1*B1`. Не `B1*2` — это удвоение. Знак умножения ставят везде: `3*B1`, а не `3B1`.',
    'Образ числа — под ним, в строке $f(x)$. Антецедент — наоборот: найди значение в строке $f(x)$ и посмотри на $x$ над ним. Решение $f(x)=g(x)$ — столбец, где в строках $f$ и $g$ одинаковые числа.'],
  gen(r, vi) {
    const xs = tbXs(r);
    if (vi === 0) {   /* the formula of f, stretched to the right */
      const F = tbFun(r), sh = tbFunSheet([F], xs), key = sh.B2;
      return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. On a calculé des images à l\'aide d\'un tableur. Quelle formule a-t-on pu saisir dans la cellule B2 avant de l\'étirer vers la droite jusqu\'à la cellule F2 ?',
        'Дана функция $f(x)=' + F.tex + '$. Её значения посчитали в таблице. Какую формулу могли ввести в ячейку B2, прежде чем протянуть её вправо до ячейки F2?'),
        fig: tabFig(sh), ans: FX(sh, 'B2', key, { fill: 'F2' }), live: sh, sol: [
          'В B2 считается образ числа из B1: в выражение $' + F.tex + '$ вместо $x$ подставляем адрес B1. Формула: ' + tbQ(key) + (F.sq ? ' (квадрат можно записать и как ' + tbQ('B1*B1') + ')' : '') + '.',
          'Проверка: в B1 — ' + nf(xs[0]) + ', $f(' + xs[0] + ')=' + nf(F.f(xs[0])).replace('−', '-') + '$ — как в B2.',
          'Ловушки: ' + tbQ('=' + F.F('x')) + ' — буквы x таблица не знает; ' + tbQ('=' + F.F('A1')) + ' — в A1 стоит текст «x», а не число; число вместо B1 — после протягивания во всех ячейках будет одно и то же.'] };
    }
    if (vi === 1) {   /* the formula of g in row 3 (f is in row 2) */
      const F = tbFun(r), a = r.sgn() * r.ri(2, 9), b = r.sgn() * r.ri(1, 12), G = { tex: lin(a, b), F: c => tbPolyF([b, a], c) };
      const sh = tbFunSheet([F, G], xs), key = sh.B3, fig = tbWithout(sh, ['C3:F3']);
      return { q: L('On considère les fonctions f et g définies par $f(x)=' + F.tex + '$ et $g(x)=' + G.tex + '$. On veut calculer les images par la fonction g dans la ligne 3. Quelle formule peut-on saisir dans la cellule B3 avant de l\'étirer vers la droite ?',
        'Даны функции $f(x)=' + F.tex + '$ и $g(x)=' + G.tex + '$. В строке 3 нужно посчитать значения функции g. Какую формулу можно ввести в ячейку B3, чтобы потом протянуть её вправо?'),
        fig: tabFig(fig, { cols: 6, rows: 3, q: { B3: '?' } }), ans: FX(sh, 'B3', key, { fill: 'F3' }), live: sh, sol: [
          'Строка 3 — значения $g(x)$. Число $x$ для столбца B — в B1, значит, в B3 пишем $' + G.tex + '$ с B1 вместо $x$: ' + tbQ(key) + '.',
          'Ловушка: ' + tbQ('=' + G.F('B2')) + ' — в B2 стоит $f(x)$, а не $x$. Формула строки 3 берёт $x$ из строки 1, как и формула строки 2.',
          'Проверка: $g(' + xs[0] + ')=' + nf(a * xs[0] + b).replace('−', '-') + '$; после протягивания в C3 будет ' + tbQ(sh.C3) + '.'] };
    }
    if (vi === 2) {   /* reading the table */
      const u = r.ri(0, 2);
      if (u === 2) {
        const m = tbMeet(r, xs), sh = tbFunSheet([m.f, m.g], xs), col = TB_COLN[xs.indexOf(m.xm) + 1];
        return { q: L('On considère les fonctions f et g définies par $f(x)=' + m.f.tex + '$ et $g(x)=' + m.g.tex + '$. On a calculé des images à l\'aide d\'un tableur. Par lecture du tableau ci-dessous, donner une solution de l\'équation $f(x)=g(x)$.',
          'Даны функции $f(x)=' + m.f.tex + '$ и $g(x)=' + m.g.tex + '$, их значения посчитали в таблице. По таблице найди решение уравнения $f(x)=g(x)$.'),
          fig: tabFig(sh), ans: N(m.xm), live: sh, sol: [
            'Решение уравнения $f(x)=g(x)$ — такое $x$, при котором в строках $f(x)$ и $g(x)$ стоят одинаковые числа.',
            'Это столбец ' + col + ': ' + col + '2 = ' + col + '3 = ' + nf(m.f.f(m.xm)) + '. Над ними, в ' + col + '1, — $x=' + m.xm + '$.',
            'Проверка: $f(' + m.xm + ')=' + nf(m.f.f(m.xm)).replace('−', '-') + '$ и $g(' + m.xm + ')=' + nf(m.g.f(m.xm)).replace('−', '-') + '$. Других решений нет: у прямых разные угловые коэффициенты, они пересекаются в одной точке.'] };
      }
      const F = tbFun(r, u === 1 ? 'aff' : null), sh = tbFunSheet([F], xs), j = r.ri(0, 4), x = xs[j], y = F.f(x), col = TB_COLN[j + 1];
      if (u === 0) {
        return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. On a calculé des images à l\'aide d\'un tableur. Par lecture du tableau, donner l\'image de ' + nf(x) + ' par la fonction f.',
          'Дана функция $f(x)=' + F.tex + '$, её значения посчитали в таблице. По таблице назови образ числа ' + nf(x) + ' при функции f.'),
          fig: tabFig(sh), ans: N(y), live: sh, sol: [
            'Образ числа — значение $f(x)$ под ним. Число ' + nf(x) + ' стоит в ' + col + '1, под ним в ' + col + '2 — ' + nf(y) + '.',
            'Проверка вычислением: $f(' + x + ')=' + nf(y).replace('−', '-') + '$. Ответ: $f(' + x + ')=' + nf(y).replace('−', '-') + '$.'] };
      }
      return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. On a calculé des images à l\'aide d\'un tableur. En utilisant le tableau, déterminer un antécédent de ' + nf(y) + ' par la fonction f.',
        'Дана функция $f(x)=' + F.tex + '$, её значения посчитали в таблице. По таблице найди антецедент (прообраз) числа ' + nf(y) + ' при функции f.'),
        fig: tabFig(sh), ans: N(x), live: sh, sol: [
          'Антецедент числа ' + nf(y) + ' — такое $x$, что $f(x)=' + nf(y).replace('−', '-') + '$. Ищем ' + nf(y) + ' в строке $f(x)$: это ' + col + '2.',
          'Над ним, в ' + col + '1, — $x=' + x + '$. Проверка: $f(' + x + ')=' + nf(y).replace('−', '-') + '$.',
          'Не путай с образом: образ ищут под числом, антецедент — над значением.'] };
    }
    if (vi === 3) {   /* QCM: which formula (Métropole sept 2024) */
      const F = tbFun(r, r.pick(['sq1', 'sq2', 'fact', 'sq3', 'aff'])), sh = tbFunSheet([F], xs), x0 = xs[0], num = x0 < 0 ? '(' + x0 + ')' : String(x0);
      const star = F.sq ? sh.B2.replace(/B1\^2/g, 'B1*B1') : sh.B2, right = r() < 0.5 ? star : sh.B2;
      const W = [{ f: right.replace(/B1/g, 'A1'), why: 'в A1 стоит текст «x», а не число: таблица покажет ошибку' },
        { f: tbTidyNum(right.replace(/B1/g, num)), why: 'вместо адреса B1 стоит число ' + nf(x0) + ': после протягивания во всех ячейках будет ' + nf(F.f(x0)) },
        { f: right.replace(/B1/g, 'x'), why: 'буквы x таблица не знает: вместо неё пишут адрес ячейки B1' }];
      if (F.sq) W.push({ f: right.replace(/B1\*B1|B1\^2/g, 'B1*2'), why: '«B1*2» — это удвоение, а не квадрат' });
      W.push({ f: right.replace(/B1/g, 'B2'), why: 'B2 — сама ячейка с формулой: формула ссылается на себя, таблица покажет ошибку' });
      const sq = W.find(w => /удвоение/.test(w.why)), forced = sq && r() < 0.7 ? [sq] : [];
      const ws = forced.concat(tbOpts(r, right, W.filter(w => !forced.includes(w)), 3 - forced.length));
      return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. On a calculé des images à l\'aide d\'un tableur. Parmi les quatre formules ci-dessous, laquelle a été saisie dans la cellule B2, puis étirée vers la droite ?',
        'Дана функция $f(x)=' + F.tex + '$, её значения посчитали в таблице. Какую из четырёх формул ввели в ячейку B2, а потом протянули вправо?'),
        fig: tabFig(sh), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), live: sh, sol: [
          'В B2 — образ числа из B1: в выражение $' + F.tex + '$ вместо $x$ подставлен адрес B1. Это ' + tbQ(right) + '; проверка: $f(' + x0 + ')=' + nf(F.f(x0)).replace('−', '-') + '$, как в B2.',
          tbWhy(ws)] };
    }
    /* vi 4: live sheet — fill the row of f */
    const F = tbFun(r), sh = tbFunSheet([F], xs), base = tbWithout(sh, ['B2:F2']);
    base.A2 = 'f(x)';
    const key = {}; ['B', 'C', 'D', 'E', 'F'].forEach(c => { key[c + '2'] = sh[c + '2']; });
    return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. Saisir dans la cellule B2 une formule qui calcule l\'image du nombre de la cellule B1 par la fonction f, puis l\'étirer vers la droite jusqu\'à la cellule F2.',
      'Дана функция $f(x)=' + F.tex + '$. Введи в ячейку B2 формулу, которая считает образ числа из ячейки B1, и протяни её вправо до ячейки F2.'),
      ans: SHEET(base, key, ['B2:F2'], { cols: 6, rows: 2 }), sol: [
        'В B2: вместо $x$ — адрес B1: ' + tbQ(key.B2) + (F.sq ? ' (квадрат — ' + tbQ('B1^2') + ' или ' + tbQ('B1*B1') + ')' : '') + '.',
        'Протягиваем вправо: «Recopier →», потом касание F2. В C2 будет ' + tbQ(key.C2) + ' — каждая ячейка берёт $x$ над собой. Сверь одно значение с вычислением: $f(' + xs[0] + ')=' + nf(F.f(xs[0])).replace('−', '-') + '$.'] };
  } });

/* =====================================================================================================
   tb.pourcentages — a price increased or decreased by p % (a multiplier), a rate in a cell, a frequency
   ===================================================================================================== */
const TB_CLOTH = ['Jean', 'Pull', 'Veste', 'T-shirt', 'Robe', 'Baskets', 'Manteau', 'Chemise', 'Short', 'Sac'];
const TB_ACTIV = ['Natation', 'Tennis', 'Judo', 'Danse', 'Escalade', 'Football', 'Basket', 'Théâtre'];
/* a column of prices and the new prices (one formula stretched down): soldes −p %, tarifs +p %, TVA 20 % */
function tbPct(r) {
  const u = r.ri(0, 2), n = r.ri(4, 5), last = n + 1, sh = {};
  let p, k, T;
  if (u === 0) {
    p = r.pick([10, 15, 20, 25, 30, 40]); k = 1 - p / 100;
    T = { head: ['Article', 'Prix (€)', 'Prix soldé (€)'], items: r.sh(TB_CLOTH.slice()).slice(0, n), lo: 12, hi: 120,
      what: ['le prix soldé', 'цену со скидкой'],
      fr: 'Pendant les soldes, un magasin baisse tous ses prix de ' + p + ' %. Il calcule les prix soldés à l\'aide de la feuille de calcul ci-dessous.',
      ru: 'На распродаже магазин снижает все цены на ' + p + ' % и считает новые цены в таблице ниже («Prix soldé» — цена со скидкой).',
      how: 'Уменьшить на ' + p + ' % — значит оставить 100 % − ' + p + ' % = ' + (100 - p) + ' % цены, то есть умножить на ' + nf(k) + '.',
      alt: '`=B2-B2*' + p + '/100` или `=B2*(1-' + p + '%)`', trap: '`=B2*' + tbC(p / 100) + '` — это сама скидка, а не новая цена; `=B2-' + p + '` вычитает ' + p + ' €, а не ' + p + ' %' };
  } else if (u === 1) {
    p = r.pick([2, 4, 5, 10, 15]); k = 1 + p / 100;
    T = { head: ['Activité', 'Ancien tarif (€)', 'Nouveau tarif (€)'], items: r.sh(TB_ACTIV.slice()).slice(0, n), lo: 60, hi: 250,
      what: ['le nouveau tarif', 'новый тариф'],
      fr: 'Le 1er janvier, un club de sport augmente tous ses tarifs annuels de ' + p + ' %. Il calcule les nouveaux tarifs à l\'aide de la feuille de calcul ci-dessous.',
      ru: '1 января спортклуб повышает все годовые тарифы на ' + p + ' % и считает новые тарифы в таблице ниже («Activité» — секция, «Ancien tarif» — старый тариф, «Nouveau tarif» — новый).',
      how: 'Увеличить на ' + p + ' % — значит получить 100 % + ' + p + ' % = ' + (100 + p) + ' % тарифа, то есть умножить на ' + nf(k) + '.',
      alt: '`=B2+B2*' + p + '/100` или `=B2*(1+' + p + '%)`', trap: '`=B2*' + tbC(p / 100) + '` — это только прибавка, а не новый тариф; `=B2+' + p + '` прибавляет ' + p + ' €, а не ' + p + ' %' };
  } else {
    p = 20; k = 1.2;
    T = { head: ['Article', 'Prix HT (€)', 'Prix TTC (€)'], items: r.sh(['Cahier', 'Agenda', 'Classeur', 'Trousse', 'Compas', 'Calculatrice', 'Sac', 'Dictionnaire'].slice()).slice(0, n), lo: 3, hi: 40,
      what: ['le prix TTC', 'цену с налогом'],
      fr: 'Le prix TTC (toutes taxes comprises) d\'un article s\'obtient en augmentant son prix HT (hors taxes) de 20 %. Une papeterie calcule ses prix TTC à l\'aide de la feuille de calcul ci-dessous.',
      ru: 'Цена с налогом (TTC) получается из цены без налога (HT) увеличением на 20 %. Магазин канцтоваров считает цены с налогом в таблице ниже.',
      how: 'Увеличить на 20 % — значит получить 100 % + 20 % = 120 % цены без налога, то есть умножить на 1,2.',
      alt: '`=B2+B2*20/100` или `=B2*(1+20%)`', trap: '`=B2*0,2` — это только налог, а не цена с налогом; `=B2+20` прибавляет 20 €, а не 20 %' };
  }
  T.head.forEach((h, j) => { sh[TB_COLN[j] + '1'] = h; });
  T.items.forEach((t, i) => { const rw = i + 2; sh['A' + rw] = t; tbPut(sh, 'B' + rw, r.ri(T.lo, T.hi)); sh['C' + rw] = '=B' + rw + '*' + tbC(k); });
  return { sh, p, k, T, last, key: '=B2*' + tbC(k) };
}
/* a frequency: counts in B2:B5, the total in B6 (a formula), the frequencies in column C */
const TB_FREQ = [
  { fr: 'On a demandé aux élèves d\'un collège comment ils viennent au collège. Les résultats sont donnés dans la feuille de calcul ci-dessous.', ru: 'Ученикам коллежа задали вопрос, как они добираются до коллежа. Ответы — в таблице ниже («Moyen de transport» — способ, «Effectif» — количество, «Fréquence» — частота).',
    head: 'Moyen de transport', cats: [['Bus', 'en bus', 'на автобусе'], ['Vélo', 'à vélo', 'на велосипеде'], ['À pied', 'à pied', 'пешком'], ['Voiture', 'en voiture', 'на машине']],
    who: c => ['la fréquence des élèves qui viennent ' + c[1], 'частоту учеников, которые добираются ' + c[2]] },
  { fr: 'On a demandé aux élèves d\'un collège quel est leur sport préféré. Les résultats sont donnés dans la feuille de calcul ci-dessous.', ru: 'Ученикам коллежа задали вопрос о любимом виде спорта. Ответы — в таблице ниже («Sport préféré» — любимый спорт, «Effectif» — количество, «Fréquence» — частота).',
    head: 'Sport préféré', cats: [['Football', 'le football', 'футбол'], ['Basket', 'le basket', 'баскетбол'], ['Tennis', 'le tennis', 'теннис'], ['Natation', 'la natation', 'плавание']],
    who: c => ['la fréquence des élèves qui préfèrent ' + c[1], 'частоту учеников, которые предпочитают ' + c[2]] }
];
function tbFreq(r) {
  const F = r.pick(TB_FREQ), tot = r.pick([20, 25, 40, 50]), sh = { A1: F.head, B1: 'Effectif', C1: 'Fréquence', A6: 'Total', B6: '=SOMME(B2:B5)' };
  let ns; do { ns = [0, 1, 2].map(() => r.ri(2, Math.floor(tot / 3))); ns.push(tot - ns[0] - ns[1] - ns[2]); } while (ns[3] < 2 || new Set(ns).size < 4);
  F.cats.forEach((c, i) => { const rw = i + 2; sh['A' + rw] = c[0]; tbPut(sh, 'B' + rw, ns[i]); sh['C' + rw] = '=B' + rw + '/B6'; });
  return { F, sh, tot };
}

topic({ id: 'tb.pourcentages', ch: 'tb', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Проценты в таблице', fr: 'Pourcentages et tableur',
  hints: [
    'Увеличить на 20 % — умножить на 1,2 (100 % + 20 % = 120 %). Уменьшить на 15 % — умножить на 0,85 (100 % − 15 % = 85 %).',
    'Во французской таблице десятичная запятая: `=B2*0,85`. Через проценты тоже можно: `=B2*(1-15%)` или `=B2-B2*15/100`.',
    'Частота (fréquence) — часть, делённая на целое: количество, делённое на общее количество (`=B3/B6`). Умножь на 100 — получишь проценты.'],
  gen(r, vi) {
    if (vi === 0) {   /* the new prices, one formula stretched down */
      const t = tbPct(r);
      return { q: L(t.T.fr + ' Quelle formule peut-on saisir dans la cellule C2 avant de la recopier vers le bas jusqu\'à la cellule C' + t.last + ' ?',
        t.T.ru + ' Какую формулу можно ввести в ячейку C2, прежде чем скопировать её вниз до ячейки C' + t.last + '?'),
        fig: tabFig(t.sh), ans: FX(t.sh, 'C2', t.key, { fill: 'C' + t.last }), live: t.sh, sol: [
          t.T.how + ' Для строки 2: ' + tbQ(t.key) + '.',
          'Так же верно ' + t.T.alt + '. Проверка: ' + nf(tbNum(t.sh, 'B2')) + ' × ' + nf(t.k) + ' = ' + nf(tbNum(t.sh, 'C2')) + ' — как в C2.',
          'Ловушки: ' + t.T.trap + '.'] };
    }
    if (vi === 1) {   /* the rate is in a cell: a discount or the VAT of each article */
      const n = r.ri(4, 5), last = n + 1, sh = {}, vat = r() < 0.5, tot = r() < 0.5;
      const K = vat ? { head: ['Article', 'Prix HT (€)', 'TVA', tot ? 'Prix TTC (€)' : 'Montant TVA (€)'], items: r.sh([['Livre', '5,5 %'], ['Eau', '5,5 %'], ['Jeu vidéo', '20 %'], ['Casque', '20 %'], ['Pain', '5,5 %'], ['Parapluie', '20 %'], ['Montre', '20 %']]).slice(0, n),
        fr: 'Un supermarché calcule ' + (tot ? 'le prix TTC' : 'le montant de la TVA') + ' de chaque article à l\'aide de la feuille de calcul ci-dessous. ' + (tot ? 'Le prix TTC est égal au prix HT augmenté du montant de la TVA.' : 'Le montant de la TVA est égal au prix HT multiplié par le taux de TVA de l\'article.'),
        ru: 'Супермаркет считает ' + (tot ? 'цену с налогом (TTC)' : 'сумму налога (TVA)') + ' для каждого товара в таблице ниже (HT — без налога, в столбце C — ставка налога). ' + (tot ? 'Цена с налогом — это цена без налога плюс сумма налога.' : 'Сумма налога — это цена без налога, умноженная на ставку налога товара.') }
        : { head: ['Article', 'Prix (€)', 'Remise', tot ? 'Prix payé (€)' : 'Montant de la remise (€)'], items: r.sh(TB_CLOTH.slice()).slice(0, n).map(t => [t, r.pick(['10 %', '15 %', '20 %', '25 %', '30 %', '40 %'])]),
          fr: 'Un magasin accorde une remise différente sur chaque article. ' + (tot ? 'Le prix payé' : 'Le montant de la remise') + ' est calculé à l\'aide de la feuille de calcul ci-dessous.',
          ru: 'Магазин даёт на каждый товар свою скидку («Remise» — скидка). ' + (tot ? 'Цена к оплате («Prix payé»)' : 'Сумма скидки («Montant de la remise»)') + ' считается в таблице ниже.' };
      K.head.forEach((h, j) => { sh[TB_COLN[j] + '1'] = h; });
      K.items.forEach((t, i) => { const rw = i + 2; sh['A' + rw] = t[0]; tbPut(sh, 'B' + rw, t[1] === '5,5 %' ? 2 * r.ri(3, 60) : r.ri(vat ? 6 : 12, 120)); sh['C' + rw] = t[1];   /* 5,5 % of an even price: at most 2 decimals */ sh['D' + rw] = tot ? '=B' + rw + '*(' + (vat ? '1+' : '1-') + 'C' + rw + ')' : '=B' + rw + '*C' + rw; });
      const key = sh.D2, p = nf(tbNum(sh, 'C2') * 100), c = nf(tbNum(sh, 'C2')), b2 = nf(tbNum(sh, 'B2')), d2 = nf(tbNum(sh, 'D2'));
      return { q: L(K.fr + ' Quelle formule peut-on saisir dans la cellule D2 avant de la recopier vers le bas jusqu\'à la cellule D' + last + ' ?',
        K.ru + ' Какую формулу можно ввести в ячейку D2, прежде чем скопировать её вниз до ячейки D' + last + '?'),
        fig: tabFig(sh), ans: FX(sh, 'D2', key, { fill: 'D' + last }), live: sh, sol: [
          'В C2 стоит ' + p + ' %: таблица хранит это как число ' + c + ' (' + p + ' % = ' + p + '/100). Поэтому умножать можно прямо на C2.',
          tot ? (vat ? 'Цена с налогом = цена + цена × ставка = цена × (1 + ставка): ' + tbQ(key) + '; так же верно ' + tbQ('=B2+B2*C2') + '. Проверка: ' + b2 + ' × (1 + ' + c + ') = ' + d2 + '.'
            : 'Цена к оплате = цена − цена × ставка = цена × (1 − ставка): ' + tbQ(key) + '; так же верно ' + tbQ('=B2-B2*C2') + '. Проверка: ' + b2 + ' × (1 − ' + c + ') = ' + d2 + '.')
            : (vat ? 'Сумма налога' : 'Сумма скидки') + ' = цена × ставка: ' + tbQ(key) + ' (или ' + tbQ('=C2*B2') + '). Проверка: ' + b2 + ' × ' + c + ' = ' + d2 + '.',
          'Ставку берём адресом C2, а не числом ' + c + ': у каждого товара своя ставка, и после копирования вниз формула каждой строки возьмёт свою.'] };
    }
    if (vi === 2) {   /* a frequency (one cell) */
      const { F, sh, tot } = tbFreq(r), i = r.ri(0, 3), rw = i + 2, at = 'C' + rw, key = '=B' + rw + '/B6', [wf, wr] = F.who(F.cats[i]);
      return { q: L(F.fr + ' Quelle formule peut-on saisir dans la cellule ' + at + ' pour calculer ' + wf + ' ?', F.ru + ' Какую формулу можно ввести в ячейку ' + at + ', чтобы вычислить ' + wr + '?'),
        fig: tabFig(sh, { q: { [at]: '?' } }), ans: FX(sh, at, key), live: sh, sol: [
          'Частота = количество ÷ общее количество. Количество — в B' + rw + ', общее количество — в B6 (там формула ' + tbQ(sh.B6) + ').',
          'Формула: ' + tbQ(key) + '; так же верно ' + tbQ('=B' + rw + '/SOMME(B2:B5)') + '. Таблица покажет ' + nf(tbNum(sh, at)) + ' (' + nf(tbNum(sh, 'B' + rw)) + ' ÷ ' + tot + '); в процентах — ' + tbQ(key + '*100') + '.',
          'Ловушка: ' + tbQ('=B' + rw + '/' + tot) + ' — число вместо адреса B6: если данные изменятся, частота не пересчитается.'] };
    }
    if (vi === 3) {   /* QCM: a multiplier and its meaning */
      const down = r() < 0.5, p = down ? r.pick([5, 10, 15, 20, 25, 30, 40]) : r.pick([2, 4, 5, 10, 15, 20, 25]), k = down ? 1 - p / 100 : 1 + p / 100;
      const sh = { A1: 'Article', B1: 'Prix (€)', C1: 'Nouveau prix (€)' };
      r.sh(TB_CLOTH.slice()).slice(0, 3).forEach((t, i) => { const rw = i + 2; let v; do v = r.ri(12, 120); while (v === 100); sh['A' + rw] = t; tbPut(sh, 'B' + rw, v); sh['C' + rw] = '=B' + rw + '*' + tbC(k); });   /* not 100 €: `=B2-15` would show the new price too */
      if (r() < 0.5) {   /* the formula → what it computes */
        const f = '=B2*' + tbC(k), lab = (w, q) => L('le prix après une ' + (w ? 'hausse' : 'baisse') + ' de ' + q + ' %', 'цена после ' + (w ? 'повышения' : 'снижения') + ' на ' + q + ' %');
        const opts = down ? [lab(false, p), lab(false, 100 - p), lab(true, p), L('le montant de la baisse de ' + p + ' %', 'сумма скидки ' + p + ' %')]
          : [lab(true, p), lab(true, 100 + p), lab(false, p), L('le montant de la hausse de ' + p + ' %', 'сумма прибавки ' + p + ' %')];
        return { q: L('Dans la cellule C2 de la feuille de calcul ci-dessous, on a saisi la formule ' + tbQ(f) + '. Que calcule cette formule ?',
          'В ячейку C2 таблицы ввели формулу ' + tbQ(f) + '. Что вычисляет эта формула?'),
          fig: tabFig(sh, { sel: 'C2' }), ans: MQ(r, opts, 0), live: sh, sol: [
            down ? 'Умножить на ' + nf(k) + ' — значит взять ' + (100 - p) + ' % цены: 100 % − ' + (100 - p) + ' % = ' + p + ' %. Цена снизилась на ' + p + ' %.'
              : 'Умножить на ' + nf(k) + ' — значит взять ' + (100 + p) + ' % цены: ' + (100 + p) + ' % − 100 % = ' + p + ' %. Цена выросла на ' + p + ' %.',
            down ? 'Почему не другие варианты: снижение на ' + (100 - p) + ' % — это умножение на ' + nf(p / 100) + '; повышение на ' + p + ' % — умножение на ' + nf(1 + p / 100) + '; сама скидка ' + p + ' % — это ' + tbQ('=B2*' + tbC(p / 100)) + '.'
              : 'Почему не другие варианты: повышение на ' + (100 + p) + ' % — это умножение на ' + nf(2 + p / 100) + '; снижение на ' + p + ' % — умножение на ' + nf(1 - p / 100) + '; сама прибавка ' + p + ' % — это ' + tbQ('=B2*' + tbC(p / 100)) + '.'] };
      }
      const right = '=B2*' + tbC(k);
      const W = down ? [{ f: '=B2*' + tbC(p / 100), why: 'это сама скидка (' + p + ' % цены), а не новая цена' }, { f: '=B2-' + p, why: 'вычитаются ' + p + ' €, а не ' + p + ' %' },
        { f: '=B2*' + tbC(1 + p / 100), why: 'это повышение на ' + p + ' %' }]
        : [{ f: '=B2*' + tbC(p / 100), why: 'это только прибавка (' + p + ' % цены), а не новая цена' }, { f: '=B2+' + p, why: 'прибавляются ' + p + ' €, а не ' + p + ' %' },
          { f: '=B2*' + tbC(1 - p / 100), why: 'это снижение на ' + p + ' %' }].concat(p < 10 ? [{ f: '=B2*' + tbC(1 + p / 10), why: 'это повышение на ' + (10 * p) + ' %: ' + p + ' % — это 0,0' + p + ', а не 0,' + p }] : []);
      const ws = tbOpts(r, right, W, 3);
      return { q: L((down ? 'Tous les prix baissent de ' : 'Tous les prix augmentent de ') + p + ' %. Quelle formule peut-on saisir dans la cellule C2 pour calculer le nouveau prix de l\'article de la ligne 2 ?',
        'Все цены ' + (down ? 'снижаются' : 'повышаются') + ' на ' + p + ' %. Какую формулу можно ввести в ячейку C2, чтобы вычислить новую цену товара из строки 2?'),
        fig: tabFig(sh, { q: { C2: '?', C3: '', C4: '' } }), ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), live: sh, sol: [
          (down ? 'Снизить на ' + p + ' % — оставить ' + (100 - p) + ' % цены' : 'Повысить на ' + p + ' % — получить ' + (100 + p) + ' % цены') + ': умножить на ' + nf(k) + '. Формула: ' + tbQ(right) + '.',
          tbWhy(ws)] };
    }
    /* vi 4: live sheet — the sale prices, copied down */
    const t = tbPct(r), base = tbWithout(t.sh, ['C2:C' + t.last]), key = {};
    for (let rw = 2; rw <= t.last; rw++) key['C' + rw] = t.sh['C' + rw];
    return { q: L(t.T.fr + ' Saisir dans la cellule C2 une formule qui calcule ' + t.T.what[0] + ', puis la recopier vers le bas jusqu\'à la cellule C' + t.last + '.',
      t.T.ru + ' Введи в ячейку C2 формулу, которая считает ' + t.T.what[1] + ', и скопируй её вниз до ячейки C' + t.last + '.'),
      ans: SHEET(base, key, ['C2:C' + t.last], { cols: 3, rows: t.last }), sol: [
        t.T.how + ' В C2: ' + tbQ(t.key) + ' (или ' + t.T.alt + ').',
        'Копируем вниз: «Recopier ↓», потом касание C' + t.last + '. В C3 будет ' + tbQ(key.C3) + ' — каждая строка берёт свою цену.'] };
  } });

/* =====================================================================================================
   tb.stats — statistics read in a sheet: étendue, weighted mean, a helper column «valeur × effectif», true or false
   ===================================================================================================== */
/* counts whose weighted mean has at most one decimal */
function tbEffMean(r) {
  for (let g = 0; g < 400; g++) {
    const { E, sh } = tbEff(r), ns = [0, 1, 2, 3, 4].map(j => tbNum(sh, TB_COLN[j + 1] + '2')), tot = ns.reduce((p, q) => p + q, 0);
    const sp = E.vals.reduce((p, v, j) => p + v * ns[j], 0), m = sp / tot;
    if (Math.abs(m * 10 - Math.round(m * 10)) < 1e-9) return { E, sh, ns, tot, sp, m };
  }
  return null;
}
/* a monthly series (vertical): the highest and the lowest values are unique */
const TB_MSER = [
  { fr: 'La feuille de calcul ci-dessous donne la température moyenne relevée chaque mois, de janvier à juin, dans une ville.', ru: 'В таблице — средняя температура в одном городе по месяцам, с января по июнь («Mois» — месяц).',
    head: ['Mois', 'Température (°C)'], lo: 20, hi: 260, d: 10, unit: ' °C' },
  { fr: 'La feuille de calcul ci-dessous donne le nombre de paires de lunettes de soleil vendues chaque mois, de janvier à juin, par un opticien.', ru: 'В таблице — сколько пар солнечных очков продавал оптик каждый месяц с января по июнь («Mois» — месяц, «Ventes» — продажи).',
    head: ['Mois', 'Ventes'], lo: 40, hi: 400, d: 1, unit: '' }
];
function tbMSer(r) {
  const S = r.pick(TB_MSER), sh = { A1: S.head[0], B1: S.head[1] };
  let vs; do vs = TB_MONTHS.map(() => r.ri(S.lo, S.hi) / S.d); while (vs.filter(v => v === Math.max(...vs)).length > 1 || vs.filter(v => v === Math.min(...vs)).length > 1);
  TB_MONTHS.forEach((m, i) => { sh['A' + (i + 2)] = m; tbPut(sh, 'B' + (i + 2), vs[i]); });
  return { S, sh, vs };
}
/* a series «value — count» in columns (vertical): A values, B counts, C = A × B, totals in row 7 */
function tbEffV(r) {
  const { E, sh: h } = tbEffMean(r), sh = { A1: E.lab, B1: 'Effectif', C1: E.short + ' × effectif', A7: 'Total', B7: '=SOMME(B2:B6)', C7: '=SOMME(C2:C6)' };
  for (let j = 0; j < 5; j++) { const rw = j + 2; sh['A' + rw] = h[TB_COLN[j + 1] + '1']; sh['B' + rw] = h[TB_COLN[j + 1] + '2']; sh['C' + rw] = '=A' + rw + '*B' + rw; }
  return { E, sh };
}

topic({ id: 'tb.stats', ch: 'tb', lvl: 2, calc: false, variants: 5, inter: [4],
  ru: 'Статистика в таблице', fr: 'Statistiques et tableur',
  hints: [
    'Размах (étendue) — наибольшее значение минус наименьшее. В таблице: `=MAX(B2:B7)-MIN(B2:B7)`.',
    'Если дано «значение — количество» (effectif), среднее взвешенное: сумма произведений «значение × количество», делённая на общее количество. `=MOYENNE(…)` по строке значений здесь не подходит: она не учитывает количества.',
    'Чтобы проверить утверждение о процентах, посчитай долю: часть ÷ целое × 100.'],
  gen(r, vi) {
    if (vi === 0) {   /* étendue */
      let t; do t = tbMSer(r); while ([0, 5].includes(t.vs.indexOf(Math.max(...t.vs))) && [0, 5].includes(t.vs.indexOf(Math.min(...t.vs))));   /* the trap (last − first) must not give the answer */
      const { S, sh, vs } = t, mx = Math.max(...vs), mn = Math.min(...vs), e = +(mx - mn).toFixed(6);
      const ia = vs.indexOf(mx), ib = vs.indexOf(mn);
      return { q: L(S.fr + ' Déterminer l\'étendue de cette série.', S.ru + ' Найди размах этого ряда.'),
        fig: tabFig(sh), ans: N(e), live: Object.assign({}, sh, { A8: 'Étendue', B8: '=MAX(B2:B7)-MIN(B2:B7)' }), sol: [
          'Размах — наибольшее значение минус наименьшее. Наибольшее — ' + nf(mx) + ' (B' + (ia + 2) + ', ' + TB_MONTHS_RU[ia] + '), наименьшее — ' + nf(mn) + ' (B' + (ib + 2) + ', ' + TB_MONTHS_RU[ib] + ').',
          nf(mx) + ' − ' + nf(mn) + ' = ' + nf(e) + (S.unit ? S.unit : '') + '.',
          'В таблице размах можно получить формулой ' + tbQ('=MAX(B2:B7)-MIN(B2:B7)') + '. Ловушка — вычитать первое и последнее значения (' + nf(vs[5]) + ' − ' + nf(vs[0]) + '): размах берётся по наибольшему и наименьшему, а не по крайним месяцам.'] };
    }
    if (vi === 1) {   /* weighted mean from a table «value — count» */
      let t; do t = tbEffMean(r); while (Math.abs(t.m - t.E.vals.reduce((p, q) => p + q, 0) / 5) < 1e-9);   /* the trap (the mean of row 1) must not give the answer */
      const { E, sh, ns, tot, sp, m } = t;
      const it = { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. Calculer ' + E.moy[0] + '.', 'В таблице — ' + E.ru + ' («Effectif» — количество). Вычисли ' + E.moy[1] + '.'),
        fig: tabFig(sh), ans: N(m), live: tabFill(Object.assign({}, sh, { A3: E.short + ' × effectif', B3: '=B1*B2', G3: '=SOMME(B3:F3)', A4: 'Moyenne', B4: '=G3/G2' }), 'B3', 'F3'), sol: [
          'Среднее взвешенное: каждое значение умножаем на его количество, складываем и делим на общее количество.',
          E.vals.map((v, j) => v + ' × ' + ns[j]).join(' + ') + ' = ' + nf(sp) + '; общее количество — ' + tot + ' (G2).',
          nf(sp) + ' ÷ ' + tot + ' = ' + nf(m) + '. Ловушка — среднее строки 1 (' + nf(E.vals.reduce((p, q) => p + q, 0) / 5) + '): оно не учитывает, сколько раз встречается каждое значение.'] };
      it.calc = true;
      return it;
    }
    if (vi === 2) {   /* a formula: the helper column, or the mean */
      const { E, sh } = tbEffV(r);
      if (r() < 0.5) {
        return { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. Quelle formule peut-on saisir dans la cellule C2 avant de la recopier vers le bas jusqu\'à la cellule C6 ?',
          'В таблице — ' + E.ru + ' («Effectif» — количество). Какую формулу можно ввести в ячейку C2, прежде чем скопировать её вниз до ячейки C6?'),
          fig: tabFig(sh, { q: { C2: '?' } }), ans: FX(sh, 'C2', '=A2*B2', { fill: 'C6' }), live: sh, sol: [
            'Столбец C — «' + sh.C1 + '»: значение из столбца A, умноженное на его количество из столбца B. Для строки 2: ' + tbQ('=A2*B2') + ' (или ' + tbQ('=B2*A2') + ').',
            'После копирования вниз в C3 будет ' + tbQ('=A3*B3') + ' — каждая строка умножает свои числа.',
            'Такой столбец нужен для среднего взвешенного: сумма столбца C (в C7), делённая на общее количество (в B7).'] };
      }
      sh.A8 = 'Moyenne'; sh.B8 = '=C7/B7';
      return { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. Quelle formule peut-on saisir dans la cellule B8 pour calculer ' + E.moy[0] + ' ?',
        'В таблице — ' + E.ru + ' («Effectif» — количество). Какую формулу можно ввести в ячейку B8, чтобы вычислить ' + E.moy[1] + '?'),
        fig: tabFig(sh, { q: { B8: '?' } }), ans: FX(sh, 'B8', '=C7/B7'), live: sh, sol: [
          'Среднее взвешенное = (сумма произведений «' + E.moy[2] + ' × количество») ÷ (общее количество). Сумма произведений уже есть в C7, общее количество — в B7.',
          'Формула: ' + tbQ('=C7/B7') + '; так же верно ' + tbQ('=SOMME(C2:C6)/SOMME(B2:B6)') + '. Таблица покажет ' + nf(tbNum(sh, 'B8')) + '.',
          'Ловушка: ' + tbQ('=MOYENNE(A2:A6)') + ' — это среднее пяти значений столбца A, оно не учитывает количества. И не ' + tbQ('=MOYENNE(C2:C6)') + ': сумму произведений делят на общее количество, а не на 5.'] };
    }
    if (vi === 3) {   /* true or false */
      const u = r.ri(0, 2);
      if (u === 0) {   /* a percentage of medals (AmN 2020) */
        for (let g = 0; g < 200; g++) {
          const sh = { A1: 'Pays', B1: 'Or', C1: 'Argent', D1: 'Bronze', E1: 'Total' }, ps = r.sh(TB_PAYS.slice()).slice(0, 4);
          ps.forEach((p, i) => { const rw = i + 2; sh['A' + rw] = p; ['B', 'C', 'D'].forEach(c => tbPut(sh, c + rw, r.ri(2, 30))); sh['E' + rw] = '=SOMME(B' + rw + ':D' + rw + ')'; });
          const i = r.ri(0, 3), rw = i + 2, j = r.ri(0, 2), c = ['B', 'C', 'D'][j], n = tbNum(sh, c + rw), tot = tbNum(sh, 'E' + rw), pc = n / tot * 100;
          if (Math.abs(pc - Math.round(pc)) > 1e-9 || pc < 5) continue;
          const truth = r() < 0.5, colTot = [2, 3, 4, 5].reduce((s2, k) => s2 + tbNum(sh, c + k), 0), alt = Math.round(n / colTot * 100);
          const wrong = alt !== Math.round(pc) && Math.abs(n / colTot * 100 - alt) < 1e-9 ? alt : Math.round(pc) + r.pick([-10, -5, 5, 10]);
          const shown = truth ? Math.round(pc) : wrong;
          if (shown <= 0 || shown >= 100) continue;
          const kind = [['en or', 'золотые', 'Золотых'], ['en argent', 'серебряные', 'Серебряных'], ['en bronze', 'бронзовые', 'Бронзовых']][j];
          return { q: L('La feuille de calcul ci-dessous donne le nombre de médailles obtenues par quelques pays lors d\'une compétition sportive. L\'affirmation suivante est-elle vraie ou fausse ? « ' + shown + ' % des médailles obtenues par ' + TB_PAYS_ART[ps[i]] + ' sont ' + kind[0] + '. »',
            'В таблице — сколько медалей получили несколько стран на соревнованиях. Верно ли утверждение: «' + shown + ' % медалей ' + TB_PAYS_RU[ps[i]] + ' — ' + kind[1] + '»?'),
            fig: tabFig(sh), ans: TF(truth), live: sh, sol: [
              kind[2] + ' медалей у ' + TB_PAYS_RU[ps[i]] + ' (строка ' + rw + ', «' + ps[i] + '») — ' + nf(n) + ' из ' + nf(tot) + ' (' + c + rw + ' и E' + rw + '). Доля: ' + nf(n) + ' ÷ ' + nf(tot) + ' × 100 = ' + nf(pc) + ' %.',
              truth ? 'Это ' + shown + ' % — утверждение верно.' : nf(pc) + ' % ≠ ' + shown + ' % — утверждение неверно.',
              'Делим на все медали этой страны (столбец Total), а не на все медали этого цвета у всех стран.'] };
        }
      }
      if (u === 1) {   /* more than half (Polynésie 2025) */
        for (let g = 0; g < 200; g++) {
          const { E, sh } = tbEff(r), ns = [0, 1, 2, 3, 4].map(j => tbNum(sh, TB_COLN[j + 1] + '2')), tot = ns.reduce((p, q) => p + q, 0), k = r.ri(1, 3), v = E.vals[k];
          const up = ns.slice(k).reduce((p, q) => p + q, 0);
          if (2 * up === tot) continue;
          const truth = 2 * up > tot, cols = TB_COLN.slice(k + 1, 6);
          const [hf, hr] = E.half(v);
          return { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. L\'affirmation suivante est-elle vraie ou fausse ? « ' + hf + ' »',
            'В таблице — ' + E.ru + ' («Effectif» — количество). Верно ли утверждение: «' + hr.replace(/\.$/, '') + '»?'),
            fig: tabFig(sh), ans: TF(truth), live: sh, sol: [
              'Всего — ' + tot + ' (G2), половина — ' + nf(tot / 2) + '.',
              'Значения от ' + v + ' и больше — столбцы ' + cols.join(', ') + ': ' + ns.slice(k).join(' + ') + ' = ' + up + '.',
              up + (truth ? ' > ' : ' < ') + nf(tot / 2) + ': утверждение ' + (truth ? 'верно.' : 'неверно.')] };
        }
      }
      /* a mean compared with a number */
      const { S, sh, vs } = tbMSer(r), m = vs.reduce((p, q) => p + q, 0) / 6, step = S.d === 10 ? 0.5 : 5;
      const ex = Math.abs(m * 100 - Math.round(m * 100)) < 1e-9, mt = ex ? nf(m) : nf(m, 2);   /* 915 ÷ 6 = 152,5, but 1010 ÷ 6 ≈ 168,33 */
      let b; do b = Math.round(m / step) * step + r.pick([-2, -1, 1, 2]) * step; while (Math.abs(b - m) < 1e-9);
      const truth = m > b;
      return { q: L(S.fr + ' L\'affirmation suivante est-elle vraie ou fausse ? « La moyenne de cette série est supérieure à ' + nf(b) + '. »',
        S.ru + ' Верно ли утверждение: «Среднее этого ряда больше ' + nf(b) + '»?'),
        fig: tabFig(sh), ans: TF(truth), live: Object.assign({}, sh, { A8: 'Moyenne', B8: '=MOYENNE(B2:B7)' }), sol: [
          'Среднее — сумма шести значений, делённая на 6 (в таблице: ' + tbQ('=MOYENNE(B2:B7)') + ').',
          '(' + vs.map(v => nf(v)).join(' + ') + ') ÷ 6 = ' + nf(+(vs.reduce((p, q) => p + q, 0)).toFixed(6)) + ' ÷ 6 ' + (ex ? '= ' : '≈ ') + mt + '.',
          mt + (truth ? ' > ' : ' < ') + nf(b) + ': утверждение ' + (truth ? 'верно.' : 'неверно.')] };
    }
    /* vi 4: live sheet — the helper column, copied down */
    const { E, sh } = tbEffV(r), base = tbWithout(sh, ['C2:C6']), key = {};
    for (let rw = 2; rw <= 6; rw++) key['C' + rw] = '=A' + rw + '*B' + rw;
    return { q: L('La feuille de calcul ci-dessous donne ' + E.fr + '. Saisir dans la cellule C2 une formule qui calcule le produit de la valeur par son effectif, puis la recopier vers le bas jusqu\'à la cellule C6. Observer ensuite la cellule C7.',
      'В таблице — ' + E.ru + ' («Effectif» — количество). Введи в ячейку C2 формулу, которая умножает значение на его количество, и скопируй её вниз до ячейки C6. Потом посмотри на ячейку C7.'),
      ans: SHEET(base, key, ['C2:C6'], { cols: 3, rows: 7 }), sol: [
        'В C2: ' + tbQ('=A2*B2') + '; копируем вниз («Recopier ↓», потом касание C6) — в C3 будет ' + tbQ('=A3*B3') + ' и т. д.',
        'В C7 стоит ' + tbQ('=SOMME(C2:C6)') + ' — сумма произведений. Разделив её на общее количество из B7, получим среднее: ' + tbQ('=C7/B7') + '.'] };
  } });

/* =====================================================================================================
   Lessons «с нуля» (in this order at the start of the chapter)
   ===================================================================================================== */
const TB_L_NOTES = { A1: 'Prénom', B1: 'Maths', C1: 'Français', D1: 'Anglais', A2: 'Léa', B2: '14', C2: '11', D2: '16', A3: 'Hugo', B3: '9', C3: '13', D3: '12',
  A4: 'Inès', B4: '17', C4: '15', D4: '10', A5: 'Tom', B5: '12', C5: '8', D5: '14' };

lecon({ id: 'lc.tb.cellules', ch: 'tb', ru: 'Ячейки и адреса', fr: 'Cellules et adresses', steps: [
  { t: 'Электронная таблица — «un tableur», лист с данными — «une feuille de calcul». Лист состоит из **ячеек** («cellules»). Столбцы («colonnes») обозначены буквами A, B, C… в серой полосе сверху, строки («lignes») — числами 1, 2, 3… в серой полосе слева. На рисунке подсвечен столбец C.',
    fig: tabFig(TB_L_NOTES, { hl: ['C1:C5'] }) },
  { t: '**Адрес** ячейки — буква её столбца и номер её строки: C3 — столбец C, строка 3. Сначала буква, потом число — как в «Морском бое». Строка 1 с заголовками тоже считается: Hugo — второе имя в списке, но стоит в строке 3. Здесь выбрана ячейка C3: в строке формул («la barre de formule») слева её адрес, справа — то, что в ней записано.',
    fig: tabFig(TB_L_NOTES, { sel: 'C3' }) },
  { t: 'Попробуй сам: нажми на любую ячейку — слева в строке формул появится её адрес. Найди ячейку B6 и впиши в неё число 15, потом найди D6 и впиши 9.',
    sheet: { sh: Object.assign({ A6: 'Zoé' }, TB_L_NOTES), free: true, cols: 4, rows: 6 } },
  { t: 'Несколько ячеек подряд записывают через **двоеточие**: `B2:B5` — «от B2 до B5», то есть B2, B3, B4 и B5. Такой блок называют «une plage de cellules» — диапазон. Обе крайние ячейки входят, поэтому здесь 5 − 2 + 1 = 4 ячейки. Диапазон бывает и строкой (`B2:D2`), и прямоугольником: в `B2:D5` 3 столбца по 4 строки, всего 12 ячеек.',
    fig: tabFig(TB_L_NOTES, { hl: ['B2:B5'] }) },
  { task: r => {
    const { G, sh } = tbGrid(r), i = r.ri(0, 3), j = r.ri(0, 2), a = tabA(j + 1, i + 2), v = tbNum(sh, a);
    return { q: L(G.fr + ' Quel nombre contient la cellule ' + a + ' ?', G.ru + ' Какое число стоит в ячейке ' + a + '?'), fig: tabFig(sh), ans: N(v), live: sh,
      sol: [a + ' — столбец ' + a[0] + ', строка ' + a.slice(1) + ' (строка 1 с заголовками тоже считается).', 'На их пересечении — число ' + nf(v) + '.'] };
  } },
  { task: r => {
    const { G, ps, sh } = tbGrid(r), i = r.ri(1, 3), right = 'A' + (i + 2);
    return { q: L(G.fr + ' Dans quelle cellule se trouve le prénom ' + ps[i].n + ' ?', G.ru + ' В какой ячейке стоит имя ' + ps[i].n + '?'), fig: tabFig(sh),
      ans: MQ(r, [right, 'A' + (i + 1), (i + 2) + 'A', 'B' + (i + 2)], 0), live: sh, sol: [
        'Имена — в столбце A. ' + ps[i].n + ' — в строке ' + (i + 2) + ': строка 1 занята заголовками, её тоже считаем.',
        'Адрес: сначала буква столбца, потом номер строки — ' + right + '. Вариант ' + (i + 2) + 'A записан наоборот, A' + (i + 1) + ' — строка без учёта заголовка, B' + (i + 2) + ' — уже не имя, а число.'] };
  } },
  { task: r => {
    const c = r.pick(['B', 'C', 'D']), r1 = r.ri(1, 3), r2 = r1 + r.ri(3, 6), n = r2 - r1 + 1, rg = c + r1 + ':' + c + r2;
    return { q: L('Dans un tableur, combien de cellules contient la plage de cellules ' + tbQ(rg) + ' ?', 'Сколько ячеек в диапазоне ' + tbQ(rg) + '?'), ans: N(n), sol: [
      'Двоеточие — «от … до»: столбец ' + c + ', строки с ' + r1 + ' по ' + r2 + '.',
      { t: r2 + ' − ' + r1 + ' + 1 = ' + n + ': единицу прибавляем, потому что обе крайние ячейки входят.', svg: tabFig({}, { cols: 5, rows: Math.max(8, r2), hl: [rg] }) }] };
  } }] });

lecon({ id: 'lc.tb.formules', ch: 'tb', ru: 'Формулы', fr: 'Les formules', steps: [
  { t: 'В ячейку можно ввести число, текст или **формулу**. Формула начинается со знака «=»: в ячейке таблица показывает результат, а саму формулу видно в строке формул, когда ячейка выбрана. Знаки: `+`, `-`, `*` — умножить, `/` — разделить, `^` — степень (`=B2^2` — квадрат числа из B2). Порядок действий и скобки — как в математике: `=(B2+4)*3`.',
    fig: tabFig({ A1: 'Article', B1: 'Prix (€)', C1: 'Quantité', D1: 'Total (€)', A2: 'Cahier', B2: '2,5', C2: '4', D2: '=B2*C2' }, { sel: 'D2' }) },
  { t: 'Главное правило: в формуле пишут не числа, а **адреса** ячеек, где эти числа стоят. `=B2*C2` значит «умножь число из B2 на число из C2». Поменяли цену в B2 — итог в D2 пересчитался сам. Формула `=2,5*4` тоже покажет 10, но о ячейках она «не знает»: при новой цене останется старый ответ. Поэтому в формулах — адреса.' },
  { t: 'Попробуй: выбери D2 и введи `=B2*C2` (адрес можно не печатать, а нажать на ячейку). Потом поменяй цену в B2 или количество в C2 — итог в D2 изменится сам.',
    sheet: { sh: { A1: 'Article', B1: 'Prix (€)', C1: 'Quantité', D1: 'Total (€)', A2: 'Cahier', B2: '2,5', C2: '4' }, tg: ['D2'], edit: ['B2:C2'], cols: 4, rows: 2 } },
  { task: r => {
    const sh = { A1: 'Longueur (cm)', B1: 'Largeur (cm)', C1: 'Aire (cm²)' }, l = r.ri(6, 20), w = r.ri(2, 5);
    tbPut(sh, 'A2', l); tbPut(sh, 'B2', w); sh.C2 = '=A2*B2';
    return { q: L('La feuille de calcul ci-dessous calcule l\'aire d\'un rectangle à partir de sa longueur et de sa largeur. Quelle formule faut-il saisir dans la cellule C2 ?',
      'Таблица считает площадь прямоугольника по длине и ширине. Какую формулу нужно ввести в ячейку C2?'),
      fig: tabFig(sh, { q: { C2: '?' } }), ans: FX(sh, 'C2', '=A2*B2'), live: sh, sol: [
        'Площадь прямоугольника = длина × ширина. Длина — в A2, ширина — в B2.',
        'Формула: `=A2*B2` (или `=B2*A2`). Знак «=» в начале, умножение — звёздочка `*`. Таблица покажет ' + l * w + '.'] };
  } },
  { task: r => {
    const a = r.ri(2, 9), b = r.ri(1, 9), k = r.ri(2, 5), f = '=A1*' + k + '+B1', sh = { A1: tbC(a), B1: tbC(b), C1: f };
    return { q: L('Dans la cellule C1, on a saisi la formule ' + tbQ(f) + '. Quel nombre s\'affiche dans la cellule C1 ?', 'В ячейку C1 ввели формулу ' + tbQ(f) + '. Какое число появится в ячейке C1?'),
      fig: tabFig(sh, { sel: 'C1', q: { C1: '?' } }), ans: N(a * k + b), live: sh, sol: [
        'A1 = ' + a + ', B1 = ' + b + '. Умножение выполняется раньше сложения: ' + a + ' × ' + k + ' + ' + b + ' = ' + (a * k) + ' + ' + b + ' = ' + (a * k + b) + '.'] };
  } },
  { task: r => {
    const ws = [{ f: 'A1+B1', why: 'нет знака «=»: таблица покажет этот текст' }, { f: '=A1*B1', why: 'это произведение, а не сумма' }, { f: '=A1B1', why: 'между адресами нет знака действия — таблица покажет ошибку' }];
    return { q: L('On veut obtenir dans la cellule C1 la somme des nombres des cellules A1 et B1. Quelle formule peut-on saisir dans cette cellule ?', 'Нужно получить в ячейке C1 сумму чисел из ячеек A1 и B1. Какую формулу можно ввести в эту ячейку?'),
      ans: MQ(r, [tbQ('=A1+B1')].concat(ws.map(w => tbQ(w.f))), 0), sol: ['Сумма — знак `+`, в начале — «=»: `=A1+B1`.', tbWhy(ws)] };
  } }] });

lecon({ id: 'lc.tb.recopier', ch: 'tb', ru: 'Протянуть формулу', fr: 'Recopier une formule', steps: [
  { t: 'Одну формулу часто нужно посчитать для целого столбца или строки. Её пишут один раз, в первой ячейке, и **протягивают** («étirer», «recopier») вниз («vers le bas») или вправо («vers la droite»). Адреса при этом сдвигаются: вниз растут номера строк, и `=B2*C2` из D2 в D3 становится `=B3*C3`, в D4 — `=B4*C4`. На рисунке видны формулы, а не результаты.',
    fig: tabFig(tabFill({ A1: 'Article', B1: 'Prix (€)', C1: 'Quantité', D1: 'Total (€)', A2: 'Cahier', B2: '2,5', C2: '4', A3: 'Stylo', B3: '1,2', C3: '10', A4: 'Règle', B4: '3', C4: '2', D2: '=B2*C2' }, 'D2', 'D4'), { f: true }) },
  { t: 'Вправо сдвигаются буквы: `=3*B1+5` из B2 в C2 становится `=3*C1+5`, в D2 — `=3*D1+5`, и каждая ячейка берёт число над собой. Поэтому на экзамене спрашивают формулу **первой** ячейки: «Quelle formule a-t-on pu saisir dans la cellule B2 avant de l\'étirer vers la droite ?» В ответе — адрес её столбца, `=3*B1+5`, а не число и не буква x.',
    fig: tabFig(tabFill({ A1: 'x', B1: '1', C1: '2', D1: '3', A2: 'Résultat', B2: '=3*B1+5' }, 'B2', 'D2'), { f: true }) },
  { t: 'Попробуй: введи в B2 формулу `=2*B1+1`, потом нажми «Recopier →» и коснись F2. Посмотри, что стало в C2, D2… — кнопка «Формулы» показывает формулы прямо в ячейках.',
    sheet: { sh: { A1: 'x', B1: '1', C1: '2', D1: '3', E1: '4', F1: '5', A2: 'Résultat' }, tg: ['B2:F2'], cols: 6, rows: 2 } },
  { task: r => {
    const a = r.ri(2, 9), b = r.ri(1, 9), f = '=' + a + '*B1+' + b, c = r.pick(['C', 'D', 'E']), right = '=' + a + '*' + c + '1+' + b;
    const alt = c === 'C' ? 'D' : String.fromCharCode(c.charCodeAt(0) - 1);
    const ws = [{ f: f, why: 'адрес не остаётся прежним: при протягивании вправо буква сдвигается' }, { f: '=' + a + '*' + c + '2+' + b, why: 'вправо меняется буква, а номер строки остаётся 1' },
      { f: '=' + a + '*' + alt + '1+' + b, why: 'такая формула окажется в ' + alt + '2, а не в ' + c + '2: буква в адресе сдвигается на столько же столбцов, на сколько сама ячейка' }];
    return { q: L('Dans la cellule B2, on a saisi la formule ' + tbQ(f) + ', puis on l\'a étirée vers la droite jusqu\'à la cellule F2. Quelle formule contient la cellule ' + c + '2 ?',
      'В ячейку B2 ввели формулу ' + tbQ(f) + ' и протянули её вправо до ячейки F2. Какая формула окажется в ячейке ' + c + '2?'),
      ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), sol: [
        'Вправо сдвигается буква: B → ' + c + '. Номер строки и числа остаются: ' + tbQ(right) + '.', tbWhy(ws)] };
  } },
  { task: r => {
    const a = r.pick([3, 4, 5, 6, 7.5, 8]), sh = {}; tbRow(sh, 1, 'Nombre de places', [1, 2, 3, 4, 5]); sh.A2 = 'Prix (€)'; sh.B2 = '=' + tbC(a) + '*B1';
    const full = tabFill(sh, 'B2', 'F2');
    return { q: L('Dans un cinéma, une place coûte ' + eur(a) + '. Quelle formule a-t-on pu saisir dans la cellule B2 avant de l\'étirer vers la droite jusqu\'à la cellule F2 ?',
      'В кинотеатре билет стоит ' + eur(a) + '. Какую формулу могли ввести в ячейку B2, прежде чем протянуть её вправо до ячейки F2?'),
      fig: tabFig(full), ans: FX(full, 'B2', sh.B2, { fill: 'F2' }), live: full, sol: [
        'Цена = ' + eur(a) + ' × число билетов. Число билетов для столбца B — в B1: ' + tbQ(sh.B2) + '.',
        'После протягивания в C2 будет ' + tbQ(full.C2) + ' и т. д. С числом вместо B1 (например, ' + tbQ('=' + tbC(a) + '*1') + ') во всех ячейках была бы одна и та же цена.'] };
  } },
  { task: r => {
    const sh = { A1: 'Article', B1: 'Prix (€)', C1: 'Prix × 2 (€)' }, vs = r.distinct(4, 3, 40);
    vs.forEach((v, i) => { sh['A' + (i + 2)] = TB_CLOTH[i]; tbPut(sh, 'B' + (i + 2), v); });
    const k = r.ri(3, 5), full = tabFill(Object.assign({}, sh, { C2: '=B2*2' }), 'C2', 'C5');
    return { q: L('Dans la cellule C2, on a saisi la formule ' + tbQ('=B2*2') + ', puis on l\'a étirée vers le bas jusqu\'à la cellule C5. Quel nombre s\'affiche dans la cellule C' + k + ' ?',
      'В ячейку C2 ввели формулу ' + tbQ('=B2*2') + ' и протянули её вниз до ячейки C5. Какое число появится в ячейке C' + k + '?'),
      fig: tabFig(sh, { cols: 3, rows: 5 }), ans: N(tbNum(full, 'C' + k)), live: full, sol: [
        'Вниз растёт номер строки: в C' + k + ' окажется ' + tbQ(full['C' + k]) + '.',
        'В B' + k + ' — ' + nf(tbNum(sh, 'B' + k)) + ', значит, C' + k + ' = ' + nf(tbNum(sh, 'B' + k)) + ' × 2 = ' + nf(tbNum(full, 'C' + k)) + '.'] };
  } }] });

lecon({ id: 'lc.tb.fonctions', ch: 'tb', ru: 'SOMME и MOYENNE', fr: 'SOMME et MOYENNE', steps: [
  { t: 'Чтобы сложить много ячеек, не пишут `=B2+B3+B4+B5+B6+B7` — есть **функция** SOMME: `=SOMME(B2:B7)`; в скобках — диапазон. `=MOYENNE(B2:B7)` — среднее: сумма, делённая на количество чисел (здесь на 6). Есть ещё MAX и MIN — наибольшее и наименьшее число. Таблица на экзамене французская: SOMME, а не SUM, MOYENNE, а не AVERAGE.',
    fig: tabFig({ A1: 'Jour', B1: 'Visiteurs', A2: 'Lundi', B2: '45', A3: 'Mardi', B3: '38', A4: 'Mercredi', B4: '62', A5: 'Jeudi', B5: '41', A6: 'Vendredi', B6: '57', A7: 'Samedi', B7: '93', A8: 'Total', B8: '=SOMME(B2:B7)' }, { sel: 'B8' }) },
  { t: 'Двоеточие и точка с запятой — разные знаки: `B2:B7` — «от B2 до B7», все шесть ячеек, а `B2;B7` — «B2 и B7», только две. Ячейку с самой формулой в диапазон не включают: `=SOMME(B2:B8)` в B8 ссылается на саму себя, и таблица покажет ошибку. И не захватывай соседние данные — например, столбец с возрастом вместо столбца с количеством.' },
  { t: 'Попробуй: введи в B8 формулу `=SOMME(B2:B7)`, а в B9 — `=MOYENNE(B2:B7)`. Потом поменяй одно из чисел — итог и среднее пересчитаются.',
    sheet: { sh: { A1: 'Jour', B1: 'Visiteurs', A2: 'Lundi', B2: '45', A3: 'Mardi', B3: '38', A4: 'Mercredi', B4: '62', A5: 'Jeudi', B5: '41', A6: 'Vendredi', B6: '57', A7: 'Samedi', B7: '93', A8: 'Total', A9: 'Moyenne' }, tg: ['B8', 'B9'], edit: ['B2:B7'], cols: 2, rows: 9 } },
  { task: r => {
    const sh = { A1: 'Jour', B1: 'Visiteurs' }; TB_DAYS.slice(0, 5).forEach((d, i) => { sh['A' + (i + 2)] = d; tbPut(sh, 'B' + (i + 2), r.ri(10, 60)); });
    const i = r.ri(2, 3), j = r.ri(i + 1, 6), f = '=SOMME(B' + i + ':B' + j + ')'; sh.A7 = 'Résultat'; sh.B7 = f;
    const cells = []; for (let x = i; x <= j; x++) cells.push('B' + x);
    return { q: L('Dans la cellule B7, on a saisi la formule ' + tbQ(f) + '. Quel nombre s\'affiche dans la cellule B7 ?', 'В ячейку B7 ввели формулу ' + tbQ(f) + '. Какое число появится в ячейке B7?'),
      fig: tabFig(sh, { sel: 'B7', q: { B7: '?' } }), ans: N(tbNum(sh, 'B7')), live: sh, sol: [
        'Двоеточие — «от … до»: складываются ' + cells.join(', ') + '.', cells.map(a => nf(tbNum(sh, a))).join(' + ') + ' = ' + nf(tbNum(sh, 'B7')) + '.'] };
  } },
  { task: r => {
    const { p, sh } = tbMarks(r); sh.A7 = 'Moyenne'; sh.B7 = '=MOYENNE(B2:B6)';
    return { q: L('La feuille de calcul ci-dessous donne les notes ' + tbDe(p.n) + '. Quelle formule peut-on saisir dans la cellule B7 pour calculer la moyenne de ces notes ?',
      'В таблице — оценки ' + p.n + '. Какую формулу можно ввести в ячейку B7, чтобы вычислить среднее этих оценок?'),
      fig: tabFig(sh, { q: { B7: '?' } }), ans: FX(sh, 'B7', '=MOYENNE(B2:B6)'), live: sh, sol: [
        'Оценки — от B2 до B6. Среднее: `=MOYENNE(B2:B6)`; так же верно `=SOMME(B2:B6)/5`.', 'Таблица покажет ' + nf(tbNum(sh, 'B7')) + '.'] };
  } },
  { task: r => {
    const c = r.pick(['B', 'C', 'D']), n = r.ri(5, 7), right = '=SOMME(' + c + '2:' + c + n + ')';
    const ws = [{ f: '=SOMME(' + c + '2;' + c + n + ')', why: 'точка с запятой — «и»: сложатся только ' + c + '2 и ' + c + n }, { f: '=SOMME(' + c + '2:' + c + (n - 1) + ')', why: 'не хватает ячейки ' + c + n },
      { f: 'SOMME(' + c + '2:' + c + n + ')', why: 'нет знака «=»: таблица покажет этот текст' }];
    const list = []; for (let x = 2; x <= n; x++) list.push(c + x);
    return { q: L('Quelle formule calcule la somme des nombres des cellules ' + list.slice(0, -1).join(', ') + ' et ' + list[list.length - 1] + ' ?', 'Какая формула считает сумму чисел из ячеек ' + list.slice(0, -1).join(', ') + ' и ' + list[list.length - 1] + '?'),
      ans: MQ(r, [tbQ(right)].concat(ws.map(w => tbQ(w.f))), 0), sol: ['Ячейки идут подряд, от ' + c + '2 до ' + c + n + ': ' + tbQ(right) + '.', tbWhy(ws)] };
  } }] });

lecon({ id: 'lc.tb.fonction', ch: 'tb', ru: 'Функция в таблице', fr: 'Une fonction dans le tableur', steps: [
  { t: 'На бревете таблица часто — значения функции или программы вычислений: в строке 1 числа $x$, в строке 2 их образы $f(x)$. Формулу вводят в B2 и протягивают вправо, а вместо $x$ пишут адрес ячейки с $x$: для $f(x)=3x+5$ в B2 — `=3*B1+5`. Букву x таблица не знает, а с числом вместо B1 после протягивания во всех ячейках будет одно и то же.',
    fig: tabFig(tabFill({ A1: 'x', B1: '-2', C1: '-1', D1: '0', E1: '1', F1: '2', A2: 'f(x)', B2: '=3*B1+5' }, 'B2', 'F2'), { sel: 'B2' }) },
  { t: '**Образ** числа — под ним, в строке $f(x)$. **Антецедент** — наоборот: находим значение в строке $f(x)$ и смотрим на $x$ над ним. Если функций две — $f$ в строке 2 и $g$ в строке 3, — решение уравнения $f(x)=g(x)$ ищут в столбце, где в строках 2 и 3 одинаковые числа. Здесь это столбец E: $f(1)=g(1)=8$, значит, $x=1$ — решение.',
    fig: tabFig(tabFill(tabFill({ A1: 'x', B1: '-2', C1: '-1', D1: '0', E1: '1', F1: '2', A2: 'f(x)', B2: '=3*B1+5', A3: 'g(x)', B3: '=B1+7' }, 'B2', 'F2'), 'B3', 'F3'), { hl: ['E1:E3'] }) },
  { t: 'Попробуй: функция $f(x)=x^2-4$. Введи в B2 формулу `=B1^2-4` и протяни её вправо до F2: «Recopier →», потом касание F2. Потом найди по таблице антецеденты числа 0 — их два.',
    sheet: { sh: { A1: 'x', B1: '-2', C1: '-1', D1: '0', E1: '1', F1: '2', A2: 'f(x)' }, tg: ['B2:F2'], cols: 6, rows: 2 } },
  { task: r => {
    const a = r.sgn() * r.ri(2, 6), b = r.sgn() * r.ri(1, 9), xs = tbXs(r), F = { tex: lin(a, b), F: c => tbPolyF([b, a], c) }, sh = tbFunSheet([F], xs);
    return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. Quelle formule a-t-on pu saisir dans la cellule B2 avant de l\'étirer vers la droite jusqu\'à la cellule F2 ?',
      'Дана функция $f(x)=' + F.tex + '$. Какую формулу могли ввести в ячейку B2, прежде чем протянуть её вправо до ячейки F2?'),
      fig: tabFig(sh), ans: FX(sh, 'B2', sh.B2, { fill: 'F2' }), live: sh, sol: [
        'Вместо $x$ — адрес B1: ' + tbQ(sh.B2) + '. Знак умножения ставим обязательно: `' + tbC(a) + '*B1`, а не `' + tbC(a) + 'B1`.',
        'Проверка: $f(' + xs[0] + ')=' + nf(a * xs[0] + b).replace('−', '-') + '$ — как в B2.'] };
  } },
  { task: r => {
    const a = r.sgn() * r.ri(2, 6), b = r.sgn() * r.ri(1, 9), xs = tbXs(r), F = { tex: lin(a, b), F: c => tbPolyF([b, a], c) }, sh = tbFunSheet([F], xs), j = r.ri(0, 4), y = a * xs[j] + b, col = TB_COLN[j + 1];
    return { q: L('On considère la fonction f définie par $f(x)=' + F.tex + '$. En utilisant le tableau, déterminer un antécédent de ' + nf(y) + ' par la fonction f.',
      'Дана функция $f(x)=' + F.tex + '$. По таблице найди антецедент числа ' + nf(y) + '.'),
      fig: tabFig(sh), ans: N(xs[j]), live: sh, sol: ['Ищем ' + nf(y) + ' в строке $f(x)$: это ' + col + '2. Над ним, в ' + col + '1, — $x=' + xs[j] + '$.', 'Проверка: $f(' + xs[j] + ')=' + nf(y).replace('−', '-') + '$.'] };
  } },
  { task: r => {
    const xs = tbXs(r), m = tbMeet(r, xs), sh = tbFunSheet([m.f, m.g], xs), col = TB_COLN[xs.indexOf(m.xm) + 1];
    return { q: L('On considère les fonctions f et g définies par $f(x)=' + m.f.tex + '$ et $g(x)=' + m.g.tex + '$. Par lecture du tableau, donner une solution de l\'équation $f(x)=g(x)$.',
      'Даны функции $f(x)=' + m.f.tex + '$ и $g(x)=' + m.g.tex + '$. По таблице найди решение уравнения $f(x)=g(x)$.'),
      fig: tabFig(sh), ans: N(m.xm), live: sh, sol: ['Ищем столбец, где в строках 2 и 3 одинаковые числа: это ' + col + ' (' + nf(m.f.f(m.xm)) + ').', 'Над ними, в ' + col + '1, — $x=' + m.xm + '$.'] };
  } }] });

/* =====================================================================================================
   The fiche and the dictionary
   ===================================================================================================== */
fiche({ ch: 'tb', id: 'tb.tableur', ru: 'Электронная таблица', fr: 'Le tableur', body: [
  'Ячейка («une cellule») — пересечение столбца («une colonne», буква) и строки («une ligne», число). Адрес: сначала буква, потом число. B3 — столбец B, строка 3. Строка 1 с заголовками тоже считается.',
  'Диапазон («une plage de cellules»): `B2:B7` — от B2 до B7, все 6 ячеек. Точка с запятой — «и»: `B2;B7` — только две ячейки.',
  'Формула начинается со знака «=». Знаки: `+`, `-`, `*` (умножить), `/` (разделить), `^` (степень); порядок действий и скобки — как в математике. Вместо чисел пишут адреса: `=B2*C2` — тогда при новых данных результат пересчитается сам.',
  'Функции — с французскими названиями: `=SOMME(B2:B7)` — сумма, `=MOYENNE(B2:B7)` — среднее (в вариантах бревета встречались только они); есть ещё `MAX` и `MIN` — наибольшее и наименьшее. Не SUM и не AVERAGE. Ячейку с самой формулой в диапазон не включают.',
  'Протянуть формулу («étirer», «recopier vers le bas / vers la droite»): вниз растут номера строк (`=B2*C2` → `=B3*C3`), вправо сдвигаются буквы (`=3*B1+5` → `=3*C1+5`). Поэтому пишут формулу первой ячейки — с адресом её строки или её столбца.',
  'Функция или программа вычислений: $x$ в строке 1, результат в строке 2. Для $f(x)=3x^2-5$ в B2 пишут `=3*B1^2-5` (или `=3*B1*B1-5`). Образ — под числом, антецедент — над значением; решение $f(x)=g(x)$ — столбец, где значения $f$ и $g$ совпадают.',
  'Проценты: +20 % — `*1,2`, −15 % — `*0,85`. Ставка в ячейке (20 %) — это число 0,2: сумма скидки `=B2*C2`, цена с налогом `=B2*(1+C2)`. Частота: `=B3/B6`, где B6 — общий итог.',
  'Типичные ошибки: нет «=»; знак × или ÷ вместо `*` и `/`; буква x вместо адреса; число вместо адреса (после протягивания везде одно и то же); `B1*2` вместо квадрата `B1^2`; не та строка или столбец (заголовок, A1, строка $f$ вместо строки $x$); диапазон без функции `=(B2:B7)`; без скобок `=B1+4*2` вместо `=(B1+4)*2`.',
  'Десятичный знак — запятая, и в ячейках (7,5), и в формулах (`=3,5*B1`): так пишет французская таблица и так проверяет приложение. Изредка в вариантах бревета формулу печатают с точкой (`203.2`) — это то же число.',
  'Знак доллара перед буквой или числом адреса закрепляет адрес при копировании. В таблицах он встречается, но в 54 разобранных вариантах бревета 2017–2026 его не было ни разу.'],
  ex: [['`=3*A2+5`, в A2 число 4', '3*4+5=17'], ['`=MOYENNE(B2:B5)` для 10, 12, 15 и 11', '(10+12+15+11)/4=12'], ['`=SOMME(B2;B5)`: B2 = 7, B5 = 3', '7+3=10'], ['`=B2*0,85` для B2 = 40 (−15 %)', '40*0.85=34']],
  frs: [
    'Une formule commence par le signe « = ». La cellule B3 est à l\'intersection de la colonne B et de la ligne 3.',
    'Dans la cellule B2, on a saisi la formule `=3*B1+5`, puis on l\'a étirée vers la droite jusqu\'à la cellule F2.',
    'Dans la cellule B2, on a saisi la formule `=3*A2+5`, puis on l\'a étirée vers le bas : la cellule B3 contient alors `=3*A3+5`.',
    'On peut saisir dans la cellule B2 la formule `=B1*B1+10*B1+16`, puis l\'étirer vers la droite.',
    'Quand on étire une formule vers le bas, le numéro de ligne des cellules utilisées augmente ; quand on l\'étire vers la droite, c\'est la lettre de la colonne qui change.',
    'La formule `=SOMME(B2:F2)` calcule la somme des nombres des cellules B2 à F2 ; la formule `=MOYENNE(B2:F2)` calcule leur moyenne.',
    'D\'après le tableau, $f(3)=14$ : l\'image de 3 par la fonction f est 14.',
    'D\'après le tableau, $f(2)=g(2)=5$, donc 2 est une solution de l\'équation $f(x)=g(x)$.',
    'D\'après la feuille de calcul, le programme donne 0 lorsque le nombre de départ est −3.'] });

gloss('une feuille de calcul', 'лист электронной таблицы', 'сетка из ячеек; в вариантах так называют саму таблицу');
gloss('une formule', 'формула', 'в таблице начинается со знака «=»: `=B2*C2`');
gloss('une colonne', 'столбец', 'обозначается буквой: A, B, C…');
gloss('une ligne', 'строка', 'обозначается числом: 1, 2, 3…');
gloss('une plage de cellules', 'диапазон ячеек', '`B2:B7` — от B2 до B7');
gloss('saisir une formule', 'ввести формулу', 'набрать её в ячейке');
gloss('recopier vers le bas', 'скопировать (протянуть) вниз', 'номера строк в формуле растут: `=B2*C2` → `=B3*C3`');
gloss('recopier vers la droite', 'скопировать (протянуть) вправо', 'буквы столбцов в формуле сдвигаются: `=3*B1` → `=3*C1`');
gloss('la barre de formule', 'строка формул', 'слева — адрес выбранной ячейки, справа — то, что в ней записано');
gloss('afficher', 'показывать (выводить)', 'ячейка «affiche» результат формулы');
gloss('la fonction SOMME', 'функция SOMME (сумма)', '`=SOMME(B2:B7)` — сумма чисел от B2 до B7');
gloss('la fonction MOYENNE', 'функция MOYENNE (среднее)', '`=MOYENNE(B2:B7)` — среднее чисел от B2 до B7');
gloss('le prix HT, le prix TTC', 'цена без налога, цена с налогом', 'HT — hors taxes, TTC — toutes taxes comprises');
gloss('la TVA', 'НДС, налог на добавленную стоимость', 'чаще всего 20 % цены без налога');
gloss('les soldes', 'распродажа', 'время, когда магазины снижают цены');
gloss('un taux', 'ставка (в процентах)', 'taux de TVA — ставка налога, taux de remise — размер скидки');
