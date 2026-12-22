// What Find and score shows of a result, as markup: the question's words, the ranked passages, the text with its
// passages, and the answer. The build writes it into the page for the question the page opens with (tools/pages.mjs),
// so the page reads whole before any script runs, and the page writes it again for every run (find-page.js): one
// source, so the two cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { MOST_GAIN, BASE } from "./find.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
export const frac = (text) => { const [a, b = "1"] = String(text).split("/"); return Number(a) / Number(b); };
// a score as a number of whole points: the library gives it as a whole number of 2^-f
export const points = (r, text) => Number(text) / 2 ** r.f;
export const shown = (x) => (Object.is(x, -0) || Math.abs(x) < 0.005 ? "0.00" : x.toFixed(2)).replace("-", "−");
export const TICKS = ["", "✓", "✓✓"];
export const SAID = ["not marked", "marked: it answers the question", "marked twice: it answers it best"];
// what a passage's mark says to a reader who cannot see it, and what pressing it does
export const markSays = (rank, g) => `Rank ${rank}: ${SAID[g]}. Press to mark it${g === MOST_GAIN ? " no more" : g ? " twice" : ""}.`;
export const WORDS_SHOWN = 90;                      // a passage's words as far as they are written out in the list

// the passages a ranking lists, and whether rank i's lead over the next is more than the fixed point could hide
export const listed = (r) => Math.min(r.N, SHOWN.passages);
export const proved = (r, i) => i + 1 >= r.N || BigInt(r.scores[i]) - BigInt(r.scores[i + 1]) > BigInt(3 * r.query.length);

// the question as it is counted, a word a chip: a term of the text, or a word the text does not hold; then how many
// of its words are left out, as common words or single characters, and which
export function termsHtml(W, r) {
  if (!r.words.length) return `<span class="pt none">no question yet</span>`;
  const out = r.words.filter(([, t]) => t === -1).map(([w]) => w);
  return [...r.words.filter(([, t]) => t !== -1).map(([w, t]) => (t >= 0 ? `<span class="pt on" data-t="${t}" title="${esc(W.terms[t] === w ? "a term of the text" : `a term of the text, its stem ${W.terms[t]}`)}">${esc(w)}</span>`
    : `<span class="pt miss" title="not in this text">${esc(w)}</span>`)),
    ...(out.length ? [`<span class="pt out" title="${esc(`left out, as common words or single characters: ${[...new Set(out)].join(", ")}`)}">${out.length} left out</span>`] : [])].join(" ");
}

// a sentence's words from its first as far as word `end`, the question's terms marked: [the markup, whether it was cut]
function sentenceHtml(W, asked, s, end) {
  const text = W.sentences[s], out = [];
  let from = 0;
  for (let w = W.first[s]; w < end; w++) {
    const a = W.at[w];
    if (a < 0 || !asked.has(W.term[w])) continue;
    out.push(esc(text.slice(from, a)), `<mark class="pq" data-t="${W.term[w]}">${esc(text.slice(a, a + W.len[w]))}</mark>`);
    from = a + W.len[w];
  }
  if (end >= W.first[s + 1]) return [out.join("") + esc(text.slice(from)), false];
  // cut at a word: as far as that word where the sentence's words are located, else as far as a line's worth of it
  return [out.join("") + esc(W.at[end] > from ? text.slice(from, W.at[end]) : W.at[end] < 0 && !from ? text.slice(0, 6 * (end - W.first[s])) : ""), true];
}

// a passage as written, the question's terms marked; a long one as far as its first WORDS_SHOWN words
export function passageHtml(W, r, p) {
  const asked = new Set(r.distinct), out = [];
  let words = 0, cut = false;
  for (let s = r.first[p]; s < r.first[p + 1] && !cut; s++) {
    if (words >= WORDS_SHOWN) { cut = true; break; }
    const end = Math.min(W.first[s + 1], W.first[s] + WORDS_SHOWN - words);
    const [html, short] = sentenceHtml(W, asked, s, end);
    out.push(html);
    words += end - W.first[s];
    cut = short;
  }
  return out.join(" ").trim() + (cut ? "…" : "");
}

