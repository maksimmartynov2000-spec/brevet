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
const PE_UNITS = 'cm|mm|km|m|min|h|s|%|€|pas|°|élèves|fois|мин|ч|см|шагов|шага|шаг|раза|раз';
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
          L('« C\'est une solution. », car ce programme répond toujours « C\'est une solution. »',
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
          ['Раскрываем квадрат суммы: $(x+' + a + ')^2=x^2+2*' + a + '*x+' + a + '^2$ — получается', '(x+' + a + ')^2-x=' + S('x^2', cf(2 * a, 'x'), String(a2), '-x')],
          ['Приводим подобные: $' + cf(2 * a, 'x') + '-x=' + cf(2 * a - 1, 'x') + '$:', S('x^2', cf(2 * a - 1, 'x'), String(a2)) + '=' + gS],
          ['Вычитаем $' + gS + '$ из обеих частей — свободные члены ' + a2 + ' уходят:', S('x^2', cf(2 * a - 1 - c, 'x')) + '=0']] },
      { q: L('Factoriser l\'expression $' + k0 + '$.', 'Разложи на множители выражение $' + k0 + '$.'),
        ans: XP('x(x-' + k + ')', { forms: ['factorised'] }), sol: [
          'В обоих слагаемых есть общий множитель $x$: $x^2=x*x$ и $' + k + 'x=' + k + '*x$.',
          ['Выносим $x$ за скобки:', k0 + '=x(x-' + k + ')'],
          ['Проверка — раскрываем скобки:', 'x(x-' + k + ')=' + k0]],
        redac: ['$x$ est un facteur commun : $' + k0 + '=x*x-' + k + '*x$ ; donc $' + k0 + '=x(x-' + k + ')$.'] },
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
    const ctx = L(PA.n + ' et ' + PB.n + ' ont ' + (PA.f && PB.f ? 'chacune' : 'chacun') + ' inventé un programme de calcul. Les voici ci-dessous.',
      PA.n + ' и ' + PB.n + ' придумали по программе вычислений. Вот они (ниже).');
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
          '$(x+' + s + ')*x-' + t + '=x*x+' + s + '*x-' + t + '=' + ex + '$ : c\'est l\'expression développée et réduite du résultat.'] },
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
    /* the share of the pupils who answered, rounded to the unit: between 56 % and 84 %, never a tie (…,5 %) */
    const R = r.pick([200, 250, 400, 500]); let T;
    do T = r.ri(Math.ceil(R / 0.84), Math.floor(R / 0.56)); while ((200 * R) % T === 0 && (200 * R / T) % 2 === 1);
    const pT = 100 * R / T, pR = Math.round(pT), exact = (100 * R) % T === 0, d10 = Math.floor(pT * 10 + 1e-9) % 10;
    const hi = Math.round(2 * R / 16) - 2, vals = []; let tot;
    do { vals.length = 0; for (let i = 0; i < 16; i++) vals.push(r.ri(1, hi)); tot = vals.reduce((u, v) => u + v, 0); } while (Math.abs(tot - R) > 3 * hi);
    for (let g = 0; tot !== R && g < 5000; g++) { const i = r.ri(0, 15), st = tot < R ? 1 : -1; if (vals[i] + st >= 1 && vals[i] + st <= hi + 4) { vals[i] += st; tot += st; } }
    /* the last percentage has at most one decimal: with R = 400, an even number of pupils under 1 h 30 (columns B and C) */
    if ((1000 * vals.filter((_, i) => i % 4 < 2).reduce((u, v) => u + v, 0)) % R) { const i = vals.findIndex((v, j) => j % 4 < 2 && v > 1); vals[i]--; vals[i - i % 4 + 2]++; }
    const LV = ['6e', '5e', '4e', '3e'];
    /* the classes in minutes, as in Partie 1 (and the sheet fits a 360 px phone: no non-breaking space inside the cells) */
    const sh = { B1: 'De 0 à 59 min', C1: 'De 60 à 89 min', D1: 'De 90 à 119 min', E1: '120 min ou plus', F1: 'Total', A6: 'Total' };
    LV.forEach((lv, i) => { sh['A' + (i + 2)] = lv; for (let j = 0; j < 4; j++) sh[tabA(j + 1, i + 2)] = peC(vals[i * 4 + j]); });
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
      (c130 >= 5 ? 'Верно' : 'Неверно') + ': 1 ч 30 мин = 130 мин, и ' + c130 + ' ' + pePl(c130, 'ученик', 'ученика', 'учеников') + ' из 9 ' + (c130 === 1 ? 'проводит' : 'проводят') + ' в соцсетях не меньше 130 мин в день.');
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
      { q: L('Partie 2. Le collège compte ' + T + ' élèves, et ' + R + ' d\'entre eux ont répondu à l\'enquête. Calculer le pourcentage d\'élèves du collège qui ont répondu à l\'enquête. Arrondir à l\'unité.',
          'Часть 2. В коллеже ' + T + ' учеников, из них ' + R + ' ответили на вопросы. Какой процент учеников коллежа ответил на опрос? Округли до единиц.'),
        ans: N(String(pR), { dp: 0, unit: '%' }), sol: [
          ['Доля ответивших — ' + R + ' из ' + T + '. Переводим в проценты:', R + '/' + T + '*100' + (exact ? '=' + pR : '≈' + fx(pT, 2))],
          exact ? 'Получилось ровно ' + pR + ' %, округлять не нужно.' : 'До единиц: смотрим на первую цифру после запятой — ' + d10 + (d10 >= 5 ? '. Это 5 или больше, поэтому округляем вверх: ' : '. Это меньше 5, поэтому округляем вниз: ') + pR + ' %.',
          'Ответили ' + (exact ? '' : 'примерно ') + pR + ' % учеников коллежа — больше половины.'],
        redac: ['$' + R + '/' + T + '*100' + (exact ? '=' + pR : '≈' + fx(pT, 2)) + '$', (exact ? '' : 'Environ ') + pR + ' % des élèves du collège ont répondu à l\'enquête.'] },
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
          'Меньше 1 ч — это меньше 60 мин: столбец B («De 0 à 59 min»). Нужна сумма этого столбца по всем параллелям — это пустая ячейка B6.',
          ['Складываем B2, B3, B4, B5:', rowB.join('+') + '=' + b6],
          ['Или через итоги: из всех ' + R + ' ответов вычитаем три других итога строки 6:', R + '-' + c6 + '-' + peVal(full, 'D6') + '-' + peVal(full, 'E6') + '=' + b6]],
        redac: ['1 h = 60 min : les élèves qui passent moins de 1 h par jour sur les réseaux sociaux sont ceux de la colonne B.', '$' + rowB.join('+') + '=' + b6 + '$', b6 + ' élèves passent moins de 1 h par jour sur les réseaux sociaux.'] },
      { q: L('Calculer le pourcentage d\'élèves, parmi ceux qui ont répondu, qui passent moins de 1 h 30 min par jour sur les réseaux sociaux.',
          'Какой процент ответивших учеников проводит в соцсетях меньше 1 ч 30 мин в день?'),
        ans: N(fx(p15), { unit: '%' }), live: full, sol: [
          '1 ч 30 мин = 90 мин. Меньше 90 мин — это две первые колонки: «De 0 à 59 min» и «De 60 à 89 min».',
          ['Их итоги — B6 и C6:', b6 + '+' + c6 + '=' + (b6 + c6)],
          ['Доля от ' + R + ' ответивших в процентах:', (b6 + c6) + '/' + R + '*100=' + fx(p15)]],
        redac: ['1 h 30 min = 90 min : les élèves qui passent moins de 1 h 30 min par jour sur les réseaux sociaux sont ceux des colonnes B et C (de 0 à 89 min) : $' + b6 + '+' + c6 + '=' + (b6 + c6) + '$.',
          '$' + (b6 + c6) + '/' + R + '*100=' + fx(p15) + '$ : ' + nf(p15) + ' % des élèves qui ont répondu passent moins de 1 h 30 min par jour sur les réseaux sociaux.'] }] };
  } });

