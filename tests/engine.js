// Проверка ядра: как приложение читает ответы ученика (французская запись чисел, дроби, уравнения, порядок шагов),
// как считает таблица (tableur) и выполняется Scratch, как проверяются формулы и скрипты.
// node tests/engine.js
const load = require('./load');
const A = load(['00-base']);
const ctx = A.ctx;
const vm = require('vm');
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log('  ✗ ' + what); } else console.log('  ✓ ' + what); };
const g = (spec, input) => A.grade(spec, input);

console.log('Числа:');
ok(g({ k: 'num', key: '3.5' }, '3,5').ok, '3,5 — десятичная запятая');
ok(g({ k: 'num', key: '3.5' }, '3.5').ok, '3.5 — точка тоже можно');
ok(g({ k: 'num', key: '45000' }, '45 000').ok, '45 000 — пробел в тысячах');
ok(g({ k: 'num', key: '-1.2' }, '−1,2').ok, '−1,2 — настоящий минус');
ok(!g({ k: 'num', key: '7/12', forms: ['frac'] }, '14/24').ok && g({ k: 'num', key: '7/12', forms: ['frac'] }, '14/24').near, '14/24 вместо 7/12 — «почти», сократи');
ok(g({ k: 'num', key: '7/12', forms: ['frac'] }, '7/12').ok, '7/12 — дробь');
ok(!g({ k: 'num', key: '0.75', forms: ['frac'] }, '0.75').ok, 'просили дробь — десятичная не засчитана');
ok(g({ k: 'num', key: '4.7', dp: 1 }, '4,7').ok, 'округление до десятых, с запятой');
ok(!g({ k: 'num', key: '4.7', dp: 1 }, '4,72').ok, 'округление: лишний знак — не засчитано');
ok(g({ k: 'num', key: '4.58*10^(-3)', forms: ['std'] }, '4.58*10^-3').ok, 'научная запись');
ok(!g({ k: 'num', key: '4.58*10^(-3)', forms: ['std'] }, '45.8*10^-4').ok, 'научная запись: 45,8×10⁻⁴ не засчитана');

console.log('Уравнения и списки:');
ok(g({ k: 'sol', key: '-2, 5', v: 'x', eqn: true }, '5 ; -2').ok, 'два решения через ; в любом порядке');
ok(g({ k: 'sol', key: '-2, 5', v: 'x', eqn: true }, 'x = 5 ou x = -2').ok, '«x = 5 ou x = −2»');
ok(g({ k: 'sol', key: '2.5', v: 'x', eqn: true }, '2,5').ok, 'решение с десятичной запятой');
ok(g({ k: 'list', key: '1,2,4' }, '1 ; 2 ; 4').ok, 'список через ;');

console.log('Выражения:');
const tidy = (spec, v) => vm.runInContext('(s, v) => tidyIn(s, v)', ctx);
ok(g({ k: 'expr', key: 'x^2+5x+6', forms: ['expanded'] }, 'x^2+5x+6').ok, 'раскрытые скобки');
ok(g({ k: 'expr', key: 'x^2+5x+6', forms: ['expanded'] }, '(x+2)(x+3)').near, 'нераскрытые скобки — «почти»');

console.log('Выбор и порядок:');
ok(g({ k: 'mcq', c: 2, opts: [1, 2, 3] }, '2').ok && !g({ k: 'mcq', c: 2, opts: [1, 2, 3] }, '1').ok, 'выбор варианта');
const ord = { k: 'order', items: ['a', 'b', 'c', 'd'] };
ok(g(ord, '0,1,2,3').ok, 'шаги по порядку');
ok(g(ord, '0,2,1,3').near, 'два шага переставлены — «почти»');
ok(g(ord, '0,1').empty, 'не все шаги — просит расставить все');

console.log('Формулы на экране:');
ok(A.mi('3.5+x') === '3{,}5+x', '3.5 показывается как 3,5');
ok(/\\dfrac\{3\}\{4\}/.test(A.mi('3/4')), 'дробь');
ok(A.texOfText('Calculer $3/4+1/2$ puis $$\\sqrt{2}$$').length === 2, 'формулы в тексте: $…$ и $$…$$');

