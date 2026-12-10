/* The French–Russian dictionary of terms: the screen «Словарик FR → RU» in «Программа».
   Taken out of the app on the owner's decision of 10.12.2026 (the tap translation of words and «Мои слова» stay).
   Kept for reference. Files whose name starts with «_» are not built and not tested. */

/* 00-base.js */
gloss('une fraction irréductible', 'несократимая дробь', 'числитель и знаменатель не имеют общих делителей, кроме 1');
gloss('le numérateur', 'числитель');
gloss('le dénominateur', 'знаменатель');
gloss('la moyenne', 'среднее значение', 'сумма значений, делённая на их количество');
gloss('la médiane', 'медиана', 'значение посередине упорядоченного ряда');
gloss('l\'étendue', 'размах', 'наибольшее значение минус наименьшее');

/* cl-fn.js */
gloss('réduire une expression', 'привести подобные слагаемые', 'собрать вместе слагаемые с одинаковой буквенной частью: 3x + 2x = 5x');
gloss('développer', 'раскрыть скобки', 'превратить произведение в сумму: 3(x + 2) = 3x + 6');
gloss('factoriser', 'разложить на множители', 'превратить сумму в произведение: 3x + 6 = 3(x + 2)');
gloss('une expression littérale', 'буквенное выражение');
gloss('un facteur commun', 'общий множитель');
gloss('une identité remarquable', 'формула сокращённого умножения', '(a + b)(a − b) = a² − b² и другие');
gloss('une équation', 'уравнение');
gloss('une solution d\'une équation', 'решение (корень) уравнения', 'число, при подстановке которого равенство верно');
gloss('résoudre une équation', 'решить уравнение', 'найти все его решения');
gloss('les membres d\'une équation', 'части уравнения', 'левая и правая части от знака =');
gloss('une équation produit', 'уравнение вида «произведение равно нулю»', 'например (x − 3)(x + 5) = 0');
gloss('un programme de calcul', 'программа вычислений', 'цепочка действий с выбранным числом');
gloss('le nombre de départ', 'исходное (выбранное) число');
gloss('le successeur, le prédécesseur', 'следующее и предыдущее целое число', 'для n это n + 1 и n − 1');
gloss('quel que soit', 'при любом, каким бы ни был', 'quel que soit le nombre choisi — какое бы число ни выбрали');
gloss('une fonction', 'функция');
gloss('l\'image d\'un nombre', 'образ числа', 'f(3) = 7: 7 — образ числа 3');
gloss('un antécédent', 'прообраз', 'f(3) = 7: 3 — прообраз числа 7');
gloss('la représentation graphique', 'график функции', 'то же, что la courbe représentative');
gloss('graphiquement', 'по графику', 'déterminer graphiquement — найти по рисунку');
gloss('un tableau de valeurs', 'таблица значений функции');
gloss('une fonction linéaire', 'функция f(x) = ax — прямая пропорциональность', 'не русская «линейная функция»: та, ax + b, во Франции называется «fonction affine»');
gloss('une fonction affine', 'аффинная функция f(x) = ax + b', 'в российских учебниках её называют линейной');
gloss('le coefficient directeur', 'угловой коэффициент', 'число a в f(x) = ax + b');
gloss('l\'ordonnée à l\'origine', 'свободный член b', 'ордината точки, где прямая пересекает ось ординат');