/* =====================================================================================================
   small pictures of the Scratch problems
   ===================================================================================================== */
const peN = v => fx(v, 1);
const peLn = (a, b, cls) => '<line x1="' + peN(a[0]) + '" y1="' + peN(a[1]) + '" x2="' + peN(b[0]) + '" y2="' + peN(b[1]) + '" class="' + (cls || 'fl') + '"/>';
const peTx = (p, t, anc) => '<text x="' + peN(p[0]) + '" y="' + peN(p[1]) + '"' + (anc ? ' text-anchor="' + anc + '"' : '') + ' class="ftx">' + esc(t) + '</text>';
const peDot = p => '<circle cx="' + peN(p[0]) + '" cy="' + peN(p[1]) + '" r="4" class="fpt"/>';
/* an angle mark at the vertex V (a point of the svg) from the direction a1 to the direction a2 (degrees, counterclockwise, y up) */
function peArc(V, a1, a2, rr) {
  const p = a => [V[0] + rr * Math.cos(a * Math.PI / 180), V[1] - rr * Math.sin(a * Math.PI / 180)], A = p(a1), B = p(a2);
  return '<path d="M' + peN(A[0]) + ',' + peN(A[1]) + ' A' + rr + ',' + rr + ' 0 ' + (a2 - a1 > 180 ? 1 : 0) + ' 0 ' + peN(B[0]) + ',' + peN(B[1]) + '" class="fang"/>';
}
/* the rhombus of the block «Motif 3»: side s, angle phi at the bottom right vertex, the start at the bottom left vertex */
function peLosange(s, phi) {
  const c = Math.cos(phi * Math.PI / 180), sn = Math.sin(phi * Math.PI / 180), W = 340, H = 200;
  const k = Math.min((W - 130) / (s + s * c), (H - 76) / (s * sn)), ox = (W - k * (s + s * c)) / 2 + k * s * c, oy = H - 42;
  const P = p => [ox + k * p[0], oy - k * p[1]];
  const O = P([0, 0]), B = P([s, 0]), C = P([s - s * c, s * sn]), D = P([-s * c, s * sn]);
  const lab = (V, a, t) => peTx([V[0] + 42 * Math.cos(a * Math.PI / 180), V[1] - 42 * Math.sin(a * Math.PI / 180) + 5], t, 'middle');
  return svgFig(W, H, '<polygon points="' + [O, B, C, D].map(p => peN(p[0]) + ',' + peN(p[1])).join(' ') + '" class="fl"/>' +
    peArc(O, 0, 180 - phi, 22) + peArc(B, 180 - phi, 180, 22) + lab(O, (180 - phi) / 2, (180 - phi) + '°') + lab(B, 180 - phi / 2, phi + '°') +
    peTx([(O[0] + B[0]) / 2, O[1] + 24], s + ' pas', 'middle') + peTx([(B[0] + C[0]) / 2 + 12, (B[1] + C[1]) / 2 + 5], s + ' pas', 'start') +
    peDot(O) + peTx([O[0] - 10, O[1] + 24], 'Départ', 'end'), 'losange tracé par le bloc Motif 3');
}
/* the rectangle of the block «rectangle»: L steps long, w steps wide, drawn from its top left corner */
function peRectFig(L, w) {
  const W = 340, H = 170, k = Math.min(230 / L, 100 / w), x0 = (W - L * k) / 2 + 14, y0 = 36;
  return svgFig(W, H, '<rect x="' + peN(x0) + '" y="' + y0 + '" width="' + peN(L * k) + '" height="' + peN(w * k) + '" class="fl"/>' +
    peTx([x0 + L * k / 2, y0 - 10], L + ' pas', 'middle') + peTx([x0 - 10, y0 + w * k / 2 + 5], w + ' pas', 'end') +
    peDot([x0, y0]) + peTx([x0 - 8, y0 - 10], 'Départ', 'end'), 'rectangle tracé par le bloc rectangle');
}
/* the bird of the stage (src/js/47-scr-ed.js), for the screen captures */
const PE_BIRD = '<ellipse cx="-2" cy="0" rx="15" ry="13" style="fill:#E3A94B;stroke:#9A6A00;stroke-width:1.5"/><path d="M-14,-6 Q-22,0 -14,6" style="fill:#C98A2E;stroke:#9A6A00;stroke-width:1.2"/>' +
  '<path d="M11,-5 L23,0 L11,5 Z" style="fill:#D9622B;stroke:#A0441A;stroke-width:1.2;stroke-linejoin:round"/><circle cx="5" cy="-6" r="3.6" style="fill:#fff"/><circle cx="6.2" cy="-6" r="1.8" style="fill:#1C2330"/>' +
  '<circle cx="5" cy="6" r="3.6" style="fill:#fff"/><circle cx="6.2" cy="6" r="1.8" style="fill:#1C2330"/>';
/* screen captures: a strip of the stage (x from −240 to 240, y around y0) with what the pen drew, the lutin and its speech bubble.
   caps: [{ S (scrRunAll), t (what the lutin says) }] */
function peCaps(caps, y0) {
  const W = 340, pad = 4, k = (W - 2 * pad) / 480, yt = y0 + 95, yb = y0 - 35, h = (yt - yb) * k, gap = 32;
  let s = '';
  caps.forEach((c, i) => {
    const top = 24 + i * (h + gap), P = (x, y) => [pad + (x + 240) * k, top + (yt - y) * k];
    s += '<text x="' + pad + '" y="' + peN(top - 8) + '" class="ftx" style="font-weight:600">Capture n° ' + (i + 1) + '</text>';
    s += '<rect x="' + pad + '" y="' + peN(top) + '" width="' + (W - 2 * pad) + '" height="' + peN(h) + '" rx="4" class="fbox"/>';
    c.S.lines.forEach(l => { s += peLn(P(l[0], l[1]), P(l[2], l[3]), 'fhl'); });
    const b = P(c.S.x, c.S.y);
    s += '<g transform="translate(' + peN(b[0]) + ',' + peN(b[1]) + ') scale(0.55)">' + PE_BIRD + '</g>';
    if (c.t) {
      const tw = scrTW(c.t) * 13 / 14 + 18, bh = 24, by = P(0, c.S.y + 50)[1] - bh, left = b[0] + tw - 12 > W - pad;
      const bx = left ? b[0] - tw + 12 : b[0] - 12, t0 = left ? b[0] - 4 : b[0] + 4, t1 = left ? t0 - 12 : t0 + 12;
      s += '<path d="M' + peN(t0) + ',' + peN(by + bh - 1) + ' L' + peN(b[0] + (left ? -2 : 2)) + ',' + peN(b[1] - 10) + ' L' + peN(t1) + ',' + peN(by + bh - 1) + 'Z" style="fill:#fff;stroke:#8A93A3;stroke-width:1.2"/>';
      s += '<rect x="' + peN(bx) + '" y="' + peN(by) + '" width="' + peN(tw) + '" height="' + bh + '" rx="10" style="fill:#fff;stroke:#8A93A3;stroke-width:1.2"/>';
      s += '<path d="M' + peN(t0 + (left ? -1 : 1)) + ',' + peN(by + bh - 0.6) + ' L' + peN(t1 + (left ? 1 : -1)) + ',' + peN(by + bh - 0.6) + '" style="stroke:#fff;stroke-width:2"/>';
      s += '<text x="' + peN(bx + tw / 2) + '" y="' + peN(by + 16.5) + '" text-anchor="middle" style="fill:#1C2330;font-size:13px">' + esc(c.t) + '</text>';
    }
  });
  return svgFig(W, Math.ceil(24 + caps.length * (h + gap) - gap + 4), s, 'captures d\'écran de la scène');
}

