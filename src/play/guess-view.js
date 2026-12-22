// What Ask to guess shows of a game, as markup: the questions asked, the text with its passages, the game's table
// and the answer. The build writes it into the page for the game the page opens with (tools/pages.mjs), so the page
// reads whole before any script runs, and the page writes it again for every run (guess-page.js): one source, so the
// two cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { MOST, left, ended } from "./guess.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const questions = (k) => `${k} question${k === 1 ? "" : "s"}`;
// bits as they are shown: beside a word, and in a sentence
export const b2 = (x) => x.toFixed(2);
export const b3 = (x) => x.toFixed(3);
const tiny = (x) => `${x.toExponential(0).replace("e-", " × 10<sup>−")}</sup>`;
export const QUOTED = 45;                           // a passage's words as far as the answer quotes them

// how far the game has come, in a line: the passages still possible and the bits still to find
export function leftSays(r) {
  const n = left(r), end = ended(r);
  if (r.N === 1) return "one passage, nothing to guess";
  if (end === "found") return `found in ${questions(r.rounds.length)}`;
  return `${num(n)} possible · ${b2(r.bits[r.rounds.length].lo)} bits to find${end === "stuck" ? " · no word tells them apart" : end === "spent" ? ` · all ${MOST} questions asked` : ""}`;
}

// the questions asked, a word a chip, each with its answer
export function askedHtml(W, r) {
  if (!r.rounds.length) return `<span class="pt none">no question yet</span>`;
  return r.rounds.map((x, i) => `<span class="pt ${x.answer ? "on" : "no"}" data-t="${x.t}" title="${esc(`Question ${i + 1}: the hidden passage ${x.answer ? "holds" : "does not hold"} ${W.shown[x.t]}`)}">${esc(W.shown[x.t])} ${x.answer ? "✓" : "✗"}</span>`).join(" ");
}

// a sentence's words from its first as far as word `end`, each term a span of its own, so the page can mark a word
// asked without writing the text again
function sentenceHtml(W, s, end) {
  const text = W.sentences[s], out = [];
  let from = 0;
  for (let w = W.first[s]; w < end; w++) {
    const a = W.at[w], t = W.term[w];
    if (a < 0 || t < 0) continue;
    out.push(esc(text.slice(from, a)), `<span class="pw" data-t="${t}">${esc(text.slice(a, a + W.len[w]))}</span>`);
    from = a + W.len[w];
  }
  if (end >= W.first[s + 1]) return out.join("") + esc(text.slice(from));
  // cut at a word: as far as that word where the sentence's words are located, else as far as a line's worth of it
  return `${out.join("")}${esc(W.at[end] > from ? text.slice(from, W.at[end]) : W.at[end] < 0 && !from ? text.slice(0, 6 * (end - W.first[s])) : "")}…`;
}
// The text in its own order, as far as the page draws it (SHOWN): a paragraph a <p>, a passage a span that begins
// with its number. What a game has done to a passage (ruled out, or found) is set on these by the page. Gives the
// markup, what to say of a text not all drawn, and how many passages are drawn.
export function textHtml(W, r) {
  const ps = [];
  let s0 = 0, words = 0, p = 0, count = 0;
  for (const n of W.paragraphs) {
    const spans = [];
    for (; p + 1 < r.first.length && r.first[p] < s0 + n; p++) {
      const inner = [];
      for (let s = r.first[p]; s < r.first[p + 1]; s++) {
        if (s >= SHOWN.sentences || words >= SHOWN.words) break;
        const end = Math.min(W.first[s + 1], W.first[s] + SHOWN.words);
        inner.push(sentenceHtml(W, s, end));
        words += end - W.first[s];
      }
      if (inner.length) { spans.push(`<span class="gp" data-p="${p}"><sup class="gn">${p + 1}</sup>${inner.join(" ")}</span>`); count = p + 1; }
    }
    if (spans.length) ps.push(`<p>${spans.join(" ")}</p>`);
    s0 += n;
  }
  return [ps.join("\n"), words < W.term.length ? `The first ${num(words)} of the text's ${num(W.term.length)} words are drawn; the play counts them all.` : "", count];
}
// The board: a tile for each passage drawn, in the text's order, to watch them fall away. A few are numbered, many
// are small (`boardSize`). What a game has done to a passage is set on its tile by the page, as on the text.
export const boardSize = (count) => (count <= 60 ? "few" : count <= 160 ? "some" : "many");
export const boardHtml = (count) => Array.from({ length: count }, (_, p) => `<li data-p="${p}">${p + 1}</li>`).join("");
// what the board says to a reader who cannot see it
export function boardSays(r, count) {
  const n = left(r), end = ended(r);
  if (r.N === 1) return "The text is one passage, a tile.";
  return `The text's passages in order, a tile each: ${end === "found" ? `number ${num(r.hidden + 1)} is the hidden one, and the other ${num(r.N - 1)} are ruled out` : `${num(n)} still possible, ${num(r.N - n)} ruled out`}${count < r.N ? `; the first ${num(count)} of ${num(r.N)} are drawn` : ""}.`;
}
// a passage as plain words, a long one as far as its first `most`
export function passageText(W, r, p, most = QUOTED) {
  const out = [];
  let words = 0;
  for (let s = r.first[p]; s < r.first[p + 1]; s++) {
    const n = W.first[s + 1] - W.first[s], text = W.sentences[s];
    if (words + n <= most) { out.push(text); words += n; continue; }
    const cut = most - words, at = W.at[W.first[s] + cut];
    return `${[...out, cut > 0 ? (at > 0 ? text.slice(0, at) : text.slice(0, 6 * cut)).trim() : ""].join(" ").trim()}…`;
  }
  return out.join(" ");
}

