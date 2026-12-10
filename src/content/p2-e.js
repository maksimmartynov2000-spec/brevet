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
  return String(s).split(/(`[^`\n]*`|\$\$[^$]*\$\$|\$[^$]*\$)/).map((p, i) => i % 2 ? p : p.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ').replace(PE_TYU, '$1 ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1 ')).join('');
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