/* =====================================================================================================
   p2.motifs-losanges : blocs « Motif » (polygones, losange à compléter), script principal avec un nombre aléatoire,
   captures d'écran possibles, probabilité et fréquence
   ===================================================================================================== */
const PE_POLY = { 3: ['un triangle équilatéral', 'равносторонний треугольник'], 4: ['un carré', 'квадрат'], 5: ['un pentagone régulier', 'правильный пятиугольник'], 6: ['un hexagone régulier', 'правильный шестиугольник'] };
peProb({ id: 'p2.motifs-losanges', ch: 'al', lvl: 2, pts: 4,
  ru: 'Scratch: узоры и случайное число', fr: 'Des motifs et un nombre au hasard',
  src: 'Amérique du Nord 2025 · exercice 5',
  gen(r) {
    /* Partie 1: «Motif 1» and «Motif 2» are regular polygons of side s, «Motif 3» is a rhombus of side s with the angle phi at the
       bottom right vertex. Partie 2: from (X0 ; Y0), if the random number n is w, R rhombi every D = 2s steps */
    let s, phi; do { s = r.pick([20, 30, 40]); phi = r.pick([40, 45, 50, 55, 60, 65, 70, 75]); } while (s === 30 && phi === 60);
    let n1, n2; do { [n1, n2] = r.sh([3, 4, 5, 6]); } while (n1 * n2 === 18);
    const D = 2 * s, cphi = Math.cos(phi * Math.PI / 180), hR = s * Math.sin(phi * Math.PI / 180);
    let R, X0, Y0, g = 0;
    do {
      R = r.pick([4, 5, 6]); Y0 = r.pick([-60, -40, -20, 0, 20, 40, 60]);
      const lo = Math.ceil((-232 + s * cphi) / 10) * 10, hi = Math.floor((215 - R * D) / 10) * 10;
      X0 = lo <= hi ? 10 * r.ri(lo / 10, hi / 10) : null;
    } while (g++ < 200 && (X0 == null || (X0 === -200 && Y0 === 0)));
    const Nn = r.pick([3, 4, 5, 6]), w = r.ri(1, Nn), list = Array.from({ length: Nn }, (_, i) => i + 1).join(' ; ');
    const poly = (nm, n) => SB.def(nm, [], [SB.pd(), SB.repeat(n, [SB.move(s), SB.turnL(360 / n)]), SB.pu()]);
    const d1 = poly('Motif 1', n1), d2 = poly('Motif 2', n2);
    const d3 = SB.def('Motif 3', [], [SB.pd(), SB.repeat(2, [SB.move(s), SB.turnL(180 - phi), SB.move(s), SB.turnL(phi)]), SB.pu()]);
    /* Partie 1, question 1: the four regular polygons, in a random order */
    const ns = r.sh([3, 4, 5, 6]), Lt = i => 'ABCD'[i], i1 = ns.indexOf(n1), i2 = ns.indexOf(n2);
    const draws = ns.map(n => scrRunAll(SB.prog([SB.call('P')], [poly('P', n)])));
    const pair = (a, b) => L('Motif 1 : dessin ' + Lt(a) + ' ; Motif 2 : dessin ' + Lt(b) + '.', 'Motif 1 — рисунок ' + Lt(a) + '; Motif 2 — рисунок ' + Lt(b) + '.');
    const wrongP = r.sh([[i2, i1]].concat(r.sh([0, 1, 2, 3].flatMap(a => [0, 1, 2, 3].filter(b => b !== a).map(b => [a, b]))).filter(p => !(p[0] === i1 && p[1] === i2) && !(p[0] === i2 && p[1] === i1)).slice(0, 2)));
    const demo = SB.prog([SB.flag(), SB.clear(), SB.goto(-150, -40), SB.point(90), SB.call('Motif 1'), SB.goto(40, -40), SB.call('Motif 2')], [d1, d2]);
    /* question 2: the hidden part of «Motif 3» — three instructions A, B, C (in a random order), each used once */
    const ins = r.sh([SB.turnL(phi), SB.turnL(180 - phi), SB.move(s)]), idx = b => ins.findIndex(x => x.o === b.o && x.a[0] === b.a[0]);
    const kA = idx(SB.turnL(180 - phi)), kB = idx(SB.move(s)), kC = idx(SB.turnL(phi));
    const blk = q => ({ q, t: 'b', opts: ins });
    const d3b = SB.def('Motif 3', [], [SB.pd(), SB.repeat(2, [SB.move(s), blk('a'), blk('b'), blk('c')]), SB.pu()]);
    const p3b = SB.prog([SB.flag(), SB.call('Motif 3')], [d3b]), key3 = { a: kA, b: kB, c: kC }, p3 = scrFill(p3b, key3);
    const insFr = b => '« ' + (b.o === 'move' ? 'avancer de ' + b.a[0] + ' pas' : 'tourner ↺ de ' + b.a[0] + ' degrés') + ' »';
    /* Partie 2: the main script */
    const body = [SB.goto(X0, Y0), SB.clear(), SB.point(90), SB.set('n', SB.rand(1, Nn)),
      SB.ifelse(SB.eq(SB.v('n'), w), [SB.repeat(R, [SB.call('Motif 3'), SB.move(D)]), SB.say('Voici le dessin !')], [SB.say('Perdu !')])];
    const main = SB.prog([SB.flag()].concat(body), [d3]), mainFig = scrFig(SB.prog([SB.flag()].concat(body)));
    /* question 4: two possible captures and two impossible ones */
    const frieze = (dd, rr) => scrRunAll(SB.prog([SB.goto(X0, Y0), SB.clear(), SB.point(90), SB.repeat(rr, [SB.call('Motif 3'), SB.move(dd)])], [d3]));
    const none = scrRunAll(SB.prog([SB.goto(X0, Y0), SB.point(90)]));
    const win = { S: frieze(D, R), t: 'Voici le dessin !', ok: true, ru: 'спрайт нарисовал ' + R + ' ' + pePl(R, 'ромб', 'ромба', 'ромбов') + ' с промежутками и сказал «Voici le dessin !» — так бывает, когда n = ' + w },
      lose = { S: none, t: 'Perdu !', ok: true, ru: 'рисунка нет, спрайт стоит в начальной точке и говорит «Perdu !» — так бывает, когда n ≠ ' + w };
    const bad = r.sh([
      { S: frieze(s, R), t: 'Voici le dessin !', ru: 'ромбы стоят вплотную, а после каждого ромба спрайт проходит ' + D + ' шагов, хотя ромб занимает по низу только ' + s + ': между ромбами должны быть промежутки' },
      { S: frieze(D, R - 2), t: 'Voici le dessin !', ru: 'ромбов только ' + (R - 2) + ', а цикл повторяется ' + R + ' ' + pePl(R, 'раз', 'раза', 'раз') },
      { S: frieze(D, R), t: 'Perdu !', ru: '«Perdu !» спрайт говорит только в ветке «sinon», а там он ничего не рисует' },
      { S: none, t: 'Voici le dessin !', ru: '«Voici le dessin !» спрайт говорит только после того, как нарисовал ' + R + ' ' + pePl(R, 'ромб', 'ромба', 'ромбов') + ', а здесь рисунка нет' }]).slice(0, 2);
    const caps = r.sh([win, lose].concat(bad)), cw = caps.indexOf(win) + 1, cl = caps.indexOf(lose) + 1, okP = [cw, cl].sort((a, b) => a - b);
    const capL = p => L('Les captures n° ' + p[0] + ' et n° ' + p[1] + '.', 'Снимки № ' + p[0] + ' и № ' + p[1] + '.');
    const others = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]].filter(p => p.join() !== okP.join());
    /* questions 6–7: M runs, k times «Voici le dessin !»: k/M is not 1/Nn, but not far from it (1 to 2.2 standard deviations, as by chance) */
    const M = r.pick([50, 100, 200, 250]), sd = Math.sqrt(M * (1 / Nn) * (1 - 1 / Nn)), ks = [];
    for (let k = 1; k < M; k++) { const e = Math.abs(k - M / Nn) / sd; if (e >= 1 && e <= 2.2 && Math.abs(k / M - 1 / Nn) >= 0.02) ks.push(k); }
    const k = r.pick(ks), fr = fx(k / M);
    const runs = tbl([['Message du lutin', '« Voici le dessin ! »', '« Perdu ! »'], ['Effectif', String(k), String(M - k)]].map(row => row.map(peTy)), 'side');
    const ctx = L('Un élève utilise un logiciel de programmation. Il crée trois blocs qui font tracer des motifs au lutin : « Motif 1 », « Motif 2 » et « Motif 3 ».',
      'Ученик пишет программу. Он создаёт три блока, которые заставляют спрайт рисовать узоры: «Motif 1», «Motif 2» и «Motif 3».');
    return { ctx, qs: [
      { q: L('Partie 1. Voici les blocs « Motif 1 » et « Motif 2 ». Chacun permet d\'obtenir un des dessins A, B, C et D ci-dessous. Associer chaque bloc à son dessin.',
          'Часть 1. Вот блоки «Motif 1» и «Motif 2». Каждый рисует один из рисунков A, B, C, D ниже. Сопоставь каждому блоку его рисунок.'),
        fig: scrFig(SB.prog([], [d1, d2])) + scrDrawings(draws, { ch: 112 }), run: demo,
        ans: MQ(r, [pair(i1, i2)].concat(wrongP.map(p => pair(p[0], p[1]))), 0), sol: [
          'В цикле «répéter … fois» спрайт проходит сторону («avancer de ' + s + ' pas») и поворачивает к следующей: сколько повторений — столько сторон. Поворот — внешний угол многоугольника: за все повторения спрайт делает полный оборот, 360°.',
          'Motif 1: ' + n1 + ' ' + pePl(n1, 'повторение', 'повторения', 'повторений') + ', поворот ' + (360 / n1) + '° (' + n1 + ' × ' + (360 / n1) + '° = 360°) — ' + PE_POLY[n1][1] + ', рисунок ' + Lt(i1) + '.',
          'Motif 2: ' + n2 + ' ' + pePl(n2, 'повторение', 'повторения', 'повторений') + ', поворот ' + (360 / n2) + '° (' + n2 + ' × ' + (360 / n2) + '° = 360°) — ' + PE_POLY[n2][1] + ', рисунок ' + Lt(i2) + '.'],
        redac: ['Le bloc « Motif 1 » répète ' + n1 + ' fois « avancer de ' + s + ' pas » et « tourner ↺ de ' + (360 / n1) + ' degrés » : le lutin trace ' + PE_POLY[n1][0] + '. C\'est le dessin ' + Lt(i1) + '.',
          'Le bloc « Motif 2 » répète ' + n2 + ' fois ces instructions avec un angle de ' + (360 / n2) + ' degrés : le lutin trace ' + PE_POLY[n2][0] + '. C\'est le dessin ' + Lt(i2) + '.'] },
      { q: L('Le bloc « Motif 3 » doit tracer le losange ci-dessous : le lutin part du point « Départ », orienté vers la droite. Trois instructions de ce bloc ont été effacées (①, ② et ③) : ce sont les instructions A, B et C proposées sous le bloc, et chacune ne doit être utilisée qu\'une seule fois. Compléter le bloc.',
          'Блок «Motif 3» должен рисовать ромб ниже: спрайт начинает в точке «Départ» и смотрит вправо. Три команды блока стёрты (①, ② и ③) — это команды A, B и C под блоком, каждая используется один раз. Дополни блок.'),
        fig: peLosange(s, phi), ans: SCRF(p3b, key3, { what: ['draw'] }), run: p3, sol: [
          'В вершине спрайт поворачивает не на угол ромба, а на внешний угол: 180° минус угол ромба при этой вершине.',
          'После «avancer de ' + s + ' pas» спрайт в правой нижней вершине, где угол ромба ' + phi + '°. Чтобы пойти вдоль правой стороны, он поворачивает влево на 180° − ' + phi + '° = ' + (180 - phi) + '°: ① — «tourner ↺ de ' + (180 - phi) + ' degrés» (' + Lt(kA) + ').',
          '② — «avancer de ' + s + ' pas» (' + Lt(kB) + '): правая сторона ромба. В верхней правой вершине угол ромба ' + (180 - phi) + '° (соседние углы ромба в сумме дают 180°), поворот 180° − ' + (180 - phi) + '° = ' + phi + '°: ③ — «tourner ↺ de ' + phi + ' degrés» (' + Lt(kC) + ').',
          'Цикл выполняется 2 раза — четыре стороны. Проверка: повороты ' + (180 - phi) + '° + ' + phi + '° + ' + (180 - phi) + '° + ' + phi + '° = 360°, спрайт вернулся в «Départ» и снова смотрит вправо. Если поменять повороты местами, ромб наклонится вправо, а угол ' + phi + '° окажется у точки «Départ».'],
        redac: ['À chaque sommet, le lutin tourne de 180° moins l\'angle du losange en ce sommet.',
          'Ligne ① : ' + insFr(ins[kA]) + ' (instruction ' + Lt(kA) + '), car $180-' + phi + '=' + (180 - phi) + '$. Ligne ② : ' + insFr(ins[kB]) + ' (instruction ' + Lt(kB) + '). Ligne ③ : ' + insFr(ins[kC]) + ' (instruction ' + Lt(kC) + '), car $180-' + (180 - phi) + '=' + phi + '$.'] },
      { q: L('Partie 2. Le script principal ci-dessous utilise le bloc « Motif 3 ». Rappels : « nombre aléatoire entre 1 et ' + Nn + ' » donne un nombre entier choisi au hasard parmi ' + list + '. « s\'orienter à 90 » oriente le lutin vers la droite. Quelles sont les coordonnées du point de départ du lutin ?',
          'Часть 2. Основной скрипт ниже использует блок «Motif 3». Напоминание: «nombre aléatoire entre 1 et ' + Nn + '» — случайное целое число из ' + list + '. «s\'orienter à 90» поворачивает спрайт вправо. Каковы координаты начальной точки спрайта?'),
        fig: mainFig, run: main, ans: multi(['$x$ =', N(X0)], ['$y$ =', N(Y0)]), sol: [
          'Строка «aller à x: ' + X0 + ' y: ' + Y0 + '» переносит спрайт в точку (' + nf(X0) + ' ; ' + nf(Y0) + '). Отсюда он начинает рисовать.',
          '«effacer tout» стирает прежний рисунок, «s\'orienter à 90» поворачивает спрайт вправо — ни то, ни другое его не сдвигает.'],
        redac: ['L\'instruction « aller à x: ' + X0 + ' y: ' + Y0 + ' » place le lutin au point de coordonnées (' + nf(X0) + ' ; ' + nf(Y0) + ') ; les deux instructions suivantes ne le déplacent pas.',
          'Le point de départ du lutin a pour coordonnées (' + nf(X0) + ' ; ' + nf(Y0) + ').'] },
      { q: L('On clique sur le drapeau vert. Parmi les quatre captures d\'écran ci-dessous, seules deux sont possibles. Lesquelles ?',
          'Нажимают на зелёный флажок. Из четырёх снимков экрана ниже возможны только два. Какие?'),
        fig: peCaps(caps, Y0), run: main, ans: MQ(r, [capL(okP)].concat(r.sh(others).slice(0, 3).map(capL)), 0), sol: [
          'Если случайное число n равно ' + w + ', спрайт ' + R + ' ' + pePl(R, 'раз', 'раза', 'раз') + ' рисует ромб и проходит ' + D + ' шагов вправо, затем говорит «Voici le dessin !». Иначе он ничего не рисует (рисунок стёрт командой «effacer tout») и говорит «Perdu !».']
          .concat(caps.map((c, i) => 'Снимок № ' + (i + 1) + ' ' + (c.ok ? 'возможен' : 'невозможен') + ': ' + c.ru + '.')),
        redac: ['Si le nombre n est égal à ' + w + ', le lutin trace ' + R + ' losanges espacés, puis il dit « Voici le dessin ! » : c\'est la capture n° ' + cw + '.',
          'Sinon, il ne trace rien et il dit « Perdu ! » : c\'est la capture n° ' + cl + '.',
          'Les captures possibles sont les captures n° ' + okP[0] + ' et n° ' + okP[1] + '.'] },
      { q: L('On clique sur le drapeau vert. Quelle est la probabilité que le lutin dise « Voici le dessin ! » ? Donner le résultat sous la forme d\'une fraction irréductible.',
          'Нажимают на зелёный флажок. Какова вероятность, что спрайт скажет «Voici le dessin !»? Запиши ответ несократимой дробью.'),
        ans: FRA(F(1, Nn)), run: main, sol: [
          'Число n выбирается случайно из ' + Nn + ' чисел (' + list + '), все они равновозможны.',
          ['Спрайт говорит «Voici le dessin !» только при n = ' + w + ' — это 1 исход из ' + Nn + '. Вероятность:', 'P=1/' + Nn]],
        redac: ['Le nombre n est choisi au hasard parmi ' + Nn + ' nombres entiers : les ' + Nn + ' issues sont équiprobables.',
          'Le lutin dit « Voici le dessin ! » seulement si n = ' + w + ' : la probabilité est $1/' + Nn + '$.'] },
      { q: L('On lance le programme ' + M + ' fois. Les résultats sont donnés dans le tableau ci-dessous. Calculer la fréquence d\'apparition du message « Voici le dessin ! ». Donner le résultat sous forme décimale.',
          'Программу запускают ' + M + ' раз. Результаты — в таблице ниже. Найди частоту появления сообщения «Voici le dessin !». Запиши ответ десятичной дробью.'),
        fig: runs, ans: N(fr, { dec: true }), sol: [
          'Частота («fréquence») — сколько раз событие произошло, делённое на общее число опытов.',
          ['Сообщение появилось ' + k + ' ' + pePl(k, 'раз', 'раза', 'раз') + ' из ' + M + ':', k + '/' + M + '=' + fr]],
        redac: ['$' + k + '/' + M + '=' + fr + '$ : la fréquence d\'apparition du message « Voici le dessin ! » est ' + nf(+fr) + '.'] },
      { q: L('Pourquoi cette fréquence est-elle différente de la probabilité trouvée à la question 5 ? Choisir la réponse correctement justifiée.',
          'Почему эта частота отличается от вероятности из вопроса 5? Выбери ответ с верным обоснованием.'),
        red: true, ans: MQ(r, [
          L('La fréquence est observée sur seulement ' + M + ' exécutions : elle change d\'une série d\'exécutions à l\'autre. Quand le nombre d\'exécutions devient très grand, la fréquence se rapproche de la probabilité $1/' + Nn + '$.',
            'Частота получена всего по ' + M + ' запускам: от серии к серии она меняется. Когда запусков становится очень много, частота приближается к вероятности $1/' + Nn + '$.'),
          L('Le programme ne fonctionne pas : avec un nombre choisi au hasard, on devrait obtenir exactement la fréquence $1/' + Nn + '$.',
            'Программа работает неправильно: при случайном выборе числа частота должна быть ровно $1/' + Nn + '$.'),
          L('La probabilité trouvée à la question 5 est fausse : la vraie probabilité est ' + nf(+fr) + '.',
            'Вероятность из вопроса 5 неверна: на самом деле она равна ' + nf(+fr) + '.'),
          L('Une fréquence et une probabilité ne peuvent jamais être égales.', 'Частота и вероятность никогда не бывают равны.')], 0),
        sol: [
          'Вероятность $1/' + Nn + '$ — это то, что «должно» получаться в среднем. Частота — то, что получилось в конкретной серии из ' + M + ' запусков; из-за случайности она почти всегда немного отличается.',
          'Чем больше запусков, тем ближе частота к вероятности. Поэтому ни программа, ни расчёт вероятности не ошибочны, а частота вполне может случайно совпасть с вероятностью.'],
        redac: ['La fréquence est calculée sur un nombre limité d\'exécutions (' + M + ') : elle varie d\'une série à l\'autre.',
          'Si on lançait le programme un très grand nombre de fois, la fréquence se rapprocherait de la probabilité $1/' + Nn + '$.'] }] };
  } });