/* ge.js */
gloss('l\'hypoténuse', 'гипотенуза', 'сторона напротив прямого угла, самая длинная');
gloss('le côté adjacent', 'прилежащий катет', 'катет, который образует данный острый угол');
gloss('le côté opposé', 'противолежащий катет', 'катет напротив данного острого угла');
gloss('le cosinus', 'косинус', 'прилежащий катет / гипотенуза');
gloss('le sinus', 'синус', 'противолежащий катет / гипотенуза');
gloss('la tangente', 'тангенс', 'противолежащий катет / прилежащий катет');
gloss('rectangle en A', 'прямоугольный, прямой угол при вершине A');
gloss('isocèle', 'равнобедренный', 'две стороны равны');
gloss('équilatéral', 'равносторонний', 'все три стороны равны');
gloss('la réciproque', 'обратная теорема', 'из вывода теоремы получаем её условие');
gloss('les angles alternes-internes', 'накрест лежащие углы');
gloss('les angles correspondants', 'соответственные углы');
gloss('des points alignés', 'точки на одной прямой');
gloss('l\'inégalité triangulaire', 'неравенство треугольника', 'каждая сторона меньше суммы двух других');
gloss('la symétrie axiale', 'осевая симметрия', 'перегиб по прямой');
gloss('la symétrie centrale', 'центральная симметрия', 'пол-оборота вокруг точки');
gloss('la translation', 'параллельный перенос', 'сдвиг всех точек на один вектор');
gloss('la rotation', 'поворот');
gloss('l\'homothétie', 'гомотетия', 'увеличение или уменьшение относительно центра в k раз');
gloss('le patron', 'развёртка', 'плоская фигура, из которой складывают тело');
gloss('la section', 'сечение', 'фигура, полученная при разрезании тела плоскостью');
gloss('le pavé droit', 'прямоугольный параллелепипед');
gloss('la sphère, la boule', 'сфера, шар', 'сфера — поверхность, шар — тело внутри неё');
gloss('le losange', 'ромб', 'четырёхугольник с четырьмя равными сторонами');
gloss('l\'altitude', 'высота (третья координата)', 'в пространстве: (abscisse ; ordonnée ; altitude)');
gloss('la médiatrice', 'серединный перпендикуляр', 'прямая через середину отрезка, перпендикулярная ему');
gloss('le codage', 'отметки на чертеже', 'чёрточки на равных отрезках, квадратик прямого угла');
gloss('à main levée', 'от руки', 'рисунок без инструментов: верить можно только отметкам');
gloss('les angles opposés par le sommet', 'вертикальные углы', 'они равны');
gloss('les angles adjacents', 'прилежащие углы', 'общая вершина и общая сторона; по-русски «смежные» — это adjacents et supplémentaires');
gloss('les angles supplémentaires', 'углы, дающие в сумме 180°');
gloss('un angle aigu', 'острый угол', 'меньше 90°');
gloss('un angle obtus', 'тупой угол', 'между 90° и 180°');
gloss('des triangles semblables', 'подобные треугольники', 'углы попарно равны, стороны пропорциональны');
gloss('des triangles égaux', 'равные треугольники', 'их можно наложить друг на друга («superposables»)');
gloss('les côtés homologues', 'соответственные стороны', 'стороны двух подобных треугольников, лежащие напротив равных углов');

/* nc.js */
gloss('un nombre relatif', 'относительное число', 'число со знаком «+» или «−»: −4,7 ; 3');
gloss('l\'opposé', 'противоположное число', 'то же расстояние до нуля, другой знак: −5 и 5, в сумме 0');
gloss('l\'inverse', 'обратное число', 'произведение с числом равно 1: 2/3 и 3/2');
gloss('la somme', 'сумма', 'результат сложения');
gloss('la différence', 'разность', 'результат вычитания');
gloss('le produit', 'произведение', 'результат умножения');
gloss('le quotient', 'частное', 'результат деления');
gloss('les priorités opératoires', 'порядок действий', 'скобки, потом × и ÷, потом + и −');
gloss('la moitié, le tiers, le quart', 'половина, треть, четверть');
gloss('le dixième, le centième, le millième', 'десятая, сотая, тысячная', 'доли единицы и разряды после запятой');
gloss('l\'abscisse', 'абсцисса', 'число, которым отмечена точка на числовой прямой');
gloss('une droite graduée', 'числовая прямая с делениями', 'цена деления — разность двух подписанных чисел, делённая на число промежутков между ними');
gloss('l\'écriture décimale', 'десятичная запись', 'запись числа с запятой: 3/4 = 0,75');
gloss('le carré d\'un nombre', 'квадрат числа', '7² = 7 × 7 = 49 (не удвоение: 7 × 2 = 14)');
gloss('le double, le triple', 'удвоенное и утроенное число', 'n × 2 и n × 3');
gloss('l\'ordre croissant', 'порядок возрастания', 'от меньшего к большему; décroissant — от большего к меньшему');
gloss('une puissance', 'степень', '2⁵ — пятая степень числа 2');
gloss('l\'exposant', 'показатель степени', 'в 2⁵ это 5');
gloss('la notation scientifique', 'научная запись (стандартный вид числа)', 'a × 10ⁿ, где 1 ≤ a < 10');
gloss('la racine carrée', 'квадратный корень', '√49 = 7, потому что 7² = 49');
gloss('un carré parfait', 'полный квадрат', 'квадрат целого числа: 1, 4, 9, 16…');
gloss('un diviseur', 'делитель', '3 — делитель 12');
gloss('un multiple', 'кратное', '12 — кратное 3');
gloss('un nombre premier', 'простое число', 'ровно два делителя: 1 и само число');
gloss('la décomposition en produit de facteurs premiers', 'разложение на простые множители', '60 = 2² × 3 × 5');
gloss('la division euclidienne', 'деление с остатком', '145 = 12 × 12 + 1: частное 12, остаток 1');
gloss('le reste', 'остаток', 'при делении с остатком он меньше делителя');
gloss('l\'arrondi', 'округлённое значение', 'ближайшее число с нужной точностью');
gloss('la troncature', 'усечение', 'отбросить цифры после нужного разряда, не округляя');

