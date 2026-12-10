/* ===================== PARTIE 2 · problèmes E : le tableur et Scratch (v4) =====================
   Each problem follows a real DNB exercise (src): the same story and the same chain of reasoning, new numbers on every run.
   Top-level names of this file start with pe. Every value that is shown or expected is computed by the engines
   (tabCalc, tabFill — src/js/21-tab.js; scrRunAll — src/js/22-scr.js), never by hand.
   A formula of a sheet inside a text goes in backquotes: `=SOMME(B2:E2)`. Numbers in cells have a decimal comma, in Scratch blocks a point.
   Only the formats of the exam (N, MQ, MQF, multi, ORD, XP, SOL, FX, SCRF): the problems go to the mocks and to print. */

/* ---------- small things ---------- */
const peQ = f => '`' + f + '`';                                   /* a formula of the sheet in a text */
const peC = v => fx(v).replace('.', ',');                         /* a number as it is typed in a cell: 7,5 · -3 */
const peVal = (sh, a) => { const v = tabCalc(sh, () => 0.5).v(a); return typeof v === 'number' ? +v.toFixed(9) : v; };
const peEqs = s => String(s).split(';').map(e => '$' + e + '$').join(' ; ');
/* Russian noun after a number: pePl(5, 'ученик', 'ученика', 'учеников') → 'учеников' */
const pePl = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many; };
/* people: a first name and its gender (French pronouns, Russian verbs) */
function pePeople(r, k) { const all = PRENOMS_F.map(n => ({ n, f: true })).concat(PRENOMS_M.map(n => ({ n, f: false }))); return r.sh(all).slice(0, k); }
const peG = (p, m, f) => (p.f ? f : m);
const peDe = p => (/^[AEIOUYÉÈHÀ]/.test(p.n) ? 'd\'' : 'de ') + p.n;   /* «le programme d'Inès», «de Paul» */
const peRound = (v, k) => { const p = Math.pow(10, k); return Math.round(v * p + (v >= 0 ? 1e-9 : -1e-9)) / p; };