/* =====================================================================================================
   p2.frises : blocs « initialisation », « carré » et « rectangle » à compléter, échelle, quelle frise, script à compléter
   ===================================================================================================== */
peProb({ id: 'p2.frises', ch: 'al', lvl: 2, pts: 3,
  ru: 'Scratch: фризы из квадратов и прямоугольников', fr: 'Des frises de carrés et de rectangles',
  src: 'Asie 2023 · exercice 4',
  gen(r) {
    /* squares of side c, rectangles Lr × c (Lr = 2c or 3c), n of each in the frieze; the lutin starts at the top left corner (x0 ; y0),
       looks to the right and turns to the right, so the figures hang under the line y = y0 */
    let c, Lr, n; do { c = r.pick([30, 40, 50]); Lr = c * r.pick([2, 3]); n = r.pick([2, 3]); } while (n * (c + Lr) > 450 || (c === 50 && Lr === 100 && n === 3));
    const x0 = 10 * r.ri(-23, Math.min(-10, Math.floor((230 - n * (c + Lr)) / 10))), y0 = r.pick([-20, 0, 20, 40, 60, 80]), k = r.pick([10, 20]);
    const init = SB.def('initialisation', [], [SB.clear(), SB.goto(x0, y0), SB.point(90)]);
    const carre = SB.def('carré', [], [SB.pd(), SB.repeat(4, [SB.move(c), SB.turnR(90)])]);
    const rect = SB.def('rectangle', [], [SB.pd(), SB.repeat(2, [SB.move(Lr), SB.turnR(90), SB.move(c), SB.turnR(90)])]);
    const rectB = SB.def('rectangle', [], [SB.pd(), SB.repeat(2, [SB.move(SB.q('a')), SB.turnR(SB.q('b')), SB.move(SB.q('c')), SB.turnR(90)])]);
    const defs = [init, carre, rect], C = () => [SB.call('carré'), SB.move(c)], R = () => [SB.call('rectangle'), SB.move(Lr)];
    const head = () => [SB.flag(), SB.call('initialisation')];
    /* the four friezes: alternating (a square first or a rectangle first), grouped (the squares first or the rectangles first) */
    const scripts = [head().concat([SB.repeat(n, C().concat(R()))]), head().concat([SB.repeat(n, R().concat(C()))]),
      head().concat([SB.repeat(n, C()), SB.repeat(n, R())]), head().concat([SB.repeat(n, R()), SB.repeat(n, C())])];
    const ai = r.ri(0, 1), gi = 2 + r.ri(0, 1), order = r.sh([0, 1, 2, 3]), Lt = i => 'ABCD'[order.indexOf(i)];
    const draws = order.map(i => scrRunAll(SB.prog(scripts[i], defs)));
    const sq1 = ai === 0, gsq = gi === 2;
    const nsq = n + ' ' + pePl(n, 'квадрат', 'квадрата', 'квадратов'), nre = n + ' ' + pePl(n, 'прямоугольник', 'прямоугольника', 'прямоугольников');
    /* question 5: the grouped frieze, the numbers of the script are to find */
    const skel = SB.prog(head().concat([SB.repeat(SB.q('a'), [SB.call(gsq ? 'carré' : 'rectangle'), SB.move(SB.q('b'))]), SB.repeat(SB.q('c'), [SB.call(gsq ? 'rectangle' : 'carré'), SB.move(SB.q('d'))])]));
    const b1 = gsq ? c : Lr, b2 = gsq ? Lr : c;
    const pRect = SB.prog([SB.flag(), SB.call('rectangle')], [rectB]), keyR = { a: Lr, b: 90, c: c };
    const ctx = L('Une élève veut dessiner des frises formées de carrés et de rectangles avec un logiciel de programmation. Elle commence par créer les blocs « initialisation » et « carré » ci-dessous. L\'instruction « s\'orienter à 90 » signifie que le lutin est tourné vers la droite.',
      'Ученица хочет рисовать фризы — полосы из квадратов и прямоугольников. Сначала она создаёт блоки «initialisation» и «carré» (ниже). Команда «s\'orienter à 90» значит, что спрайт смотрит вправо.');
    return { ctx, fig: scrFig(SB.prog([], [init, carre])), qs: [
      { q: L('Quelles sont les coordonnées du lutin après l\'exécution du bloc « initialisation » ?', 'Каковы координаты спрайта после выполнения блока «initialisation»?'),
        ans: multi(['$x$ =', N(x0)], ['$y$ =', N(y0)]), run: SB.prog(head(), [init]), sol: [
          '«effacer tout» стирает рисунок, «aller à x: ' + x0 + ' y: ' + y0 + '» переносит спрайт в точку (' + nf(x0) + ' ; ' + nf(y0) + '), «s\'orienter à 90» поворачивает его вправо, не сдвигая.',
          'После блока спрайт в точке (' + nf(x0) + ' ; ' + nf(y0) + ').'],
        redac: ['L\'instruction « aller à x: ' + x0 + ' y: ' + y0 + ' » place le lutin au point de coordonnées (' + nf(x0) + ' ; ' + nf(y0) + ') ; les instructions « effacer tout » et « s\'orienter à 90 » ne le déplacent pas.',
          'Après l\'exécution du bloc « initialisation », le lutin est au point de coordonnées (' + nf(x0) + ' ; ' + nf(y0) + ').'] },
      { q: L('Elle veut que le bloc « rectangle » ci-dessous trace le rectangle de la figure, de ' + Lr + ' pas sur ' + c + ' pas : le lutin part du coin « Départ », orienté vers la droite, et tourne vers la droite à chaque coin. Par quels nombres faut-il remplacer ①, ② et ③ ?',
          'Она хочет, чтобы блок «rectangle» (ниже) рисовал прямоугольник с рисунка, ' + Lr + ' на ' + c + ' шагов: спрайт начинает в углу «Départ», смотрит вправо и в каждом углу поворачивает направо. Какие числа поставить вместо ①, ② и ③?'),
        fig: peRectFig(Lr, c), ans: SCRF(pRect, keyR, { what: ['draw'] }), run: scrFill(pRect, keyR), sol: [
          'В цикле «répéter 2 fois» спрайт рисует две соседние стороны и дважды поворачивает; два повтора — четыре стороны.',
          'Сначала он идёт вправо вдоль верхней стороны: ① = ' + Lr + '. В углу поворачивает направо на 90°, потому что у прямоугольника все углы прямые: ② = 90.',
          'Затем он идёт вниз вдоль короткой стороны: ③ = ' + c + ', и снова поворачивает на 90° — теперь смотрит влево. Второй повтор рисует нижнюю и левую стороны, и спрайт возвращается в «Départ», глядя вправо.',
          'Если поменять ' + Lr + ' и ' + c + ' местами, прямоугольник встанет «на попа»: ' + c + ' шагов по горизонтали и ' + Lr + ' по вертикали.'],
        redac: ['Le lutin trace d\'abord le côté horizontal de ' + Lr + ' pas, puis il tourne de 90° vers la droite, car un rectangle a quatre angles droits. Il trace ensuite le côté de ' + c + ' pas et tourne encore de 90°. En répétant cela 2 fois, il trace les quatre côtés.',
          '① : ' + Lr + ' ; ② : 90 ; ③ : ' + c + '.'] },
      { q: L('On prend 1 cm pour ' + k + ' pas. Quelles sont les dimensions, en cm, du rectangle tracé par le bloc « rectangle » ?',
          'Масштаб: 1 см — ' + k + ' шагов. Каковы размеры этого прямоугольника в сантиметрах?'),
        ans: multi(['Longueur :', N(fx(Lr / k), { unit: 'cm' })], ['Largeur :', N(fx(c / k), { unit: 'cm' })]), sol: [
          ['Каждые ' + k + ' шагов — 1 см. Длина — ' + Lr + ' шагов:', Lr + '/' + k + '=' + fx(Lr / k)],
          ['Ширина — ' + c + ' шагов:', c + '/' + k + '=' + fx(c / k)]],
        redac: ['Longueur : $' + Lr + '/' + k + '=' + fx(Lr / k) + '$ cm. Largeur : $' + c + '/' + k + '=' + fx(c / k) + '$ cm.',
          'Le rectangle mesure ' + nf(Lr / k) + ' cm sur ' + nf(c / k) + ' cm.'] },
      { q: L('Elle écrit le script ci-dessous, qui utilise les trois blocs. Quelle frise obtient-elle quand on clique sur le drapeau vert ? Sur chaque frise, le point indique la position de départ du lutin.',
          'Она пишет скрипт ниже, с тремя блоками. Какой фриз получится, если нажать на зелёный флажок? На каждом фризе точка — начальное положение спрайта.'),
        fig: scrFig(SB.prog(scripts[ai])) + scrDrawings(draws, { cols: 1, ch: 72, start: [x0, y0] }), run: SB.prog(scripts[ai], defs),
        ans: MQF(['A', 'B', 'C', 'D'].map(t => L('Frise ' + t, 'Фриз ' + t)), order.indexOf(ai)), sol: [
          'Блоки «carré» и «rectangle» начинают рисовать в левом верхнем углу фигуры и заканчивают там же, глядя вправо. Поэтому после квадрата скрипт проходит ' + c + ' шагов, а после прямоугольника — ' + Lr + ': спрайт оказывается в правом верхнем углу фигуры, и следующая фигура встаёт вплотную справа.',
          'В цикле — ' + (sq1 ? 'квадрат, потом прямоугольник' : 'прямоугольник, потом квадрат') + ', и так ' + n + ' раза: фигуры чередуются, первым идёт ' + (sq1 ? 'квадрат' : 'прямоугольник') + '. Это фриз ' + Lt(ai) + '.',
          'Перо всё время опущено, но «avancer» идёт по верхней стороне уже нарисованной фигуры, поэтому лишних линий нет.'],
        redac: ['Dans la boucle, le lutin trace ' + (sq1 ? 'un carré, puis un rectangle' : 'un rectangle, puis un carré') + ' ; après chaque figure, il avance de sa longueur et se retrouve au coin supérieur droit de cette figure.',
          'Il répète cela ' + n + ' fois : les carrés et les rectangles alternent, en commençant par ' + (sq1 ? 'un carré' : 'un rectangle') + '. Elle obtient la frise ' + Lt(ai) + '.'] },
      { q: L('Elle veut maintenant obtenir la frise ' + Lt(gi) + '. Compléter le script ci-dessous : par quels nombres faut-il remplacer ①, ②, ③ et ④ ?',
          'Теперь она хочет получить фриз ' + Lt(gi) + '. Дополни скрипт ниже: какие числа поставить вместо ①, ②, ③ и ④?'),
        fig: scrFig(skel, { blankLab: scrBlankLab(skel) }), run: SB.prog(scripts[gi], defs),
        ans: multi(['① =', N(n)], ['② =', N(b1)], ['③ =', N(n)], ['④ =', N(b2)]), sol: [
          'Во фризе ' + Lt(gi) + ' сначала ' + (gsq ? nsq : nre) + ' подряд, потом ' + (gsq ? nre : nsq) + '.',
          'Первый цикл рисует ' + (gsq ? 'квадраты' : 'прямоугольники') + ': ① = ' + n + '. После каждой фигуры спрайт проходит её длину, чтобы следующая встала вплотную: ② = ' + b1 + '.',
          'Второй цикл рисует ' + (gsq ? 'прямоугольники' : 'квадраты') + ': ③ = ' + n + ', ④ = ' + b2 + '. После первого цикла спрайт уже стоит в правом верхнем углу последней фигуры — там и начинается вторая группа.'],
        redac: ['La frise ' + Lt(gi) + ' est formée de ' + n + ' ' + (gsq ? 'carrés' : 'rectangles') + ', puis de ' + n + ' ' + (gsq ? 'rectangles' : 'carrés') + ' ; après chaque figure, le lutin avance de la longueur de cette figure.',
          '① : ' + n + ' ; ② : ' + b1 + ' ; ③ : ' + n + ' ; ④ : ' + b2 + '.'] }] };
  } });