/* p2-a.js */
gloss('le débit', 'расход (производительность насоса)', 'объём, проходящий за единицу времени, например м³ в час');
gloss('un forfait', 'фиксированная плата', 'одна сумма за всё, независимо от количества');
gloss('un abonnement', 'абонемент, подписка');
gloss('une remise', 'скидка');
gloss('le dénivelé', 'перепад высот');
gloss('la pente', 'уклон', 'перепад высот ÷ горизонтальная длина, часто в %');
gloss('un aller-retour', 'поездка туда и обратно');
gloss('étirer une formule', 'протянуть формулу (в таблице)', 'скопировать формулу в соседние ячейки; ссылки вроде A2 сдвигаются на A3, A4…');

/* p2-b.js */
gloss('un tronc de cône', 'усечённый конус', 'конус, у которого срезали верхушку плоскостью, параллельной основанию');
gloss('un angle plat', 'развёрнутый угол', 'угол 180°: его стороны лежат на одной прямой');
gloss('une gélule', 'капсула', 'цилиндр с полусферами на концах');
gloss('une barre de renfort', 'распорка', 'деталь, которая делает конструкцию прочнее');
gloss('le coût prévisionnel', 'плановая стоимость', 'расходы, которые ожидали заранее');
gloss('le coût réel', 'реальная стоимость', 'сколько на самом деле потратили');
gloss('prélever au hasard', 'отобрать наугад', 'например, взять для проверки случайные изделия');
gloss('bornes incluses', 'включая границы', '«entre 345 et 355, bornes incluses» — от 345 до 355, оба числа подходят');
gloss('une comptine', 'детская песенка, считалка');
gloss('une berceuse', 'колыбельная');

/* pp-gm.js */
gloss('la proportionnalité', 'пропорциональность', 'одна величина получается из другой умножением на одно и то же число');
gloss('le coefficient de proportionnalité', 'коэффициент пропорциональности', 'число, на которое умножают одну величину, чтобы получить другую');
gloss('un tableau de proportionnalité', 'таблица пропорциональности', 'все частные «нижнее ÷ верхнее» одинаковы');
gloss('la quatrième proportionnelle', 'четвёртое пропорциональное', 'неизвестное число в таблице пропорциональности 2 × 2');
gloss('le produit en croix', 'произведение «крест-накрест»', 'если a/b = c/d, то a × d = b × c');
gloss('le passage par l\'unité', 'переход через единицу', 'сначала находят значение для одной единицы, потом умножают');
gloss('un pourcentage', 'процент', 't % = t/100');
gloss('une augmentation, une hausse', 'повышение, рост');
gloss('une baisse, une diminution', 'снижение, уменьшение');
gloss('le coefficient multiplicateur', 'множитель изменения', '+20 % → × 1,2 ; −15 % → × 0,85');
gloss('un ratio', 'отношение (ratio)', 'ratio 2 : 3 — на 2 доли первого приходятся 3 доли второго');
gloss('une échelle', 'масштаб', 'échelle 1/100 : 1 см на плане — 100 см в реальности');
gloss('la vitesse moyenne', 'средняя скорость', 'расстояние ÷ время, например 40 km/h');
gloss('une durée', 'длительность, продолжительность');
gloss('un horaire', 'время по часам; расписание');
gloss('la contenance', 'вместимость', 'сколько жидкости помещается: в L, cL, mL');
gloss('le périmètre', 'периметр', 'длина границы фигуры');
gloss('l\'aire', 'площадь', 'измеряется в mm², cm², m²…');
gloss('un agrandissement, une réduction de rapport k', 'увеличение, уменьшение с коэффициентом k', 'длины × k, площади × k², объёмы × k³; в задачах о ценах «réduction» — скидка');
gloss('la masse volumique', 'плотность (вещества)', 'масса 1 см³ вещества, например 10,5 g/cm³ у серебра');
gloss('la consommation', 'расход (бензина, энергии)', 'например 6 L pour 100 km');
gloss('la densité de population', 'плотность населения', 'число жителей на 1 км²');
gloss('un kilowattheure (kWh)', 'киловатт-час', 'энергия: мощность 1 kW в течение 1 h');

/* tb.js */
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