console.log('Таблица (tableur): счёт как во французской таблице:');
const T = (cells, a) => ctx.tabShow(A.tabCalc(cells).v(a));
ok(T({ A2: '4', B2: '=A2*3' }, 'B2') === '12', '=A2*3 — формула с адресом');
ok(T({ A1: '1', A2: '2,5', A3: '4', B1: '=SOMME(A1:A3)', B2: '=MOYENNE(A1:A3)', B3: '=MAX(A1:A3)-MIN(A1:A3)' }, 'B1') === '7,5' && T({ A1: '1', A2: '2,5', A3: '4', B2: '=MOYENNE(A1:A3)' }, 'B2') === '2,5', 'SOMME, MOYENNE; десятичная запятая в ячейке и в ответе');
ok(T({ A1: '1', A2: '2,5', A3: '4', B3: '=MAX(A1:A3)-MIN(A1:A3)' }, 'B3') === '3', 'MAX − MIN (étendue)');
ok(T({ A1: '2', B1: '=A1*1,5' }, 'B1') === '3' && T({ A1: '2', B1: '=A1*1.5' }, 'B1') === '#ERREUR', 'в формуле запятая работает, точка — ошибка с объяснением');
ok(T({ A1: '=SOMME(1;2;3)' }, 'A1') === '6' && T({ A1: '=ARRONDI(2,345;1)' }, 'A1') === '2,3', 'аргументы через «;»');
ok(T({ A1: '=-2^2' }, 'A1') === '4' && T({ A1: '3', B1: '=0-A1^2' }, 'B1') === '-9', '=-2^2 = 4, как в настоящей таблице (минус возводится вместе с числом)');
ok(T({ A1: '0', B1: '=1/A1' }, 'B1') === '#DIV/0!' && T({ A1: 'abc', B1: '=A1+1' }, 'B1') === '#VALEUR!', 'ошибки #DIV/0! и #VALEUR!');
ok(T({ A1: '20%', B1: '=A1*50' }, 'B1') === '10', 'проценты: 20% — это 0,2');
ok(JSON.stringify(ctx.tabFill({ B1: '2', B2: '=B1*$A$1' }, 'B2', 'B4')) === JSON.stringify({ B1: '2', B2: '=B1*$A$1', B3: '=B2*$A$1', B4: '=B3*$A$1' }), 'протягивание вниз: адрес сдвигается, $A$1 остаётся');
ok(ctx.tabFill({ B2: '=2*B1^2-3' }, 'B2', 'D2').D2 === '=2*D1^2-3', 'протягивание вправо: B1 → D1');

