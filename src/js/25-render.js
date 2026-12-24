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
function rtMath(s) {
  return esc(s).replace(/(\(?)(?:\$\$([^$]+)\$\$|\$([^$]+)\$)((?:[.,;:!?)]|&#39;)*)/g, (m, pre, t, x, post) => {
    /* a chain «3n × 5n = 15 × n × n = 15n²» does not fit in a line of a small phone: it may go on after «=», but no side of it is cut */
    const chain = x && x.length > 18 && x.split('=').length > 2 && !/[<>≤≥≠≈~!&]/.test(x);
    const tx = y => mi(unEsc(y)).replace(/\\dfrac/g, '\\frac'), f = K(t != null ? unEsc(t) : chain ? x.split('=').map(y => '{' + tx(y) + '}').join('=') : tx(x));
    /* a short formula of a text is not cut in two lines: «y + 5 = 0»; a long one may be, only its brackets and full stop stay with it */
    if (x && (x.length > 26 || chain)) return pre + (pre ? '\u2060' : '') + f + (post ? '\u2060' : '') + post;
    return pre || post || (x && x.length <= 18) ? '<span class="nw">' + pre + f + post + '</span>' : f;
  });
}
/* every formula of a text, as TeX — used by the automatic tests */
function texOfText(s) {
  const out = []; String(s).replace(/`[^`\n]*`/g, ' ').replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (m, t, x) => { out.push(t != null ? t : mi(x, true)); return m; }); return out;
}
/* a unit after a formula */
const unitTex = u => u ? '\\;\\text{' + String(u).replace(/%/g, '\\%').replace(/€/g, '€').replace(/²/g, '}^2\\text{').replace(/³/g, '}^3\\text{') + '}' : '';
