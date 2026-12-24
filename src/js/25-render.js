/* ===================== MATH IN TEXT: $…$ and $$…$$ → KaTeX ===================== */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/* KaTeX is the slowest part of drawing a screen: the same formula is rendered once and remembered */
const KCACHE = new Map();
function K(tx, display) {
  const key = (display ? 'D' : 'I') + tx; const hit = KCACHE.get(key); if (hit != null) return hit;
  let h; try { h = katex.renderToString(tx, { throwOnError: false, displayMode: !!display, strict: false, trust: c => c.command === '\\htmlClass' }); } catch (e) { h = '<code>' + esc(tx) + '</code>'; }
  if (KCACHE.size > 4000) KCACHE.clear();
  KCACHE.set(key, h); return h;
}
const REL = { '≠': '\\ne ', '≤': '\\le ', '≥': '\\ge ', '<': '<', '>': '>', '→': '\\;\\to\\;', '=': '=', '⇔': '\\;\\Leftrightarrow\\;', '≈': '\\approx ', ';': ';\\;' };
/* formula in input syntax (may contain = < ≤ … and ; between several formulas) → TeX */
function mi(s, strict) {
  return String(s).split(/(≠|≤|≥|<|>|→|⇔|≈|=|;)/).map(p => {
    if (REL[p] != null) return REL[p];
    if (!p.trim()) return '';
    try { return tex(parse(p)); } catch (e) { if (strict) throw new Error('formula «' + p + '»: ' + (e.ru || e.message)); return '\\text{' + p.replace(/[{}\\$]/g, '') + '}'; }
  }).join('');
}
const unEsc = x => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
/* text with formulas: $$…$$ is TeX, $…$ is input syntax.
   A bracket before a formula and the punctuation right after it stay on its line: a full stop must not start a new line alone.
   A formula of the spreadsheet goes in backquotes: `=B2*$B$1` is shown as it is (its $ are not maths). */
function rt(s) {
  const p = String(s).split(/(`[^`\n]*`)/);
  return p.length === 1 ? rtMath(s) : p.map((x, i) => (i % 2 ? '<code class="xcode">' + esc(x.slice(1, -1)) + '</code>' : rtMath(x))).join('');
}
/* A short equality («EF = 12 mm», «$x$ = 3») and the coordinates of a point («B(−40 ; −80)») are not cut in two lines.
   Only the way the text is shown changes: the data, the answers and their check never pass here. A long one may still be cut — it must fit in
   the line of a 320 px phone. A formula is seen here as one sign: \uE000 number \uE001 (LONG — a formula that may itself take two lines). */
const NW_MAX = 20;
const NW_SP = '[ \u00a0\u202f]', NW_F = '\uE000\\d+\uE001', NW_UNIT = '(?:mm|cm|dm|dam|hm|km|m|g|kg|mg|t|L|mL|cL|dL|hL|h|min|s|мм|см|дм|км|м|г|кг|л|мл|ч|мин|с)[²³]?(?![\\wÀ-ÿа-яё/])|€|%|°';
const NW_SIDE = '(?:' + NW_F + '|\\d{1,3}(?:' + NW_SP + '\\d{3})+(?:,\\d+)?|[^\\s=\uE000-\uE002]{1,14})(?:' + NW_SP + '(?:' + NW_UNIT + '))?[.,;:!?)»]*';
const NW_NUM = '[−-]?[\\wα-ω]{1,5}(?:[.,]\\d+)?';
const NW_RE = new RegExp('(^|[\\s(«])(' + NW_SIDE + '(?:' + NW_SP + '[=≈]' + NW_SP + NW_SIDE + ')+)|((?:[A-Z](?:&#39;)?)?\\(' + NW_NUM + '(?:' + NW_SP + '?;' + NW_SP + NW_NUM + '){1,2}\\)[.,;:!?]*)', 'g');
function rtMath(s) {
  const fs = [], put = (html, len, long) => { fs.push({ html, len }); return long ? '\uE002' + (fs.length - 1) + '\uE001' : '\uE000' + (fs.length - 1) + '\uE001'; };
  const seen = x => x.replace(/\uE000(\d+)\uE001/g, (m, i) => 'x'.repeat(fs[i].len)).replace(/&#?\w+;/g, "'").length;
  return rtForm(esc(s), put)
    .replace(NW_RE, (m, pre, eq, co) => (eq ? pre + (seen(eq) > NW_MAX ? nwChain(eq, seen) : '<span class="nw eq">' + eq + '</span>') : seen(co) > NW_MAX ? m : '<span class="nw eq">' + co + '</span>'))
    .replace(/[\uE000\uE002](\d+)\uE001/g, (m, i) => fs[i].html);
}
/* a long chain «2 ч 30 мин = 5/2 ч = 2,5 ч» goes on in the next line only before «=» */
const nwChain = (eq, seen) => eq.replace(/([ \u00a0\u202f])([=≈][ \u00a0\u202f](?:(?![ \u00a0\u202f][=≈]).)+)/g, (m, sp, x) => (seen(x) > NW_MAX ? m : ' <span class="nw eq">' + x + '</span>'));
/* how long a formula looks: the commands of TeX are not seen, a fraction is as wide as its longer part (about a half) */
const seenLen = x => { const n = unEsc(x).replace(/\\(?:d?frac|widehat|text|times|div|approx|sqrt|mathrm|circ|pi|;|,| )/g, '').replace(/[{}^_$*\s\\]/g, '').length; return /\\d?frac/.test(x) ? Math.ceil(n / 2) : n; };
function rtForm(s, put) {
  return s.replace(/(\(?)(?:\$\$([^$]+)\$\$|\$([^$]+)\$)((?:[.,;:!?)]|&#39;)*)/g, (m, pre, t, x, post) => {
    /* a chain «3n × 5n = 15 × n × n = 15n²» does not fit in a line of a small phone: it may go on after «=», but no side of it is cut */
    const chain = x && x.length > 18 && x.split('=').length > 2 && !/[<>≤≥≠≈~!&]/.test(x);
    const tx = y => mi(unEsc(y)).replace(/\\dfrac/g, '\\frac'), f = K(t != null ? unEsc(t) : chain ? x.split('=').map(y => '{' + tx(y) + '}').join('=') : tx(x));
    /* a short formula of a text is not cut in two lines: «y + 5 = 0»; a long one may be, only its brackets and full stop stay with it */
    const len = seenLen(t != null ? t : x) + pre.length + post.length;
    if ((x && (x.length > 26 || chain)) || (t && len > 16 && t.split('=').length > 2)) return put(pre + (pre ? '\u2060' : '') + f + (post ? '\u2060' : '') + post, len, true);
    return put(pre || post || (x && x.length <= 18) ? '<span class="nw">' + pre + f + post + '</span>' : f, len);
  });
}
/* every formula of a text, as TeX — used by the automatic tests */
function texOfText(s) {
  const out = []; String(s).replace(/`[^`\n]*`/g, ' ').replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (m, t, x) => { out.push(t != null ? t : mi(x, true)); return m; }); return out;
}
/* a unit after a formula */
const unitTex = u => u ? '\\;\\text{' + String(u).replace(/%/g, '\\%').replace(/€/g, '€').replace(/²/g, '}^2\\text{').replace(/³/g, '}^3\\text{') + '}' : '';