console.log('Таблица: проверка формулы по тому, что она считает:');
const fx = { k: 'formula', key: '=3*A2+5', at: 'B2', sh: { A1: 'x', B1: 'y', A2: '4' } };
ok(['=3*A2+5', '=A2*3+5', '=5+A2*3', ' = 3 * a2 + 5 '].every((f) => g(fx, f).ok), 'равносильные записи формулы засчитываются (порядок, пробелы, строчные буквы)');
ok(!g(fx, '=3*4+5').ok && /ни одного адреса/.test(g(fx, '=3*4+5').msg.ru), '=3*4+5 — готовые числа вместо адреса: не засчитано, объяснение');
ok(!g(fx, 'A2*3+5').ok && /знака «=»/.test(g(fx, 'A2*3+5').msg.ru), 'без «=» — не засчитано, объяснение');
ok(g(fx, '=3A2+5').syntax && g(fx, '=3*A2+5)').syntax, 'пропущен знак или скобка — «не получается прочитать», попытка не считается');
ok(!g(fx, '=3*B2+5').ok && /свою же ячейку/.test(g(fx, '=3*B2+5').msg.ru), 'ссылка на свою же ячейку — объяснение');
const sm = { k: 'formula', key: '=SOMME(B2:B6)', at: 'B7', sh: { B1: 'n', B2: '3', B3: '4', B4: '5', B5: '6', B6: '7' } };
ok(g(sm, '=B2+B3+B4+B5+B6').ok && g(sm, '=SOMME(B2;B3;B4;B5;B6)').ok && g(sm, '=MOYENNE(B2:B6)*5').ok, 'SOMME: сумма по ячейкам тоже верна');
ok(!g(sm, '=SUM(B2:B6)').ok && /SOMME, а не SUM/.test(g(sm, '=SUM(B2:B6)').msg.ru), '=SUM(...) не засчитано: «во французской таблице — SOMME»');
ok(!g(sm, '=SOMME(B2:B5)').ok && /даёт 18/.test(g(sm, '=SOMME(B2:B5)').msg.ru), 'не тот диапазон — «твоя формула даёт 18, а должно 25»');
/* MIN/MAX: a range one cell short gives the same number unless the missing cell is the smallest (largest) — every cell is tried */
const mn = { k: 'formula', key: '=MIN(B2:B6)', at: 'B7', sh: { A1: 'Élève', B1: 'Note', B2: '12', B3: '15', B4: '9', B5: '17', B6: '11' } };
ok(['=MIN(B2:B5)', '=MIN(B3:B6)', '=MIN(B2:B4)'].every((f) => !g(mn, f).ok) && g(mn, '=MIN(B6;B2:B5)').ok && g(mn, '=MIN(B2:B6)').ok, 'MIN: диапазон без одной ячейки не засчитан, даже если с этими числами минимум тот же; =MIN(B6;B2:B5) верно');
const mx = { k: 'formula', key: '=MAX(B2:B6)-MIN(B2:B6)', at: 'B8', sh: { B1: 'Note', B2: '12', B3: '15', B4: '9', B5: '17', B6: '11' } };
ok(!g(mx, '=MAX(B2:B5)-MIN(B2:B5)').ok && !g(mx, '=MAX(B3:B6)-MIN(B2:B6)').ok && g(mx, '=MAX(B2:B6)-MIN(B2:B6)').ok, 'размах MAX − MIN: диапазон без одной ячейки не засчитан');
const fl = { k: 'formula', key: '=2*B1^2-3', at: 'B2', fill: 'H2', sh: { A1: 'x', B1: '-3', C1: '-2', D1: '-1', E1: '0', F1: '1', G1: '2', H1: '3', A2: 'f(x)' } };
ok(g(fl, '=2*B1^2-3').ok && g(fl, '=2*B$1^2-3').ok && !g(fl, '=2*$B1^2-3').ok, 'формула для протягивания вправо: =2*B$1^2-3 тоже верна, =2*$B1^2-3 — нет');
ok(/в H2 она превратится в «=2\*\$B1\^2-3».*Знак \$/.test(g(fl, '=2*$B1^2-3').msg.ru), '…и объяснение: в первой ячейке верно, а в H2 формула превратится в «=2*$B1^2-3»; знак $ мешает');
const ng = { k: 'formula', key: '=3-B1^2', at: 'B2', sh: { A1: 'x', B1: '2', A2: 'f(x)' } };
ok(!g(ng, '=-B1^2+3').ok && /\(B1\^2\)/.test(g(ng, '=-B1^2+3').msg.ru) && g(ng, '=-(B1^2)+3').ok, 'ловушка =-B1^2+3: не засчитано, подсказка про скобки -(B1^2)');
const shp = { k: 'sheet', sh: { A1: 'x', B1: 'y', A2: '1', A3: '2', A4: '5' }, key: { B2: '=A2*3', B3: '=A3*3', B4: '=A4*3' }, tg: ['B2:B4'] };
ok(g(shp, JSON.stringify({ B2: '=A2*3', B3: '=A3*3', B4: '=A4*3' })).ok, 'живой лист: все ячейки верно');
ok(/скопировать/.test(g(shp, JSON.stringify({ B2: '=A2*3' })).msg.ru), 'живой лист: верна только первая — «теперь её нужно скопировать»');
ok(/нужна формула/.test(g(shp, JSON.stringify({ B2: '=A2*3', B3: '6', B4: '15' })).msg.ru), 'живой лист: числа вместо формул — не засчитано');

console.log('Scratch: выполнение скрипта:');
const SB = A.SB, run = (p, o) => A.scrRunAll(p, o);
const sq = SB.prog([SB.flag(), SB.clear(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnR(90)])]);
const S1 = run(sq);
ok(S1.lines.length === 4 && S1.x === 0 && S1.y === 0 && S1.d === 90, 'квадрат: 4 отрезка, спрайт вернулся в начало и смотрит вправо');
ok(run(SB.prog([SB.flag(), SB.point(90), SB.turnR(270)])).d === 0 && run(SB.prog([SB.flag(), SB.point(90), SB.turnL(100)])).d === -10, 'направление как в Scratch: от −180 до 180');
const pc = SB.prog([SB.flag(), SB.ask('Choisis un nombre.'), SB.set('x', SB.ans()), SB.set('y', SB.mul(SB.add(SB.v('x'), 3), 2)), SB.say(SB.v('y'))]);
ok(run(pc, { inputs: [5] }).out[0] === '16' && run(pc, { inputs: ['-2,5'] }).out[0] === '1', 'программа вычислений: demander, réponse, переменные, dire; ввод с запятой');
const cb = SB.prog([SB.flag(), SB.pd(), SB.call('carré', 40), SB.pu(), SB.move(70), SB.pd(), SB.call('carré', 80)], [SB.def('carré %1', ['côté'], [SB.repeat(4, [SB.move(SB.p('côté')), SB.turnR(90)])])]);
ok(run(cb).lines.length === 8, 'свой блок с параметром: два квадрата');
ok(run(SB.prog([SB.flag(), SB.forever([SB.move(1)])])).err === 'limit', 'бесконечный цикл останавливается');
const dice = SB.prog([SB.flag(), SB.set('d', SB.rand(1, 6)), SB.say(SB.v('d'))]);
const rolls = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => run(dice, { seed: s }).out[0]);
ok(rolls.every((x) => /^[1-6]$/.test(x)) && rolls.join() === [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => run(dice, { seed: s }).out[0]).join(), 'nombre aléatoire entre 1 et 6: целое от 1 до 6, повторяется при том же зерне');

