/* The spreadsheet topics and the cheat sheet of version 3 (chapter «Таблицы» before version 4).
   Taken out of the app on the owner's decision of 10.12.2026: the chapter «Таблицы» got its own topics (tb.js),
   these two repeated them. Their ids stay in 00-ids.js, so the progress of students in them is kept in the code.
   Kept for reference. Files whose name starts with «_» are not built and not tested;
   the other helpers these topics use stay in st-al.js. */

/* spreadsheet extract: rows of cells (row 1 first), column letters and row numbers; {q: '…'} — the cell in question */
function staSheet(rows) {
  const n = Math.max(...rows.map(x => x.length));
  return '<table class="pblk tx side"><tr><th></th>' + 'ABCDEFGH'.slice(0, n).split('').map(c => '<th>' + c + '</th>').join('') + '</tr>' +
    rows.map((row, i) => '<tr><th>' + (i + 1) + '</th>' + row.map(c => (c && typeof c === 'object' ? '<td class="tdq">' + c.q + '</td>' : '<td>' + (typeof c === 'number' ? nf(c) : c) + '</td>')).join('') + '</tr>').join('') + '</table>';
}

const staF1 = (a, b, cell) => '=' + a + '*' + cell + (b < 0 ? '-' : '+') + Math.abs(b);