// One passage as a row: its mark, its words, and its score with a bar as long as its share of the highest score. In
// the ranking the row begins with its rank; in the text's own order its rank stands under its score. `i` is the
// passage's place in the ranking, `text` its words as markup.
function rowHtml(r, i, text, { cls = "", ranking = true, top }) {
  const p = r.order[i], g = r.gains[i], score = points(r, r.scores[i]), bar = top > 0 && score > 0 ? Math.max(0.5, (100 * score) / top) : 0;
  return `<li class="pr${cls}${r.scores[i] === "0" ? " none" : ""}" data-p="${p}" data-g="${g}">`
    + (ranking ? `<span class="pr-at">${i + 1}</span>` : "")
    + `<button type="button" class="pr-mark" data-p="${p}" aria-label="${markSays(i + 1, g)}">${TICKS[g]}</button>`
    + `<p class="pr-text">${text}</p>`
    + `<span class="pr-score"><b>${shown(score)}</b><svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width="${bar.toFixed(1)}" height="4"/></svg>${ranking ? "" : `<small class="pr-rank">rank ${num(i + 1)}</small>`}</span>`
    + `</li>`;
}
// the ranked passages, the first SHOWN.passages of them; the row at rank k closes the first k
export function rankedHtml(W, r) {
  const top = Math.max(0, points(r, r.scores[0])), rows = [];
  for (let i = 0; i < listed(r); i++) rows.push(rowHtml(r, i, passageHtml(W, r, r.order[i]), { cls: i + 1 === r.k && i + 1 < r.N ? " cut" : "", top }));
  return rows.join("\n");
}
// what the list leaves out
export function moreHtml(r) {
  const n = listed(r);
  if (r.N <= n) return "";
  const next = points(r, r.scores[n]), marked = Array.from(r.gains.slice(n)).filter((g) => g > 0).length;
  return `The first ${n} of ${num(r.N)} passages are listed; the rest score ${shown(next)} or less${marked ? `, and ${marked} of them ${marked === 1 ? "is" : "are"} marked` : ""}. Every one is ranked and counted.`;
}

// The text in its own order, a passage a row, as far as the page draws it (SHOWN); a paragraph's first passage opens
// it. `rank` says where each passage stands in the ranking. Gives the rows, and what to say of a text not all drawn.
export function textHtml(W, r, rank) {
  const asked = new Set(r.distinct), top = Math.max(0, points(r, r.scores[0])), rows = [];
  let s0 = 0, words = 0, p = 0;
  for (const n of W.paragraphs) {
    let opens = true;
    for (; p + 1 < r.first.length && r.first[p] < s0 + n; p++) {
      const inner = [];
      for (let s = r.first[p]; s < r.first[p + 1]; s++) {
        if (s >= SHOWN.sentences || words >= SHOWN.words) break;
        const end = Math.min(W.first[s + 1], W.first[s] + SHOWN.words);
        const [html, cut] = sentenceHtml(W, asked, s, end);
        inner.push(html + (cut ? "…" : ""));
        words += end - W.first[s];
      }
      if (!inner.length) continue;
      rows.push(rowHtml(r, rank[p], inner.join(" "), { cls: opens && rows.length ? " para" : "", ranking: false, top }));
      opens = false;
    }
    s0 += n;
  }
  return [rows.join("\n"), words < W.term.length ? `The first ${num(words)} of the text's ${num(W.term.length)} words are drawn; the play ranks and counts them all.` : ""];
}