console.log('Scratch: проверка ответа:');
const fs1 = { k: 'scratch', mode: 'fill', prog: SB.prog([SB.flag(), SB.pd(), SB.repeat(6, [SB.move(50), SB.turnR(SB.q('a'))])]), ref: SB.prog([SB.flag(), SB.pd(), SB.repeat(6, [SB.move(50), SB.turnR(60)])]), what: ['draw'] };
ok(g(fs1, '{"a":"60"}').ok && !g(fs1, '{"a":"120"}').ok && g(fs1, '{"a":"abc"}').syntax && g(fs1, '{}').empty, 'пропуск в скрипте: 60 — верно, 120 — другой рисунок, текст — «должно стоять число», пусто — «заполни»');
const fs2 = { k: 'scratch', mode: 'fill', prog: SB.prog([SB.flag(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(SB.q('n'), [SB.move(100), SB.turnR(90)])]), ref: SB.prog([SB.flag(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnR(90)])]), what: ['draw'] };
ok(g(fs2, '{"n":"4"}').ok && !g(fs2, '{"n":"8"}').ok && /ещё раз/.test(g(fs2, '{"n":"8"}').msg.ru) && !g(fs2, '{"n":"12"}').ok && !g(fs2, '{"n":"5"}').ok, 'пропуск «répéter … fois» для квадрата: 4 — верно; 8 и 12 (квадрат обводится ещё раз) и 5 — неверно');
const ref = SB.prog([SB.flag(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnR(90)])]);
const bs = { k: 'scratch', mode: 'build', prog: SB.prog([SB.flag()]), ref, what: ['draw'] };
const B = (p) => g(bs, JSON.stringify(p));
ok(B(SB.prog([SB.flag(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(50), SB.move(50), SB.turnR(90)])])).ok, 'собрать скрипт: тот же рисунок другим путём (сторона в два шага) — верно');
ok(!B(SB.prog([SB.flag(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnL(90)])])).ok, 'квадрат в другую сторону — другой рисунок');
ok(B(SB.prog([SB.flag(), SB.goto(0, 0), SB.point(90), SB.pd(), SB.repeat(4, [SB.move(100), SB.turnR(90)]), SB.move(50)])).ok, 'собрать скрипт: тот же рисунок, одна линия пройдена ещё раз — верно (строго только в пропусках и исправлениях)');
ok(/quand/.test(B(SB.prog([SB.goto(0, 0), SB.pd(), SB.move(100)])).msg.ru) && /stylo en position/.test(B(SB.prog([SB.flag(), SB.repeat(4, [SB.move(100), SB.turnR(90)])])).msg.ru), 'без флажка и без «stylo en position d\'écriture» — объяснение');
ok(/бесконечно/.test(B(SB.prog([SB.flag(), SB.forever([SB.move(1)])])).msg.ru), 'бесконечный цикл — объяснение');
const say = { k: 'scratch', mode: 'build', prog: SB.prog([SB.flag()]), ref: pc, what: ['say'], tests: [{ inputs: [5] }, { inputs: [-1] }] };
ok(g(say, JSON.stringify(SB.prog([SB.flag(), SB.ask('?'), SB.set('x', SB.ans()), SB.say(SB.add(SB.mul(SB.v('x'), 2), 6))]))).ok, 'программа вычислений другой записью ((x+3)×2 = 2x+6) — верно');
ok(/говорит 13 \(если ввести 5\), а должен — 16/.test(g(say, JSON.stringify(SB.prog([SB.flag(), SB.ask('?'), SB.set('x', SB.ans()), SB.say(SB.add(SB.mul(SB.v('x'), 2), 3))]))).msg.ru), 'неверная программа: «говорит 13 (если ввести 5), а должен — 16»');

console.log(fails ? `\nНе прошло: ${fails}` : '\nВсё прошло');
process.exit(fails ? 1 : 0);