topic({ id: 'al.tableur-formule', ch: 'tb', lvl: 1, calc: false, variants: 4,
  ru: 'Электронная таблица: формулы', fr: 'Tableur : formules',
  hints: [
    'Формула в ячейке начинается со знака «=». Вместо чисел в ней пишут адреса ячеек: A2 — столбец A, строка 2. Таблица сама подставит число из этой ячейки.',
    '«=SOMME(B2:B6)» складывает все ячейки от B2 до B6, «=MOYENNE(B2:B6)» находит их среднее. Двоеточие означает «от … до …».',
    'Чтобы найти, что покажет ячейка, подставь в формулу числа из указанных ячеек и считай в обычном порядке действий: сначала умножение, потом сложение.'],
  gen(r, vi) {
    if (vi === 0) {   /* which formula was typed in B2 */
      const a = r.ri(2, 9), b = r.nz(-9, 9), x0 = r.pick([0, 1, 2, -2]), xs = [0, 1, 2, 3, 4].map(i => x0 + i);
      const f = staF1(a, b, 'A2'), bs = (b < 0 ? '-' : '+') + Math.abs(b);
      const W = r.sh([[staF1(a, b, 'A1'), 'A1 — это заголовок «Nombre de départ», а не число: формула должна брать число из той же строки, что и она сама'], [staF1(a, b, 'B2'), 'в B2 формула ссылалась бы сама на себя'], ['=' + a + '*' + np(xs[0]) + bs, 'с числом вместо адреса после растягивания во всех строках получился бы один и тот же результат'], ['=' + a + '*x' + bs, 'буква x таблице ничего не говорит — нужно указать ячейку']]).slice(0, 3);
      return { q: staL('On utilise un tableur pour calculer les résultats d\'un programme de calcul pour plusieurs nombres de départ, placés dans la colonne A. Quelle formule a-t-on saisie dans la cellule B2, avant de l\'étirer vers le bas ?',
        'С помощью электронной таблицы считают результаты программы вычислений для нескольких исходных чисел из столбца A. Какую формулу ввели в ячейку B2, прежде чем растянуть её вниз?'),
        fig: staSheet([['Nombre de départ', 'Résultat']].concat(xs.map(x => [nf(x), nf(a * x + b)]))), ans: MQ(r, [f].concat(W.map(x => x[0])), 0), sol: [
          'Формула в B2 должна брать исходное число из той же строки — из ячейки A2 (столбец A, строка 2). При растягивании вниз A2 сама превратится в A3, A4 и т. д.',
          ['Проверяем по строке 2: A2 = ' + nf(xs[0]) + ',', a + '*' + np(xs[0]) + bs + '=' + (a * xs[0] + b)],
          'Совпадает с числом в B2. ' + 'Почему не другие варианты: ' + W.map(x => x[0] + ' — ' + x[1]).join('; ') + '.'] };
    }
    if (vi === 1) {   /* the value shown by a formula */
      const K = r.pick([0, 1, 2, 3]);
      let rows, f, cell, res, st;
      if (K === 0) {
        const a = r.ri(2, 9), b = r.nz(-9, 9), v = r.ri(-5, 12); f = staF1(a, b, 'A2'); cell = 'B2'; res = a * v + b;
        rows = [['x', 'y'], [nf(v), { q: '?' }]]; st = [['A2 = ' + nf(v) + ', подставляем:', a + '*' + np(v) + (b < 0 ? '-' : '+') + Math.abs(b) + '=' + res]];
      } else if (K === 1) {
        const b = r.nz(-9, 9), v = r.ri(-6, 9); f = '=A2*A2' + (b < 0 ? '-' : '+') + Math.abs(b); cell = 'B2'; res = v * v + b;
        rows = [['x', 'y'], [nf(v), { q: '?' }]]; st = [['A2 = ' + nf(v) + ', подставляем:', np(v) + '*' + np(v) + (b < 0 ? '-' : '+') + Math.abs(b) + '=' + res]];
        if (v < 0) st.push('Минус на минус даёт плюс: ' + np(v) + ' × ' + np(v) + ' = ' + v * v + '.');
      } else if (K === 2) {
        const p = r.ri(2, 15), qn = r.ri(2, 12), d = r.pick([0, 5, 8]); f = '=A2*B2' + (d ? '+' + d : ''); cell = 'C2'; res = p * qn + d;
        rows = [['Prix unitaire (€)', 'Quantité', 'Total (€)'], [p, qn, { q: '?' }]];
        st = [['A2 = ' + p + ', B2 = ' + qn + ', подставляем:', p + '*' + qn + (d ? '+' + d : '') + '=' + res]];
        if (d) st.push('Сначала умножение, потом сложение — обычный порядок действий.');
      } else {
        const p = r.ri(4, 19), qn = r.ri(4, 19); f = '=(A2+B2)/2'; cell = 'C2'; res = (p + qn) / 2;
        rows = [['Note 1', 'Note 2', 'Moyenne'], [p, qn, { q: '?' }]]; st = [['A2 = ' + p + ', B2 = ' + qn + ', подставляем:', '(' + p + '+' + qn + ')/2=' + fx(res)], 'Скобки нужны: делим на 2 всю сумму — это среднее двух оценок.'];
      }
      return { q: staL(`Dans la feuille de calcul ci-dessous, la cellule ${cell} contient la formule ${f}. Quel nombre s'affiche dans la cellule ${cell} ?`, `В ячейке ${cell} таблицы ниже записана формула ${f}. Какое число покажет ячейка ${cell}?`),
        fig: staSheet(rows), ans: N(fx(res)), sol: ['Формула берёт числа из ячеек, адреса которых в ней записаны.'].concat(st) };
    }
    /* SOMME and MOYENNE (vi 2: which formula, vi 3: which value) */
    const k = r.ri(4, 6), days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'].slice(0, k);
    const C = r.pick([['crêpes vendues', 'проданных блинов', 'Crêpes vendues', 'le nombre de crêpes vendues chaque jour par le foyer du collège', 'сколько блинов продавал каждый день буфет колледжа'],
      ['visiteurs', 'посетителей', 'Visiteurs', 'le nombre de visiteurs du CDI du collège chaque jour', 'сколько человек приходило каждый день в библиотеку колледжа'],
      ['pas (en milliers)', 'шагов (в тысячах)', 'Pas (milliers)', 'le nombre de pas, en milliers, faits chaque jour par un élève', 'сколько тысяч шагов проходил каждый день ученик']]);
    let vals = [], S = 0;
    for (let g = 0; g < 100; g++) { vals = days.map(() => r.ri(C[0] === 'pas (en milliers)' ? 4 : 12, C[0] === 'pas (en milliers)' ? 15 : 60)); S = staSum(vals);
      /* type 2: the half-sum of the first and the last day must not be the mean (the wrong formula would show the right number); type 3: a mean with at most one decimal */
      if (vi === 2 ? (vals[0] + vals[k - 1]) * k !== 2 * S : (2 * S) % k === 0) break; }
    const last = 'B' + (k + 1), cellT = 'B' + (k + 2), rng = 'B2:' + last;
    if (vi === 2) {
      const tot = r() < 0.6;
      const rows = [['Jour', C[2]]].concat(days.map((d, i) => [d, vals[i]])).concat([[tot ? 'Total' : 'Moyenne', { q: '?' }]]);
      const right = (tot ? '=SOMME(' : '=MOYENNE(') + rng + ')';
      const W = [[(tot ? '=MOYENNE(' : '=SOMME(') + rng + ')', tot ? 'это среднее, а нужна сумма' : 'это сумма, а нужно среднее'], [(tot ? '=SOMME(' : '=MOYENNE(') + 'A2:A' + (k + 1) + ')', 'в столбце A названия дней, а числа — в столбце B'], [tot ? '=B2+' + last : '=(B2+' + last + ')/2', 'здесь учтены только первый и последний дни']];
      return { q: staL(`La feuille de calcul ci-dessous donne ${C[3]}. Quelle formule faut-il saisir dans la cellule ${cellT} pour calculer ${tot ? 'le total de la semaine' : 'la moyenne par jour'} ?`, `В таблице — ${C[4]}. Какую формулу нужно ввести в ячейку ${cellT}, чтобы посчитать ${tot ? 'итог за неделю' : 'среднее за день'}?`),
        fig: staSheet(rows), ans: MQ(r, [right].concat(W.map(x => x[0])), 0), sol: [
          '«' + rng + '» — это все ячейки столбца B со 2-й по ' + (k + 1) + '-ю строку, то есть числа за все ' + k + ' дней.',
          (tot ? '«SOMME» складывает их' : '«MOYENNE» находит их среднее (сумма ÷ количество)') + ', поэтому нужна формула ' + right + '.',
          'Почему не другие варианты: ' + W.map(x => x[0] + ' — ' + x[1]).join('; ') + '.'] };
    }
    const tot = r() < 0.4, f = (tot ? '=SOMME(' : '=MOYENNE(') + rng + ')', res = tot ? S : S / k;
    const rows = [['Jour', C[2]]].concat(days.map((d, i) => [d, vals[i]])).concat([[tot ? 'Total' : 'Moyenne', { q: '?' }]]);
    return { q: staL(`Dans la feuille de calcul ci-dessous, on a saisi dans la cellule ${cellT} la formule ${f}. Quel nombre s'affiche dans cette cellule ?`, `В ячейку ${cellT} таблицы ниже ввели формулу ${f}. Какое число она покажет?`),
      fig: staSheet(rows), ans: N(fx(res)), sol: [
        '«' + rng + '» — ячейки столбца B со 2-й по ' + (k + 1) + '-ю строку: ' + vals.join(', ') + '.',
        ['«SOMME» — сумма:', vals.join('+') + '=' + S]].concat(tot ? [] : [['«MOYENNE» — среднее: сумма ÷ количество (' + staNum(k, 'число', 'числа', 'чисел') + '):', S + '/' + k + '=' + fx(res)]]) };
  } });