// the game, a question a row: what was asked, the answer, how many passages it left, what it was worth before it was
// answered against the best then, and how many bits the answer told; the last two again in a row of their own under
// it, which a narrow table shows in place of their columns
export function gameRowsHtml(W, r) {
  if (!r.rounds.length) return `<tr class="pg-norow"><td colspan="6">No question is asked yet. Press a word, or ask the best question.</td></tr>`;
  return r.rounds.map((x, i) => {
    const told = b3(r.bits[i].lo - r.bits[i + 1].lo), best = x.tied ? "the best then" : `of ${b3(x.blo)}`;
    return `<tr data-q="${i + 1}"><td class="pg-at">${i + 1}</td>`
      + `<td><b>${esc(W.shown[x.t])}</b></td>`
      + `<td class="${x.answer ? "gy" : "gno"}">${x.answer ? "yes" : "no"}</td>`
      + `<td class="n">${num(x.n)} → ${num(x.left)}</td>`
      + `<td class="n pg-wide">${b3(x.lo)} <small>${x.tied ? "the best" : `of ${b3(x.blo)}`}</small></td>`
      + `<td class="n pg-wide">${told}</td></tr>\n`
      + `<tr class="pg-facts" data-q="${i + 1}"><td class="pg-at"></td><td colspan="5">worth ${b3(x.lo)} bits${x.tied ? ", " : " "}${best}; the answer told ${told}</td></tr>`;
  }).join("\n");
}