// what was found, in words: the precision in the first k, the average precision, the gain against the best order,
// how far the scores are proved, and the second count (`c`: undefined while it counts, else what it said)
export function answerHtml(W, r, c) {
  const terms = r.distinct.map((t) => W.shown[t]), k = r.k, at = Math.min(k, r.N), hits = Array.from(r.gains.slice(0, at)).filter((g) => g > 0).length;
  const ps = [];
  if (!r.query.length) ps.push(`<p class="pg-said">${r.words.length ? "No word of the question is a term of this text" : "There is no question yet"}, so every passage scores 0 and they stand in the text's order. Ask with words the text uses: the list beside the frame holds them.</p>`);
  else if (!r.relevant) ps.push(`<p class="pg-said">For <b>${esc(list(terms))}</b>, the passage ranked first scores ${shown(points(r, r.scores[0]))}. Nothing is marked yet: tick the passages that answer the question, twice for the best, and the ranking is scored against them.</p>`);
  else {
    const where = []; r.gains.forEach((g, i) => { if (g > 0) where.push(i + 1); });
    const last = where[where.length - 1], ap = r.ap.exact !== null ? `${esc(r.ap.exact)}, about ${frac(r.ap.exact).toFixed(3)}` : `between ${r.ap.lo.toFixed(6)} and ${r.ap.hi.toFixed(6)}`;
    ps.push(`<p class="pg-said">For <b>${esc(list(terms))}</b>, ${hits} of the ${at < k ? `text's ${at}` : `first ${k}`} passages ${hits === 1 ? "is" : "are"} marked: precision at ${k} is <b>${esc(r.precision)}</b>.</p>`);
    const n = Math.min(k, r.ndcg.lo.length), lo = r.ndcg.lo[n - 1], hi = r.ndcg.hi[n - 1];
    ps.push(`<p class="pg-proof">${r.relevant === 1 ? "The one marked passage stands" : `The ${r.relevant} marked passages stand`} at rank${where.length === 1 ? "" : "s"} ${list(where.slice(0, 12).map(String))}${where.length > 12 ? " and further down" : ""}${r.relevant > 1 ? `, the last at ${num(last)} of ${num(r.N)}` : ` of ${num(r.N)}`}: average precision is ${ap}. `
      + `The gain cumulated over the first ${n} is ${r.cg[n - 1]}, ${esc(r.ncg[n - 1])} of what the best order would give; with each rank's gain discounted by the logarithm of its rank, to base ${BASE}, nDCG at ${n} is ${lo.toFixed(4)}, enclosed ${hi > lo ? `within ${(hi - lo).toExponential(0).replace("e-", " × 10<sup>−").replace(/$/, "</sup>")}` : "exactly"}.</p>`);
  }
  if (r.query.length) {
    const close = []; for (let i = 0; i + 1 < listed(r); i++) if (!proved(r, i) && r.scores[i] !== r.scores[i + 1]) close.push(i + 1);
    const ties = []; for (let i = 0; i + 1 < listed(r); i++) if (r.scores[i] === r.scores[i + 1] && r.scores[i] !== "0") ties.push(i + 1);
    ps.push(`<p class="pg-proof">Each score is a whole number of 2<sup>−${r.f}</sup>, at most ${3 * r.query.length} of them under the real one for ${r.query.length === 1 ? "this one term" : `these ${r.query.length} terms`}: a lead of more than that orders the real scores. `
      + (close.length ? `Rank${close.length === 1 ? "" : "s"} ${list(close.slice(0, 6).map(String))} lead${close.length === 1 ? "s" : ""} the next by less.` : "Every lead among the passages listed is greater.")
      + (ties.length ? ` Rank${ties.length === 1 ? "" : "s"} ${list(ties.slice(0, 6).map(String))}${ties.length > 6 ? " and others" : ""} score${ties.length === 1 ? "s" : ""} the same as the next, and stand in the text's order.` : "") + `</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in plain numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.scores && c.order && c.measures, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in plain numbers, with nothing of fastwsp's: ${mark(c.scores, "every score within its fixed point")}, ${mark(c.order, "the same order")}, ${mark(c.measures, "every measure")}.</p>`);
  }
  return ps.join("\n");
}