topic({ id: 'al.tableur-recopie', ch: 'tb', lvl: 2, calc: false, variants: 4,
  ru: 'Электронная таблица: копирование формул', fr: 'Tableur : recopier une formule',
  hints: [
    'Когда формулу растягивают вниз («étirer», «recopier vers le bas»), номера строк в адресах увеличиваются на столько же, на сколько сдвинулась ячейка. Буквы столбцов не меняются.',
    'Когда растягивают вправо, меняются буквы столбцов (B → C → D…), а номера строк остаются.',
    'Так и задумано: «=3*A2+5» в ячейке B2 означает «утроить число слева в той же строке и прибавить 5». Скопированная на строку ниже, формула делает то же самое со своим соседом слева — A3.'],
  gen(r, vi) {
    const a = r.ri(2, 9), b = r.nz(-9, 9), bs = (b < 0 ? '-' : '+') + Math.abs(b), K = r.pick([0, 0, 1]);
    const fD = (row, col) => (K === 0 ? '=' + a + '*' + (col || 'A') + row + bs : '=' + (col || 'A') + row + '*' + (col || 'A') + row + bs);
    const val = x => (K === 0 ? a * x + b : x * x + b);
    if (vi === 0) {   /* copied down: which formula */
      const k = r.ri(4, 9);
      const W = [[fD(2), 'формула не осталась прежней: номера строк сдвинулись вместе с ячейкой'], [fD(k, 'B'), 'при копировании вниз буква столбца не меняется'], [fD(k - 1), 'сдвиг посчитан неверно: из строки 2 в строку ' + k + ' — это ' + (k - 2) + ' ' + staPl(k - 2, 'строка', 'строки', 'строк') + ' вниз']];
      return { q: staL(`Dans une feuille de calcul, on a saisi dans la cellule B2 la formule ${fD(2)}, puis on l'a recopiée vers le bas jusqu'à la cellule B10. Quelle formule contient la cellule B${k} ?`, `В ячейку B2 ввели формулу ${fD(2)} и скопировали её вниз до ячейки B10. Какая формула окажется в ячейке B${k}?`),
        ans: MQ(r, [fD(k)].concat(W.map(x => x[0])), 0), sol: [
          'Из B2 в B' + k + ' ячейка сдвинулась на ' + (k - 2) + ' ' + staPl(k - 2, 'строку', 'строки', 'строк') + ' вниз, поэтому все номера строк в формуле тоже увеличиваются на ' + (k - 2) + ': A2 становится A' + k + '. Буква столбца не меняется.',
          'Смысл: формула в B2 работает с числом слева в той же строке; в B' + k + ' она так же берёт число слева — из A' + k + '. Получается ' + fD(k) + '.',
          'Почему не другие варианты: ' + W.map(x => x[0] + ' — ' + x[1]).join('; ') + '.'] };
    }
    if (vi === 1) {   /* copied to the right: which formula */
      const T = r.pick([0, 1, 2]), cols = 'BCDEFG', j = r.ri(2, 5), C0 = cols[j];
      const fR = c => (T === 0 ? '=' + c + '1*' + c + '1' : T === 1 ? '=2*' + c + '1+1' : '=' + c + '1*' + a);
      const vR = x => (T === 0 ? x * x : T === 1 ? 2 * x + 1 : x * a);
      const x0 = r.ri(1, 4), xs = [0, 1, 2, 3, 4, 5].map(i => x0 + i);
      const W = [[fR('B'), 'формула не осталась прежней: буквы столбцов сдвинулись вместе с ячейкой'], [T === 0 ? '=' + C0 + '2*' + C0 + '2' : T === 1 ? '=2*' + C0 + '2+1' : '=' + C0 + '2*' + a, 'при копировании вправо номер строки не меняется: число берётся из строки 1'], [fR(cols[j - 1]), 'сдвиг посчитан неверно: из B в ' + C0 + ' — это ' + j + ' ' + staPl(j, 'столбец', 'столбца', 'столбцов') + ' вправо']];
      return { q: staL(`Dans une feuille de calcul, on a saisi dans la cellule B2 la formule ${fR('B')}, puis on l'a recopiée vers la droite jusqu'à la cellule G2. Quelle formule contient la cellule ${C0}2 ?`, `В ячейку B2 ввели формулу ${fR('B')} и скопировали её вправо до ячейки G2. Какая формула окажется в ячейке ${C0}2?`),
        fig: staSheet([['x'].concat(xs), ['Résultat'].concat(xs.map(vR))]), ans: MQ(r, [fR(C0)].concat(W.map(x => x[0])), 0), sol: [
          'Из B2 в ' + C0 + '2 ячейка сдвинулась на ' + j + ' ' + staPl(j, 'столбец', 'столбца', 'столбцов') + ' вправо, поэтому буквы в формуле сдвигаются так же: B становится ' + C0 + '. Номера строк не меняются.',
          'Смысл: формула берёт число из строки 1 того же столбца. Проверка: в ' + C0 + '1 стоит ' + xs[j] + ', и формула ' + fR(C0) + ' даёт ' + vR(xs[j]) + ' — как в таблице.',
          'Почему не другие варианты: ' + W.map(x => x[0] + ' — ' + x[1]).join('; ') + '.'] };
    }
    if (vi === 2) {   /* copied down: which value */
      const xs = [0, 1, 2, 3, 4].map(() => r.ri(-5, 12)), k = r.ri(3, 6), x = xs[k - 2];
      const rows = [['x', 'Résultat']].concat(xs.map((v, i) => [nf(v), i === k - 2 ? { q: '?' } : '']));
      return { q: staL(`On a saisi dans la cellule B2 la formule ${fD(2)}, puis on l'a recopiée vers le bas. Quel nombre s'affiche dans la cellule B${k} ?`, `В ячейку B2 ввели формулу ${fD(2)} и растянули её вниз. Какое число появится в ячейке B${k}?`),
        fig: staSheet(rows), ans: N(val(x)), sol: [
          'После копирования в B' + k + ' записана формула ' + fD(k) + ': номер строки сдвинулся вместе с ячейкой.',
          ['Она берёт число из A' + k + ' = ' + nf(x) + ':', (K === 0 ? a + '*' + np(x) : np(x) + '*' + np(x)) + bs + '=' + val(x)]] };
    }
    /* each cell uses the cell above */
    const s0 = r.ri(1, 9), T = r.pick([0, 0, 1, 2]), d = r.ri(2, 9), k = r.ri(5, 8);
    const f3 = T === 0 ? '=A2+' + d : T === 1 ? '=A2*2' : '=2*A2-1';
    const nx = x => (T === 0 ? x + d : T === 1 ? 2 * x : 2 * x - 1);
    const seq = [s0]; for (let i = 3; i <= k; i++) seq.push(nx(seq[seq.length - 1]));
    const rows = [['Nombre']].concat(seq.map((v, i) => [i === 0 ? v : i === seq.length - 1 ? { q: '?' } : '']));
    return { q: staL(`Dans la cellule A2, on a saisi le nombre ${s0}. Dans la cellule A3, on a saisi la formule ${f3}, puis on l'a recopiée vers le bas. Quel nombre s'affiche dans la cellule A${k} ?`, `В ячейку A2 ввели число ${s0}. В ячейку A3 ввели формулу ${f3} и скопировали её вниз. Какое число будет в ячейке A${k}?`),
      fig: staSheet(rows), ans: N(seq[seq.length - 1]), sol: [
        'После копирования в A4 стоит ' + f3.replace('A2', 'A3') + ', в A5 — ' + f3.replace('A2', 'A4') + ' и так далее: каждая ячейка берёт число из ячейки над собой.',
        'Считаем по очереди: ' + seq.map((v, i) => 'A' + (i + 2) + ' = ' + v).join(', ') + '.',
        'В A' + k + ' получается ' + seq[seq.length - 1] + '.'] };
  } });