// What was found, in words: how far the game has come, the best question now and how it was chosen, fastwsp's own
// game for the same hidden passage, and the second count (`c`: undefined while it counts, else what it said). The
// hidden passage is named only once the game is over.
export function answerHtml(W, r, c) {
  const n = left(r), q = r.rounds.length, end = ended(r), N = r.N, ps = [];
  const word = (t) => `<b>${esc(W.shown[t])}</b>`;
  const it = `<blockquote class="pg-it"><b>${num(r.hidden + 1)}</b> ${esc(passageText(W, r, r.hidden))}</blockquote>`;
  if (N === 1) ps.push(`<p class="pg-said">The text is one passage here, so there is nothing to guess. Cut it into sentences, or load a longer text.</p>`);
  else if (end === "found") ps.push(`<p class="pg-said">Found in <b>${questions(q)}</b>: the hidden passage is number <b>${num(r.hidden + 1)}</b> of ${num(N)}.</p>`, it);
  else if (end === "stuck") ps.push(`<p class="pg-said">${q ? `After ${questions(q)}` : "Before any question"}, <b>${num(n)}</b> passages are left that no word tells apart: they hold the same terms. The hidden one is number <b>${num(r.hidden + 1)}</b>.</p>`, it);
  else if (end === "spent") ps.push(`<p class="pg-said">All ${MOST} questions are asked, and <b>${num(n)}</b> of ${num(N)} passages are still possible. The hidden one is number <b>${num(r.hidden + 1)}</b>.</p>`, it);
  else if (!q) ps.push(`<p class="pg-said">One of the text's <b>${num(N)}</b> passages is hidden. Telling them apart takes <b>${b2(r.bits[0].lo)} bits</b>, and the answer to a yes or no question is worth 1 at most.</p>`);
  else ps.push(`<p class="pg-said">After ${questions(q)}, <b>${num(n)}</b> of ${num(N)} passages are still possible: <b>${b2(r.bits[q].lo)} bits</b> to find.</p>`);
  if (!end) {
    const t = r.pick, a = r.yes[t], i = r.splits.a.indexOf(a), lo = r.splits.lo[i], hi = r.splits.hi[i], ties = [];
    for (let u = 0; u < r.yes.length; u++) if (u !== t && r.yes[u] > 0 && r.yes[u] < n && r.best.includes(r.yes[u])) ties.push(u);
    const names = ties.slice(0, 3).map((u) => esc(W.shown[u])), more = ties.length - names.length;
    ps.push(`<p class="pg-proof">The best question now: does it hold ${word(t)}? ${num(a)} of the ${num(n)} ${a === 1 ? "does" : "do"}, so its answer is worth <b>${b3(lo)} bits</b>, ${hi > lo ? `enclosed within ${tiny(hi - lo)}` : "exactly"}.`
      + (ties.length ? ` ${ties.length === 1 ? "One other word splits" : `${num(ties.length)} other words split`} them as evenly (${more > 0 ? `${names.join(", ")} and ${num(more)} more` : list(names)}): a tie, given whole, and the page asks the word that comes first in the text.` : "")
      + ` It is chosen exactly, among ${r.splits.a.length === 1 ? "the one way" : `the ${num(r.splits.a.length)} ways`} the text's words split them${r.multiplied ? `, ${num(r.multiplied)} of the comparisons by whole numbers multiplied out` : ""}.</p>`);
  }
  if (N > 1) {
    // fastwsp's own game: its words are told only once the game is over, since each answer tells of the hidden passage
    const L = r.line.length, last = L ? r.line[L - 1].left : n, own = q === L && r.rounds.every((x, i) => x.t === r.line[i].t);
    const how = last === 1 ? `finds this game's passage in <b>${questions(L)}</b>` : L >= MOST ? `has ${num(last)} passages left after its ${MOST} questions` : `comes to ${num(last)} passages no word tells apart after ${questions(L)}`;
    if (!end) ps.push(`<p class="pg-proof">Asking its best question every time, fastwsp ${how}.</p>`);
    else if (own) { if (q) ps.push(`<p class="pg-proof">Every question asked was fastwsp's best at the time.</p>`); }
    else ps.push(`<p class="pg-proof">Asking its best question every time, fastwsp ${how}: ${r.line.map((x) => `${esc(W.shown[x.t])} ${x.answer ? "✓" : "✗"}`).join(", ")}.`
      + (end === "found" && last === 1 && q < L ? " A question does better than the best one when its answer is the unlikely one: the best is the best on average." : "") + `</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in plain numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.draw && c.counts && c.gains && c.choice && c.line, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in plain numbers, with nothing of fastwsp's: ${mark(c.draw, "the passage the game's number hides")}, ${mark(c.counts, "every count")}, ${mark(c.gains, "every worth within its enclosure")}, ${mark(c.choice && c.line, "the best question every time")}.</p>`);
  }
  return ps.join("\n");
}