/* ---------- French typography in plain text (not inside $…$ or `…`): no line break before « ? ! : ; » and between a number and its unit ---------- */
const PE_UNITS = 'cm|mm|km|m|min|h|s|%|€|pas|°|élèves|мин|ч|см|шагов|шага|шаг';
const PE_TYU = new RegExp('(\\d) (?=(?:' + PE_UNITS + ')(?![A-Za-zÀ-ÿА-Яа-яЁё0-9²³/]))', 'g');
function peTy(s) {
  return String(s).split(/(`[^`\n]*`|\$\$[^$]*\$\$|\$[^$]*\$)/).map((p, i) => i % 2 ? p : p.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ').replace(PE_TYU, '$1 ').replace(/(\d [hч]) (?=\d)/g, '$1 ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1 ')).join('');
}
const peTyT = o => (o && typeof o === 'object' && 'fr' in o ? { fr: peTy(o.fr), ru: peTy(o.ru) } : typeof o === 'string' ? peTy(o) : o);
function peTyA(a) { if (!a) return a; if (a.k === 'mcq') a.opts = a.opts.map(peTyT); if (a.k === 'order') a.items = a.items.map(peTyT); if (a.k === 'multi') a.parts.forEach(p => { if (p.lab) p.lab = peTyT(p.lab); peTyA(p.spec); }); return a; }
function peTyS(s) { if (typeof s === 'string') return peTy(s); if (Array.isArray(s)) return [peTy(s[0] || '')].concat(s.slice(1)); if (s && s.t != null) return Object.assign({}, s, { t: peTy(s.t) }); return s; }
/* probleme() with the typography applied to every text the generator returns */
function peProb(def) {
  const g = def.gen;
  def.gen = function (r) { const p = g.call(this, r); if (p.ctx) p.ctx = peTyT(p.ctx); p.qs.forEach(q => { q.q = peTyT(q.q); peTyA(q.ans); q.sol = (q.sol || []).map(peTyS); if (q.redac) q.redac = [].concat(q.redac).map(peTy); }); return p; };
  return probleme(def);
}

/* =====================================================================================================
   p2.trois-methodes : f(x) = g(x) avec un tableur, un programme Scratch et le calcul (équation produit)
   ===================================================================================================== */
peProb({ id: 'p2.trois-methodes', ch: 'tb', lvl: 2, pts: 4,
  ru: 'Одно уравнение — три способа', fr: 'Une équation, trois méthodes',
  src: 'Polynésie 2024 · exercice 5',
  gen(r) {
    /* f(x) = (x+a)² − x, g(x) = cx + a²: f(x) = g(x) ⇔ x² − kx = 0 with k = c + 1 − 2a; k ≥ 4, so the table (−3…3) and the program
       (−5…3) find only 0 */
    let a, k, c; do { a = r.pick([1, 2, 3]); k = r.ri(4, 8); c = k - 1 + 2 * a; } while (a === 2 && c === 7);
    const a2 = a * a, f = x => (x + a) * (x + a) - x, g = x => c * x + a2;
    const [P1, P2, P3] = pePeople(r, 3);
    const fS = '(x+' + a + ')^2-x', gS = lin(c, a2);
    /* the sheet: x in row 1 (B1…H1), f(x) in row 2, g(x) in row 3, the formulas of B2 and B3 stretched to the right */
    let sh = { A1: 'x', A2: 'f(x)', A3: 'g(x)', B2: '=(B1+' + a + ')^2-B1' };
    for (let x = -3; x <= 3; x++) sh[tabA(x + 4, 1)] = peC(x);
    sh = tabFill(sh, 'B2', 'H2');
    const key = '=' + c + '*B1+' + a2;
    const full = tabFill(Object.assign({}, sh, { B3: key }), 'B3', 'H3');
    const fig = tabFig(full, { cols: 8, rows: 3 });
    const same = []; for (let x = -3; x <= 3; x++) if (peVal(full, tabA(x + 4, 2)) === peVal(full, tabA(x + 4, 3))) same.push(x);
    const col0 = tabA(same[0] + 4, 1)[0];
    /* P2's program: the line of g is to complete */
    const blank = SB.prog([SB.flag(), SB.ask('Choisir un nombre.'), SB.set('x', SB.ans()), SB.set('f', SB.add(SB.v('x'), a)),
      SB.set('f', SB.sub(SB.mul(SB.v('f'), SB.v('f')), SB.v('x'))), SB.set('g', SB.add(SB.mul(SB.q('a'), SB.v('x')), SB.q('b'))),
      SB.ifelse(SB.eq(SB.v('f'), SB.v('g')), [SB.say('C\'est une solution.')], [SB.say('Ce n\'est pas une solution.')])]);
    const prog = scrFill(blank, { a: c, b: a2 });
    const said = x => scrRunAll(prog, { inputs: [x] }).out[0];
    const k0 = 'x^2' + (-k < 0 ? '-' : '+') + Math.abs(k) + 'x', two = P1.f && P2.f ? 'elles' : 'ils';
    const ctx = L('On considère les fonctions $f$ et $g$ définies par $f(x)=' + fS + '$ et $g(x)=' + gS + '$. Trois élèves, ' + P1.n + ', ' + P2.n + ' et ' + P3.n + ', cherchent à résoudre l\'équation $f(x)=g(x)$ par trois méthodes différentes.',
      'Даны функции $f(x)=' + fS + '$ и $g(x)=' + gS + '$. Трое учеников — ' + P1.n + ', ' + P2.n + ' и ' + P3.n + ' — решают уравнение $f(x)=g(x)$ тремя разными способами.');
    return { ctx, qs: [
      { q: L(P1.n + ' utilise un tableur. ' + peG(P1, 'Il', 'Elle') + ' calcule les images des nombres entiers compris entre −3 et 3 par les fonctions $f$ et $g$ (voir la feuille de calcul ci-dessous). Quelle formule a-t-' + peG(P1, 'il', 'elle') + ' saisie dans la cellule B3, puis étirée vers la droite, pour compléter la ligne 3 ?',
          P1.n + ' пользуется электронной таблицей: ' + peG(P1, 'он', 'она') + ' вычисляет значения функций $f$ и $g$ для целых чисел от −3 до 3 (таблица ниже). Какую формулу ' + peG(P1, 'он ввёл', 'она ввела') + ' в ячейку B3 и протянул' + peG(P1, '', 'а') + ' вправо, чтобы заполнить строку 3?'),
        fig, ans: FX(sh, 'B3', key, { fill: 'H3' }), live: full, sol: [
          'В строке 3 стоят значения функции $g$: $g(x)=' + gS + '$. Число $x$ для ячейки B3 стоит над ней, в B1.',
          'Значит, в B3 нужна формула ' + peQ(key) + ': вместо $x$ — адрес B1, умножение — звёздочка «*». При протягивании вправо B1 сама меняется на C1, D1, …, H1, и каждая ячейка берёт своё $x$.',
          'Проверка по первому столбцу: $' + c + '*(-3)+' + a2 + '=' + g(-3) + '$ — это число и стоит в B3.',
          'Формула с числом вместо адреса (' + peQ('=' + c + '*(-3)+' + a2) + ') после протягивания давала бы во всей строке одно и то же число, а буква x в формуле — ошибка: таблица её не понимает.'],
        redac: ['La ligne 3 contient les images par la fonction $g$ : $g(x)=' + gS + '$, et le nombre $x$ se trouve dans la ligne 1.',
          'Dans la cellule B3, ' + P1.n + ' a saisi la formule ' + peQ(key) + '.'] },
      { q: L('Avec cette méthode, quelle(s) solution(s) ' + P1.n + ' trouve-t-' + peG(P1, 'il', 'elle') + ' à l\'équation $f(x)=g(x)$ ?',
          'Какие решения уравнения $f(x)=g(x)$ ' + P1.n + ' находит этим способом?'),
        ans: SOL(same.join(', ')), live: full, sol: [
          'Решение уравнения $f(x)=g(x)$ — это такое число $x$, для которого $f(x)$ и $g(x)$ равны: в таблице — столбец, где в строках 2 и 3 стоят одинаковые числа.',
          'Такой столбец один — ' + col0 + ': $x=0$, и $f(0)=g(0)=' + f(0) + '$. В остальных столбцах числа в строках 2 и 3 разные.',
          'Других решений таблица не покажет, даже если они есть: в ней только целые числа от −3 до 3.'],
        redac: ['Dans la colonne ' + col0 + ', on lit $f(0)=' + f(0) + '$ et $g(0)=' + g(0) + '$ : les deux images sont égales.',
          'Dans les autres colonnes, les nombres des lignes 2 et 3 sont différents. Avec le tableur, ' + P1.n + ' trouve une seule solution : $0$.'] },
      { q: L(P2.n + ' utilise un logiciel de programmation. Son programme, ci-dessous, permet de tester l\'égalité $f(x)=g(x)$ pour un nombre choisi par l\'utilisateur. Compléter la ligne 6 pour que la variable g contienne l\'image par la fonction $g$ du nombre choisi.',
          P2.n + ' пишет программу (ниже): она проверяет равенство $f(x)=g(x)$ для числа, которое выбирает пользователь. Дополни строку 6, чтобы в переменной g оказалось значение функции $g$ для выбранного числа.'),
        ans: SCRF(blank, { a: c, b: a2 }, { what: ['var:g'], tests: [{ inputs: [2] }, { inputs: [-3] }, { inputs: [5] }], num: true }), run: prog, sol: [
          'Блоки: «demander … et attendre» — спросить и ждать ответа, «réponse» — ответ, «mettre … à …» — положить в переменную значение, «si … alors … sinon» — если … то … иначе, «dire» — сказать.',
          'Строка 3 запоминает выбранное число в переменной x. Строки 4 и 5 считают $f(x)$: сначала $x+' + a + '$, потом это число умножается само на себя (квадрат) и из него вычитается x.',
          'В строке 6 нужно так же посчитать $g(x)=' + gS + '$: умножить x на ' + c + ' и прибавить ' + a2 + '. Получается «mettre g à ((' + c + ' * x) + ' + a2 + ')»: в ① — ' + c + ', в ② — ' + a2 + '.',
          'Проверка: для числа 2 программа положит в g число $' + c + '*2+' + a2 + '=' + g(2) + '$, а это и есть $g(2)$.'],
        redac: ['L\'image de $x$ par la fonction $g$ est $' + c + '*x+' + a2 + '$.',
          'Ligne 6 : « mettre g à ((' + c + ' * x) + ' + a2 + ') ».'] },
      { q: L(P2.n + ' teste son programme avec tous les nombres entiers de −5 à 3. Quelle réponse donne le programme si le nombre choisi est 0 ? Choisir la réponse correctement justifiée.',
          P2.n + ' проверяет программой все целые числа от −5 до 3. Что ответит программа, если выбрать число 0? Выбери ответ с верным обоснованием.'),
        red: true, ans: MQ(r, [
          L('« ' + said(0) + ' », car $f(0)=(0+' + a + ')^2-0=' + f(0) + '$ et $g(0)=' + c + '*0+' + a2 + '=' + g(0) + '$ : les deux nombres sont égaux.',
            '«' + said(0) + '», так как $f(0)=(0+' + a + ')^2-0=' + f(0) + '$ и $g(0)=' + c + '*0+' + a2 + '=' + g(0) + '$: числа равны.'),
          L('« Ce n\'est pas une solution. », car $f(0)=(0+' + a + ')^2-0=' + f(0) + '$ et $g(0)=' + c + '+' + a2 + '=' + (c + a2) + '$ : les deux nombres sont différents.',
            '«Ce n\'est pas une solution.», так как $f(0)=(0+' + a + ')^2-0=' + f(0) + '$ и $g(0)=' + c + '+' + a2 + '=' + (c + a2) + '$: числа разные.'),
          L('« Ce n\'est pas une solution. », car le nombre 0 ne peut pas être une solution d\'une équation.',
            '«Ce n\'est pas une solution.», потому что число 0 не может быть решением уравнения.'),
          L('« C\'est une solution. », car ce programme répond toujours « C\'est une solution. ».',
            '«C\'est une solution.», потому что эта программа всегда отвечает «C\'est une solution.».')], 0),
        run: prog, sol: [
          'Подставляем 0: $f(0)=(0+' + a + ')^2-0=' + f(0) + '$ и $g(0)=' + c + '*0+' + a2 + '=' + g(0) + '$. Числа равны, условие «si f = g» выполнено, и программа говорит «' + said(0) + '».',
          'Частая ошибка — считать $' + c + '*0=' + c + '$. Но любое число, умноженное на 0, даёт 0.',
          'Значит, 0 — решение уравнения $f(x)=g(x)$. А для других чисел программа отвечает по-разному: например, для 1 она скажет «' + said(1) + '».'],
        redac: ['Pour $x=0$ : $f(0)=(0+' + a + ')^2-0=' + f(0) + '$ et $g(0)=' + c + '*0+' + a2 + '=' + g(0) + '$.',
          'Les deux nombres sont égaux, donc le programme répond « ' + said(0) + ' » : $0$ est une solution de l\'équation $f(x)=g(x)$.'] },
      { q: L(P3.n + ' décide de résoudre l\'équation par le calcul. Remettre dans l\'ordre les étapes qui montrent que l\'équation $f(x)=g(x)$ peut se ramener à l\'équation $' + k0 + '=0$.',
          P3.n + ' решает уравнение вычислением. Расставь по порядку шаги, которые показывают, что уравнение $f(x)=g(x)$ сводится к уравнению $' + k0 + '=0$.'),
        ans: ORD(r, [
          L('$f(x)=g(x)$ s\'écrit $' + fS + '=' + gS + '$.', 'Уравнение $f(x)=g(x)$ записывается так: $' + fS + '=' + gS + '$.'),
          L('On développe le carré : $' + S('x^2', cf(2 * a, 'x'), String(a2), '-x') + '=' + gS + '$.', 'Раскрываем квадрат суммы: $' + S('x^2', cf(2 * a, 'x'), String(a2), '-x') + '=' + gS + '$.'),
          L('On réduit le membre de gauche : $' + S('x^2', cf(2 * a - 1, 'x'), String(a2)) + '=' + gS + '$.', 'Приводим подобные слагаемые слева: $' + S('x^2', cf(2 * a - 1, 'x'), String(a2)) + '=' + gS + '$.'),
          L('On soustrait $' + gS + '$ aux deux membres : $' + k0 + '=0$.', 'Вычитаем $' + gS + '$ из обеих частей: $' + k0 + '=0$.')]),
        sol: [
          'Сначала записываем само уравнение, подставив выражения $f(x)$ и $g(x)$.',
          ['Квадрат суммы: $(x+' + a + ')^2=x^2+2*' + a + '*x+' + a + '^2$:', '(x+' + a + ')^2-x=' + S('x^2', cf(2 * a, 'x'), String(a2), '-x')],
          ['Приводим подобные: $' + cf(2 * a, 'x') + '-x=' + cf(2 * a - 1, 'x') + '$:', S('x^2', cf(2 * a - 1, 'x'), String(a2)) + '=' + gS],
          ['Вычитаем $' + gS + '$ из обеих частей — свободные члены ' + a2 + ' уходят:', S('x^2', cf(2 * a - 1 - c, 'x')) + '=0']] },
      { q: L('Factoriser l\'expression $' + k0 + '$.', 'Разложи на множители выражение $' + k0 + '$.'),
        ans: XP('x(x-' + k + ')', { forms: ['factorised'] }), sol: [
          'В обоих слагаемых есть общий множитель $x$: $x^2=x*x$ и $' + k + 'x=' + k + '*x$.',
          ['Выносим $x$ за скобки:', k0 + '=x(x-' + k + ')'],
          ['Проверка — раскрываем скобки:', 'x(x-' + k + ')=' + k0]],
        redac: ['$x$ est un facteur commun : $' + k0 + '=x*x-' + k + '*x=x(x-' + k + ')$.'] },
      { q: L('En déduire les solutions de l\'équation $f(x)=g(x)$.', 'Найди решения уравнения $f(x)=g(x)$.'),
        ans: SOL('0, ' + k), sol: [
          'Уравнение $f(x)=g(x)$ равносильно уравнению $x(x-' + k + ')=0$. Произведение равно нулю, когда хотя бы один из множителей равен нулю («équation produit»).',
          ['Первый множитель:', 'x=0'],
          ['Второй множитель:', 'x-' + k + '=0;x=' + k],
          ['Проверка для ' + k + ':', 'f(' + k + ')=(' + k + '+' + a + ')^2-' + k + '=' + f(k) + ';g(' + k + ')=' + c + '*' + k + '+' + a2 + '=' + g(k)]],
        redac: ['Un produit de facteurs est nul si, et seulement si, l\'un au moins de ses facteurs est nul.',
          '$x=0$ ou $x-' + k + '=0$, donc $x=0$ ou $x=' + k + '$.',
          'L\'équation $f(x)=g(x)$ a deux solutions : $0$ et $' + k + '$.'] },
      { q: L('Dire pour chaque élève s\'il a résolu l\'équation $f(x)=g(x)$. Choisir la réponse correctement justifiée.',
          'Скажи про каждого ученика, решил ли он уравнение $f(x)=g(x)$. Выбери ответ с верным обоснованием.'),
        red: true, ans: MQ(r, [
          L('Seul' + peG(P3, '', 'e') + ' ' + P3.n + ' a résolu l\'équation : ' + peG(P3, 'il', 'elle') + ' a trouvé ses deux solutions, $0$ et $' + k + '$. ' + P1.n + ' et ' + P2.n + ' n\'ont testé que quelques nombres entiers (de −3 à 3 et de −5 à 3) : ' + two + ' ont trouvé $0$, mais pas $' + k + '$.',
            'Решил' + peG(P3, '', 'а') + ' только ' + P3.n + ': ' + peG(P3, 'он нашёл', 'она нашла') + ' оба решения, $0$ и $' + k + '$. ' + P1.n + ' и ' + P2.n + ' проверили лишь несколько целых чисел (от −3 до 3 и от −5 до 3): они нашли $0$, но не $' + k + '$.'),
          L('Les trois élèves ont résolu l\'équation, car ' + (P1.f && P2.f && P3.f ? 'elles ont toutes' : 'ils ont tous') + ' trouvé la solution $0$.',
            'Решили все трое, потому что все нашли решение $0$.'),
          L(P1.n + ' et ' + P2.n + ' ont résolu l\'équation, car un tableur et un programme ne font pas d\'erreur de calcul ; ' + P3.n + ' a trouvé une solution de trop.',
            'Решили ' + P1.n + ' и ' + P2.n + ', потому что таблица и программа не ошибаются в вычислениях; а ' + P3.n + ' ' + peG(P3, 'нашёл', 'нашла') + ' лишнее решение.'),
          L('Aucun élève n\'a résolu l\'équation, car les trois méthodes ne donnent pas les mêmes résultats.',
            'Никто не решил уравнение, потому что три способа дают разные результаты.')], 0),
        sol: [
          'Решить уравнение — значит найти все его решения. У этого уравнения их два: $0$ и $' + k + '$ (вопрос 7).',
          P1.n + ' и ' + P2.n + ' проверяли только целые числа из небольшого промежутка: от −3 до 3 и от −5 до 3. Число $' + k + '$ туда не попало, поэтому они нашли только $0$ — и не могли быть уверены, что других решений нет.',
          P3.n + ' решил' + peG(P3, '', 'а') + ' вычислением, которое годится для всех чисел сразу, и ' + peG(P3, 'нашёл', 'нашла') + ' оба решения.'],
        redac: [P1.n + ' et ' + P2.n + ' n\'ont testé que des nombres entiers entre −3 et 3, et entre −5 et 3 : ' + two + ' ont trouvé la solution $0$, mais pas la solution $' + k + '$. ' + (P1.f && P2.f ? 'Elles' : 'Ils') + ' n\'ont donc pas résolu l\'équation.',
          P3.n + ' a trouvé par le calcul toutes les solutions, $0$ et $' + k + '$ : seul' + peG(P3, '', 'e') + ' ' + P3.n + ' a résolu l\'équation $f(x)=g(x)$.'] }] };
  } });

/* =====================================================================================================
   p2.programmes-egaux : deux programmes de calcul, formule du tableur, nombre commun, équation produit
   ===================================================================================================== */
const PE_FOIS = { 2: ['Prendre le double du résultat', 'удвоить результат', 'удваиваем'], 3: ['Prendre le triple du résultat', 'утроить результат', 'утраиваем'], 4: ['Multiplier le résultat par 4', 'умножить результат на 4', 'умножаем на 4'] };
peProb({ id: 'p2.programmes-egaux', ch: 'tb', lvl: 2, pts: 3,
  ru: 'Две программы вычислений и таблица', fr: 'Deux programmes de calcul et un tableur',
  src: 'Centres étrangers 2023 · exercice 3',
  gen(r) {
    /* A: x → (x − p)·m ; B: x → (x + s)·x − t. A = B ⇔ x² + (s − m)x + (mp − t) = 0 ⇔ (x − r1)(x − r2) = 0 with s = m − r1 − r2 and
       t = mp − r1·r2. The sheet shows x0 … x0 + 6: r1 is there, r2 is not */
    let m, p, x0, r1, r2, s, t;
    do {
      m = r.pick([2, 3, 4]); p = r.ri(1, 7); x0 = r.pick([-3, -2, -1]);
      r1 = r.ri(x0, x0 + 6); r2 = r() < 0.5 ? x0 - r.ri(1, 4) : x0 + 6 + r.ri(1, 4);
      s = m - r1 - r2; t = m * p - r1 * r2;
    } while (s < 1 || s > 9 || t < 2 || t > 40 || r1 === 0 || r2 === 0 || (m === 2 && p === 5 && s === 3 && t === 16));
    const [PA, PB] = pePeople(r, 2), A = x => (x - p) * m, B = x => (x + s) * x - t;
    let x1; do x1 = r.ri(5, 10); while ((x1 >= x0 && x1 <= x0 + 6) || x1 === r2);
    /* the sheet: x in column A (A2…A8), the results of the two programs in columns B and C, the formulas of B2 and C2 stretched down */
    let sh = { A1: 'x', B1: PA.n, C1: PB.n, B2: '=(A2-' + p + ')*' + m, C2: '=(A2+' + s + ')*A2-' + t };
    for (let i = 0; i < 7; i++) sh['A' + (i + 2)] = peC(x0 + i);
    sh = tabFill(tabFill(sh, 'B2', 'B8'), 'C2', 'C8');
    const key = sh.B2, same = [];
    for (let i = 0; i < 7; i++) if (peVal(sh, 'B' + (i + 2)) === peVal(sh, 'C' + (i + 2))) same.push(x0 + i);
    const row = same[0] - x0 + 2, v1 = A(same[0]), two = PA.f && PB.f ? 'elles' : 'ils';
    const progs = tbl([['Programme ' + peDe(PA), 'Programme ' + peDe(PB)], ['Choisir un nombre', 'Choisir un nombre'], ['Soustraire ' + p, 'Ajouter ' + s],
      [PE_FOIS[m][0], 'Multiplier le résultat par le nombre choisi'], ['', 'Soustraire ' + t]].map(row => row.map(peTy)));
    const fA = (x, end) => peEqs(np(x) + '-' + p + '=' + (x - p) + ';' + np(x - p) + '*' + m + '=' + A(x)) + end;
    const fB = (x, end) => peEqs(np(x) + '+' + s + '=' + (x + s) + ';' + np(x + s) + '*' + np(x) + '=' + (x + s) * x + ';' + (x + s) * x + '-' + t + '=' + B(x)) + end;
    const fac = v => (v < 0 ? 'x+' + (-v) : 'x-' + v);
    const eqP = '(' + fac(r1) + ')(' + fac(r2) + ')=0', ex = quad(1, s, -t);
    const ctx = L(PA.n + ' et ' + PB.n + ' ont chacun inventé un programme de calcul. Les voici ci-dessous.',
      PA.n + ' и ' + PB.n + ' придумали по программе (ниже). ' + PA.n + ': вычесть ' + p + ', ' + PE_FOIS[m][1] + '. ' + PB.n + ': прибавить ' + s + ', умножить на выбранное число, вычесть ' + t + '.');
    return { ctx, fig: progs, qs: [
      { q: L('Quel résultat obtient-on avec chacun des deux programmes si le nombre choisi au départ est ' + x1 + ' ?',
          'Какой результат дают обе программы, если выбрать число ' + x1 + '?'),
        ans: multi([PA.n + ' :', N(A(x1))], [PB.n + ' :', N(B(x1))]), sol: [
          ['Программа ' + PA.n + ': вычитаем ' + p + ', затем ' + PE_FOIS[m][2] + ':', np(x1) + '-' + p + '=' + (x1 - p) + ';' + np(x1 - p) + '*' + m + '=' + A(x1)],
          ['Программа ' + PB.n + ': прибавляем ' + s + ', умножаем результат на само выбранное число ' + x1 + ' и вычитаем ' + t + ':', x1 + '+' + s + '=' + (x1 + s) + ';' + (x1 + s) + '*' + x1 + '=' + (x1 + s) * x1 + ';' + (x1 + s) * x1 + '-' + t + '=' + B(x1)],
          'Результаты разные: ' + nf(A(x1)) + ' и ' + nf(B(x1)) + '.'],
        redac: ['Programme ' + peDe(PA) + ' : ' + fA(x1, '.'), 'Programme ' + peDe(PB) + ' : ' + fB(x1, '.'),
          'Avec ' + x1 + ', on obtient ' + nf(A(x1)) + ' avec le programme ' + peDe(PA) + ' et ' + nf(B(x1)) + ' avec celui ' + peDe(PB) + '.'] },
      { q: L(PA.n + ' et ' + PB.n + ' cherchent s\'il existe des nombres pour lesquels les deux programmes donnent le même résultat. Pour cela, ' + two + ' complètent la feuille de calcul ci-dessous. Parmi les trois formules suivantes, laquelle a été saisie dans la cellule B2 avant d\'être étirée vers le bas ?',
          PA.n + ' и ' + PB.n + ' ищут числа, для которых обе программы дают одинаковый результат. Для этого они заполняют таблицу ниже. Какая из трёх формул была введена в ячейку B2 и затем протянута вниз?'),
        fig: tabFig(sh, { cols: 3, rows: 8 }), live: sh,
        ans: MQ(r, [peQ(key), peQ('=(' + x0 + '-' + p + ')*' + m), peQ('=A2-' + p + '*' + m)], 0), sol: [
          'В столбце B — результаты программы ' + PA.n + ' для чисел столбца A. Ячейка B2 считает для числа из A2: вычесть ' + p + ', потом умножить на ' + m + '.',
          peQ(key) + ' — верно: скобки заставляют сначала вычесть, а адрес A2 при протягивании вниз меняется на A3, A4, …',
          peQ('=(' + x0 + '-' + p + ')*' + m) + ' — число ' + nf(x0) + ' вместо адреса: после протягивания во всём столбце стояло бы одно и то же число ' + nf(A(x0)) + '.',
          peQ('=A2-' + p + '*' + m) + ' — без скобок таблица сначала умножает: получается A2 − ' + (p * m) + ', а не (A2 − ' + p + ') × ' + m + '. Для A2 = ' + nf(x0) + ' это ' + nf(x0 - p * m) + ', а в таблице стоит ' + nf(A(x0)) + '.'],
        redac: ['La cellule B2 doit calculer le résultat du programme ' + peDe(PA) + ' pour le nombre de la cellule A2 : on soustrait ' + p + ', puis on multiplie par ' + m + ' ; les parenthèses sont nécessaires.',
          'La formule saisie dans la cellule B2 est ' + peQ(key) + '.'] },
      { q: L('En s\'aidant de la feuille de calcul, quel nombre doivent-' + two + ' choisir pour obtenir le même résultat avec les deux programmes ?',
          'Какое число нужно выбрать, чтобы обе программы дали одинаковый результат? Воспользуйся таблицей.'),
        ans: N(same[0]), live: sh, sol: [
          'Ищем строку, где в столбце B (программа ' + PA.n + ') и в столбце C (программа ' + PB.n + ') стоят одинаковые числа.',
          'Это строка ' + row + ': для числа ' + nf(same[0]) + ' обе программы дают ' + nf(v1) + '. В остальных строках числа разные.'],
        redac: ['Dans la ligne ' + row + ', les deux programmes donnent le même résultat, ' + nf(v1) + ', pour le nombre $' + same[0] + '$.',
          (two === 'ils' ? 'Ils' : 'Elles') + ' doivent choisir le nombre $' + same[0] + '$.'] },
      { q: L('On appelle $x$ le nombre choisi au départ. Exprimer en fonction de $x$ le résultat obtenu avec le programme ' + peDe(PB) + '. Donner l\'expression développée et réduite.',
          'Обозначим выбранное число $x$. Запиши через $x$ результат программы ' + PB.n + '. Раскрой скобки и приведи подобные.'),
        ans: XP(ex, { forms: ['expanded'] }), sol: [
          ['Прибавляем ' + s + ', умножаем на выбранное число $x$ и вычитаем ' + t + ':', '(x+' + s + ')*x-' + t],
          ['Раскрываем скобки: $(x+' + s + ')*x=x^2+' + s + 'x$:', '(x+' + s + ')*x-' + t + '=' + ex]],
        redac: ['Avec le programme ' + peDe(PB) + ', on obtient $(x+' + s + ')*x-' + t + '$.',
          '$(x+' + s + ')*x-' + t + '=x*x+' + s + '*x-' + t + '=' + ex + '$.'] },
      { q: L('On admet que les deux programmes donnent le même résultat lorsque le nombre choisi au départ est une solution de l\'équation $' + eqP + '$. Résoudre cette équation et en déduire les nombres pour lesquels les deux programmes donnent le même résultat.',
          'Примем без доказательства: программы дают одинаковый результат, когда выбранное число — решение уравнения $' + eqP + '$. Реши это уравнение и найди числа, для которых результаты программ совпадают.'),
        ans: SOL(r1 + ', ' + r2), sol: [
          'Произведение равно нулю, когда хотя бы один из множителей равен нулю («équation produit»).',
          ['Первый множитель:', fac(r1) + '=0;x=' + r1],
          ['Второй множитель:', fac(r2) + '=0;x=' + r2],
          'Число ' + nf(r1) + ' мы уже нашли в таблице, а ' + nf(r2) + ' в таблице нет: там только числа от ' + nf(x0) + ' до ' + nf(x0 + 6) + '. Проверка: для ' + nf(r2) + ' обе программы дают ' + nf(A(r2)) + '.'],
        redac: ['Un produit de facteurs est nul si, et seulement si, l\'un au moins de ses facteurs est nul.',
          '$' + fac(r1) + '=0$ ou $' + fac(r2) + '=0$, donc $x=' + r1 + '$ ou $x=' + r2 + '$.',
          'Les deux programmes donnent le même résultat pour les nombres $' + r1 + '$ et $' + r2 + '$.'] }] };
  } });

/* =====================================================================================================
   p2.reseaux-sociaux : moyenne, étendue, affirmation ; feuille de calcul : SOMME recopiée, total manquant, pourcentages
   ===================================================================================================== */
peProb({ id: 'p2.reseaux-sociaux', ch: 'tb', lvl: 2, pts: 4,
  ru: 'Время в соцсетях: опрос в коллеже', fr: 'Le temps passé sur les réseaux sociaux',
  src: 'Amérique du Sud 2025 · exercice 2',
  gen(r) {
    /* Partie 1: nine durations in minutes, distinct, an integer mean, none of exactly 90 min (1 h 30 min) */
    const yes = r() < 0.55;
    let d, cnt, sum;
    do {
      cnt = yes ? r.ri(5, 7) : r.ri(3, 4);
      d = r.sh(r.distinct(cnt, 91, 235).concat(r.distinct(9 - cnt, 10, 89)));
      sum = d.reduce((u, v) => u + v, 0);
    } while (sum % 9 !== 0 || sum / 9 === 90);
    const M = sum / 9, mx = Math.max(...d), mn = Math.min(...d), E = mx - mn, c130 = d.filter(v => v >= 130).length;
    const pc = n => Math.round(100 * n / 9), approx = n => '$' + n + '/9≈' + (n / 9).toFixed(2) + '$, soit environ ' + pc(n) + ' %';
    const approxR = n => '$' + n + '/9≈' + (n / 9).toFixed(2) + '$, то есть примерно ' + pc(n) + ' %';
    const list = d.join(' ; '), plus = d.join(' + ');
    /* Partie 2: R answers in a college of T pupils (100·R/T has at most one decimal), the table levels × durations */
    const R = r.pick([200, 400, 500]), Ts = [];
    for (let T = R + 60; T <= R * 1.85; T++) { const q = 100 * R / T; if (q > 55 && q < 85 && (1000 * R) % T === 0) Ts.push(T); }
    const T = r.pick(Ts), pT = 100 * R / T;
    const hi = Math.round(2 * R / 16) - 2, vals = []; let tot;
    do { vals.length = 0; for (let i = 0; i < 16; i++) vals.push(r.ri(1, hi)); tot = vals.reduce((u, v) => u + v, 0); } while (Math.abs(tot - R) > 3 * hi);
    for (let g = 0; tot !== R && g < 5000; g++) { const i = r.ri(0, 15), st = tot < R ? 1 : -1; if (vals[i] + st >= 1 && vals[i] + st <= hi + 4) { vals[i] += st; tot += st; } }
    const LV = ['6e', '5e', '4e', '3e'];
    const sh = { B1: peTy('Moins de 1 h'), C1: peTy('De 1 h à 1 h 29'), D1: peTy('De 1 h 30 à 1 h 59'), E1: peTy('2 h ou plus'), F1: 'Total', A6: 'Total' };
    LV.forEach((lv, i) => { sh['A' + (i + 2)] = 'En ' + lv; for (let j = 0; j < 4; j++) sh[tabA(j + 1, i + 2)] = peC(vals[i * 4 + j]); });
    const colT = j => vals.filter((_, i) => i % 4 === j).reduce((u, v) => u + v, 0);
    ['C', 'D', 'E'].forEach((cl, j) => { sh[cl + '6'] = peC(colT(j + 1)); }); sh.F6 = peC(R);
    const key = '=SOMME(B2:E2)', withF = tabFill(Object.assign({}, sh, { F2: key }), 'F2', 'F5'), full = Object.assign({}, withF, { B6: '=SOMME(B2:B5)' });
    const b6 = peVal(full, 'B6'), c6 = peVal(full, 'C6'), p15 = 100 * (b6 + c6) / R;
    const rowB = LV.map((_, i) => vals[i * 4]);
    /* the claim «plus de 50 % … au moins 1 h 30 min»: the right option and three wrong reasonings */
    const right = yes ? L('Vrai : 1 h 30 min = 90 min, et ' + cnt + ' élèves sur 9 passent au moins 90 min par jour sur les réseaux sociaux. Or ' + approx(cnt) + ' : c\'est plus de 50 %.',
      'Верно: 1 ч 30 мин = 90 мин, и ' + cnt + ' учеников из 9 проводят в соцсетях не меньше 90 мин в день. А ' + approxR(cnt) + ': это больше 50 %.')
      : L('Faux : 1 h 30 min = 90 min, et seulement ' + cnt + ' élèves sur 9 passent au moins 90 min par jour sur les réseaux sociaux. Or ' + approx(cnt) + ' : c\'est moins de 50 %.',
        'Неверно: 1 ч 30 мин = 90 мин, и только ' + cnt + ' ' + pePl(cnt, 'ученик', 'ученика', 'учеников') + ' из 9 проводят в соцсетях не меньше 90 мин в день. А ' + approxR(cnt) + ': это меньше 50 %.');
    const wMax = L('Vrai : la durée la plus longue, ' + mx + ' min, dépasse 1 h 30 min.', 'Верно: самая большая длительность, ' + mx + ' мин, больше 1 ч 30 мин.');
    const wMean = M > 90 ? L('Vrai : la durée moyenne, ' + M + ' min, dépasse 1 h 30 min.', 'Верно: средняя длительность, ' + M + ' мин, больше 1 ч 30 мин.')
      : L('Faux : la durée moyenne, ' + M + ' min, est inférieure à 1 h 30 min.', 'Неверно: средняя длительность, ' + M + ' мин, меньше 1 ч 30 мин.');
    const wConv = L((c130 >= 5 ? 'Vrai' : 'Faux') + ' : 1 h 30 min = 130 min, et ' + c130 + ' élève' + (c130 > 1 ? 's' : '') + ' sur 9 passe' + (c130 > 1 ? 'nt' : '') + ' au moins 130 min par jour sur les réseaux sociaux.',
      (c130 >= 5 ? 'Верно' : 'Неверно') + ': 1 ч 30 мин = 130 мин, и ' + c130 + ' ' + pePl(c130, 'ученик', 'ученика', 'учеников') + ' из 9 проводят в соцсетях не меньше 130 мин в день.');
    const ctx = L('Des élèves de 3e font une enquête dans leur collège sur le temps passé chaque jour par leurs camarades sur les réseaux sociaux. Dans la partie 1, on étudie les réponses d\'un groupe de 9 élèves ; dans la partie 2, les réponses de tout le collège.',
      'Ученики 3e проводят в своём коллеже опрос: сколько времени в день их одноклассники проводят в соцсетях. В части 1 — ответы группы из 9 учеников, в части 2 — ответы всего коллежа.');
    const q1 = 'Partie 1. Voici les durées, en minutes, recueillies auprès d\'un groupe de 9 élèves : ' + list + '.';
    const q1r = 'Часть 1. Длительности в минутах, которые назвали 9 учеников: ' + list + '.';
    return { ctx, qs: [
      { q: L(q1 + ' Calculer la durée moyenne passée sur les réseaux sociaux par les élèves de ce groupe.', q1r + ' Найди среднее время в соцсетях у учеников этой группы.'),
        ans: N(M, { unit: 'min' }), sol: [
          'Среднее — сумма всех значений, делённая на их количество.',
          'Сумма: ' + plus + ' = ' + sum + ' (мин).',
          ['Делим на 9 учеников:', sum + '/9=' + M]],
        redac: ['La somme des durées est : ' + plus + ' = ' + sum + ' (min).',
          '$' + sum + '/9=' + M + '$ : en moyenne, les élèves de ce groupe passent ' + M + ' min par jour sur les réseaux sociaux.'] },
      { q: L('Calculer l\'étendue de cette série.', 'Найди размах этого ряда.'),
        ans: N(E, { unit: 'min' }), sol: [
          'Размах («étendue») — разность между самым большим и самым маленьким значением.',
          ['Самое большое — ' + mx + ' мин, самое маленькое — ' + mn + ' мин:', mx + '-' + mn + '=' + E]],
        redac: ['La plus grande durée est ' + mx + ' min et la plus petite est ' + mn + ' min.', '$' + mx + '-' + mn + '=' + E + '$ : l\'étendue de la série est ' + E + ' min.'] },
      { q: L('L\'affirmation suivante est-elle vraie ? « Plus de 50 % des élèves de ce groupe passent au moins 1 h 30 min par jour sur les réseaux sociaux. » Choisir la réponse correctement justifiée.',
          'Верно ли утверждение: «Больше 50 % учеников этой группы проводят в соцсетях не меньше 1 ч 30 мин в день»? Выбери ответ с верным обоснованием.'),
        red: true, ans: MQ(r, [right, wMax, wMean, wConv], 0), sol: [
          '1 ч 30 мин = 60 + 30 = 90 мин. «Au moins 1 h 30 min» — «не меньше 90 мин», то есть 90 мин и больше.',
          'Считаем такие значения в ряду: ' + d.filter(v => v >= 90).sort((u, v) => u - v).join(', ') + ' — ' + cnt + ' из 9.',
          'Больше 50 % от 9 учеников — это больше 4,5, то есть хотя бы 5 учеников. ' + (yes ? cnt + ' ≥ 5, утверждение верно.' : cnt + ' < 5, утверждение неверно.'),
          'Ни самое большое значение, ни среднее не говорят, сколько учеников проводят в соцсетях не меньше 90 мин: одно очень большое значение поднимает среднее.'] },
      { q: L('Partie 2. Le collège compte ' + T + ' élèves, et ' + R + ' d\'entre eux ont répondu à l\'enquête. Calculer le pourcentage d\'élèves du collège qui ont répondu à l\'enquête.',
          'Часть 2. В коллеже ' + T + ' учеников, из них ' + R + ' ответили на вопросы. Какой процент учеников коллежа ответил на опрос?'),
        ans: N(fx(pT), { unit: '%' }), sol: [
          ['Доля ответивших — ' + R + ' из ' + T + '. Переводим в проценты:', R + '/' + T + '*100=' + fx(pT)],
          'Ответили ' + nf(pT) + ' % учеников коллежа — больше половины.'],
        redac: ['$' + R + '/' + T + '*100=' + fx(pT) + '$', nf(pT) + ' % des élèves du collège ont répondu à l\'enquête.'] },
      { q: L('Les réponses des ' + R + ' élèves sont rangées par niveau (6e, 5e, 4e et 3e) dans la feuille de calcul ci-dessous. Quelle formule peut-on saisir dans la cellule F2 afin de la recopier vers le bas jusqu\'à la cellule F5 ?',
          'Ответы ' + R + ' учеников разложены по параллелям (6e, 5e, 4e, 3e) в таблице ниже. Какую формулу можно ввести в ячейку F2, чтобы скопировать её вниз до F5?'),
        fig: tabFig(sh, { cols: 6, rows: 6 }), live: withF,
        ans: FX(sh, 'F2', key, { fill: 'F5', fixed: ['C6', 'D6', 'E6', 'F6'] }), sol: [
          'F2 — общее число ответов учеников 6e: сумма четырёх ячеек строки 2, от B2 до E2.',
          'Формула: ' + peQ(key) + ' (подходит и ' + peQ('=B2+C2+D2+E2') + '). При копировании вниз номер строки меняется: в F3 будет ' + peQ('=SOMME(B3:E3)') + ', и так до F5.',
          'Во французской таблице функция суммы называется SOMME, а не SUM.'],
        redac: ['La cellule F2 doit contenir le nombre total de réponses des élèves de 6e, c\'est-à-dire la somme des cellules B2 à E2.',
          'On peut saisir dans la cellule F2 la formule ' + peQ(key) + '.'] },
      { q: L('Combien d\'élèves, parmi ceux qui ont répondu, passent moins de 1 h par jour sur les réseaux sociaux ?',
          'Сколько из ответивших учеников проводят в соцсетях меньше 1 ч в день?'),
        ans: N(b6), live: full, sol: [
          'Нужна сумма столбца B («Moins de 1 h») по всем параллелям — это пустая ячейка B6.',
          ['Складываем B2, B3, B4, B5:', rowB.join('+') + '=' + b6],
          ['Или через итоги: из всех ' + R + ' ответов вычитаем три других итога строки 6:', R + '-' + c6 + '-' + peVal(full, 'D6') + '-' + peVal(full, 'E6') + '=' + b6]],
        redac: ['$' + rowB.join('+') + '=' + b6 + '$', b6 + ' élèves passent moins de 1 h par jour sur les réseaux sociaux.'] },
      { q: L('Calculer le pourcentage d\'élèves, parmi ceux qui ont répondu, qui passent moins de 1 h 30 min par jour sur les réseaux sociaux.',
          'Какой процент ответивших учеников проводит в соцсетях меньше 1 ч 30 мин в день?'),
        ans: N(fx(p15), { unit: '%' }), live: full, sol: [
          'Меньше 1 ч 30 мин — это две первые колонки: «Moins de 1 h» и «De 1 h à 1 h 29».',
          ['Их итоги — B6 и C6:', b6 + '+' + c6 + '=' + (b6 + c6)],
          ['Доля от ' + R + ' ответивших в процентах:', (b6 + c6) + '/' + R + '*100=' + fx(p15)]],
        redac: ['Les élèves qui passent moins de 1 h 30 min par jour sur les réseaux sociaux sont ceux des colonnes B et C : $' + b6 + '+' + c6 + '=' + (b6 + c6) + '$.',
          '$' + (b6 + c6) + '/' + R + '*100=' + fx(p15) + '$ : ' + nf(p15) + ' % des élèves qui ont répondu passent moins de 1 h 30 min par jour sur les réseaux sociaux.'] }] };
  } });