fiche({ ch: 'tb', id: 'al.tableur', ru: 'Электронная таблица', fr: 'Le tableur', body: [
  'Ячейка («cellule») называется буквой столбца и номером строки: B3 — столбец B, строка 3.',
  'Формула начинается со знака «=»: «=3*A2+5» берёт число из A2, умножает на 3 и прибавляет 5. Умножение — «*», деление — «/».',
  '«=SOMME(B2:B8)» — сумма ячеек от B2 до B8; «=MOYENNE(B2:B8)» — их среднее.',
  'Растянули формулу вниз («étirer», «recopier vers le bas») — номера строк в ней растут: в B3 окажется «=3*A3+5». Вправо — меняются буквы: «=B1*2» из B2, скопированная в C2, станет «=C1*2». Так и задумано: формула каждый раз берёт числа «на том же месте» относительно себя.'],
  ex: [['B2 содержит =3*A2+5, в A2 число 4', '3*4+5=17'], ['=MOYENNE(B2:B5) для 10, 12, 15, 11', '(10+12+15+11)/4=12']],
  frs: [
    'Une formule commence par le signe « = ». La cellule B3 est à l\'intersection de la colonne B et de la ligne 3.',
    'Dans la cellule B2, on a saisi la formule =3*A2+5, puis on l\'a étirée vers le bas : la cellule B3 contient alors =3*A3+5.',
    'Quand une formule est étirée vers le bas, le numéro de ligne de chaque cellule utilisée augmente ; quand elle est étirée vers la droite, c\'est la lettre de la colonne qui change.',
    '=SOMME(B2:B8) calcule la somme des valeurs de B2 à B8 ; =MOYENNE(B2:B8) calcule leur moyenne.'] });