/* =====================================================================================================
   p2.programme-magique : programme de calcul « magique » (preuve par le calcul littéral), programme Scratch, équation, ligne à ajouter
   ===================================================================================================== */
const PE_MUL = { 2: ['le double', 'вдвое больше'], 3: ['le triple', 'втрое больше'], 4: ['le quadruple', 'вчетверо больше'] };
peProb({ id: 'p2.programme-magique', ch: 'al', lvl: 2, pts: 4,
  ru: '«Волшебные» программы вычислений', fr: 'Des programmes de calcul « magiques »',
  src: 'Métropole 2025 · exercice 4',
  gen(r) {
    /* Partie A: x → (x − a)·m + a·m = m·x. Partie B (Scratch): x → (x·p + q)·u = A·x + B, then the line 6 subtracts B */
    let m, a; do { m = r.pick([2, 3, 4]); a = r.ri(2, 9); } while (m === 2 && a === 4);
    const am = a * m, x1 = -r.ri(2, 9), d1 = x1 - a, d2 = d1 * m, res = d2 + am;
    let p, q, u, A, B, xs = []; do {
      p = r.ri(2, 6); q = r.ri(2, 12); u = r.ri(2, 6); A = p * u; B = q * u;
      xs = []; for (let t = 5; t <= 600; t += 5) if (t % 100 && (A * t) % 100 === 0) xs.push(t / 100);
    } while ((p === 4 && q === 10 && u === 5) || A > 30 || !xs.length);
    const x2 = r.pick(xs), T = Math.round(A * x2 + B), [P1, P2] = pePeople(r, 2), mag = PE_MUL[m];
    const zoe = tbl([['Programme ' + peDe(P1)], ['Choisir un nombre'], ['Soustraire ' + a], ['Multiplier par ' + m], ['Ajouter ' + am]]);
    const lines = [SB.flag(), SB.ask('Choisir un nombre'), SB.set('résultat', SB.mul(SB.ans(), p)), SB.set('résultat', SB.add(SB.v('résultat'), q)), SB.set('résultat', SB.mul(SB.v('résultat'), u))];
    const fred = SB.prog(lines.concat([SB.say(SB.v('résultat'))]));
    const fred6 = SB.prog(lines.concat([SB.set('résultat', SB.sub(SB.v('résultat'), SB.q('a'))), SB.say(SB.v('résultat'))]));
    const ex = lin(A, B), px = cf(p, 'x'), proof = '(x-' + a + ')*' + m + '+' + am + '=' + m + 'x-' + am + '+' + am + '=' + m + 'x';
    const ctx = L('Au club de mathématiques du collège, les élèves inventent des programmes de calcul plus ou moins « magiques ».',
      'В математическом кружке коллежа ученики придумывают программы вычислений — более или менее «волшебные».');
    return { ctx, qs: [
      { q: L('Partie A. Voici le programme de calcul ' + peDe(P1) + '. Quel résultat obtient-on avec ce programme si on choisit ' + nf(x1) + ' comme nombre de départ ?',
          'Часть A. Вот программа вычислений ' + P1.n + '. Какой результат она даёт, если выбрать число ' + nf(x1) + '?'),
        fig: zoe, ans: N(res), sol: [
          ['Вычитаем ' + a + ':', np(x1) + '-' + a + '=' + d1],
          ['Умножаем на ' + m + ':', np(d1) + '*' + m + '=' + d2],
          ['Прибавляем ' + am + ':', np(d2) + '+' + am + '=' + res]],
        redac: [peEqs(np(x1) + '-' + a + '=' + d1 + ';' + np(d1) + '*' + m + '=' + d2 + ';' + np(d2) + '+' + am + '=' + res) + '.',
          'En choisissant ' + nf(x1) + ', on obtient ' + nf(res) + '.'] },
      { q: L(P1.n + ' affirme que son programme est « magique » : quel que soit le nombre choisi, le résultat est toujours ' + mag[0] + ' du nombre de départ. A-t-' + peG(P1, 'il', 'elle') + ' raison ? Choisir la réponse correctement justifiée.',
          P1.n + ' утверждает, что программа «волшебная»: какое число ни выбери, результат всегда ' + mag[1] + ' исходного числа. Прав' + peG(P1, '', 'а') + ' ли ' + peG(P1, 'он', 'она') + '? Выбери ответ с верным обоснованием.'),
        red: true, ans: MQ(r, [
          L('Oui. Si on appelle $x$ le nombre de départ, on obtient $' + proof + '$ : le résultat est toujours ' + mag[0] + ' du nombre de départ.',
            'Да. Если обозначить исходное число $x$, получится $' + proof + '$ — результат всегда ' + mag[1] + ' исходного числа.'),
          L('Oui, car avec ' + nf(x1) + ' on obtient ' + nf(res) + ', et ' + nf(res) + ' est bien ' + mag[0] + ' de ' + nf(x1) + '.',
            'Да, потому что из ' + nf(x1) + ' получается ' + nf(res) + ', а это ровно ' + mag[1] + ' числа ' + nf(x1) + '.'),
          L('Non : on obtient $(x-' + a + ')*' + m + '+' + am + '=' + m + 'x-' + a + '+' + am + '$ et ce n\'est pas égal à $' + m + 'x$.',
            'Нет: получается $(x-' + a + ')*' + m + '+' + am + '=' + m + 'x-' + a + '+' + am + '$ — а это не $' + m + 'x$.'),
          L('On ne peut pas le savoir : il faudrait essayer tous les nombres un par un.', 'Это невозможно узнать: пришлось бы проверить все числа по одному.')], 0),
        sol: [
          'Один пример (как в вопросе 1) ничего не доказывает: утверждение — про любое число. Поэтому обозначаем исходное число буквой $x$ и считаем с буквой.',
          ['Умножаем на ' + m + ' оба слагаемых скобки — и $x$, и ' + a + ':', proof],
          'Результат равен $' + m + 'x$ при любом $x$: программа действительно «волшебная». В ответе «Non» ошибка: на ' + m + ' умножили только $x$, а ' + a + ' — нет.'],
        redac: ['On appelle $x$ le nombre de départ ; on obtient $' + proof + '$ pour tout nombre $x$.',
          'Le résultat est toujours ' + mag[0] + ' du nombre de départ : ' + P1.n + ' a raison.'] },
      { q: L('Partie B. ' + P2.n + ' écrit son programme de calcul avec un logiciel de programmation (ci-dessous). On appelle $x$ le nombre choisi au départ. Exprimer en fonction de $x$ le résultat dit par le lutin. Donner l\'expression développée et réduite.',
          'Часть B. ' + P2.n + ' пишет свою программу вычислений в Scratch (ниже). Обозначим выбранное число $x$. Запиши через $x$ результат, который называет спрайт. Раскрой скобки и приведи подобные.'),
        fig: scrFig(fred, { num: true }), run: fred, ans: XP(ex, { forms: ['expanded'] }), sol: [
          'Строка 2 спрашивает число и кладёт его в «réponse» — это и есть $x$.',
          ['Строка 3: résultat = x × ' + p + ':', 'x*' + p + '=' + px],
          ['Строка 4: прибавляем ' + q + ':', px + '+' + q],
          ['Строка 5: умножаем на ' + u + ' — раскрываем скобки:', '(' + px + '+' + q + ')*' + u + '=' + ex]],
        redac: ['Ligne 3 : résultat $=x*' + p + '=' + px + '$. Ligne 4 : résultat $=' + px + '+' + q + '$.',
          'Ligne 5 : résultat $=(' + px + '+' + q + ')*' + u + '=' + ex + '$ ; le lutin dit donc $' + ex + '$.'] },
      { q: L('Quel nombre faut-il choisir au départ pour que le lutin dise ' + T + ' ?', 'Какое число нужно выбрать, чтобы спрайт сказал ' + T + '?'),
        ans: N(fx(x2)), run: fred, sol: [
          ['По вопросу 3 спрайт говорит $' + ex + '$. Решаем уравнение:', ex + '=' + T],
          ['Вычитаем ' + B + ' из обеих частей:', A + 'x=' + (T - B)],
          ['Делим на ' + A + ':', 'x=' + (T - B) + '/' + A + '=' + fx(x2)],
          'Проверка: $' + A + '*' + fx(x2) + '+' + B + '=' + T + '$.'],
        redac: ['On résout l\'équation $' + ex + '=' + T + '$ : $' + A + 'x=' + T + '-' + B + '=' + (T - B) + '$, donc $x=' + (T - B) + '/' + A + '=' + fx(x2) + '$.',
          'Il faut choisir ' + nf(x2) + ' au départ.'] },
      { q: L(P2.n + ' veut que le résultat soit toujours ' + A + ' fois plus grand que le nombre de départ. Pour cela, ' + peG(P2, 'il', 'elle') + ' ajoute une ligne 6 à son programme (ci-dessous). Compléter cette ligne.',
          P2.n + ' хочет, чтобы результат всегда был в ' + A + ' ' + pePl(A, 'раз', 'раза', 'раз') + ' больше исходного числа. Для этого ' + peG(P2, 'он добавляет', 'она добавляет') + ' в программу строку 6 (ниже). Дополни эту строку.'),
        ans: SCRF(fred6, { a: B }, { what: ['say'], tests: [{ inputs: [3] }, { inputs: [-2] }, { inputs: [0.5] }], num: true }), run: scrFill(fred6, { a: B }), sol: [
          'После строки 5 в переменной «résultat» — $' + ex + '$ (вопрос 3).',
          'Чтобы осталось $' + A + 'x$, нужно вычесть ' + B + ': $' + ex + '-' + B + '=' + A + 'x$. В пропуск ① — число ' + B + '.',
          'Проверка: если выбрать 3, спрайт скажет ' + (3 * A) + ', а это ' + A + ' × 3.'],
        redac: ['Après la ligne 5, la variable résultat contient $' + ex + '$ ; pour obtenir $' + A + 'x$, il faut soustraire ' + B + '.',
          'Ligne 6 : « mettre résultat à ((résultat) - (' + B + ')) ».'] }] };
  } });
