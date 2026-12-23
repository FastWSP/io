// What Where it turns shows of a run, as markup: the text in one run with every gap marked, the strip of the text
// end to end, the table of the cuts scored, and the answer. The build writes it into the page for the run the page
// opens with (tools/pages.mjs), so the page reads whole before any script runs, and the page writes it again for
// every run (turns-page.js): one source, so the two cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { CUTOFFS, BASES, WIDTH, APART, LANES, value, cutsOf } from "./turns.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const some = (xs, most = 6) => (xs.length > most ? `${xs.slice(0, most).join(", ")} and ${num(xs.length - most)} more` : list(xs));
const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
// a measure as it is shown: three places, and its exact text beside it where that is not a whole number
export const d3 = (x) => x.toFixed(3);
export const share = (r, x) => (x / 2 ** r.f).toFixed(2);
export const STRIP = 1000;                          // the strip's own width, whatever the screen's: it is stretched to fit
export const cutoffOf = (id) => CUTOFFS.find((c) => c.id === id) || CUTOFFS[0];
// the word a gap lies after, counted from 1: gap g lies after word (g + 1)·w
export const after = (r, g) => (g + 1) * r.w;
const row = (r, id) => (r.rows || []).find((x) => x.id === id);

// the run in a line: how many cuts under the cutoff shown, and how they score
export function sumSays(r, cut) {
  if (r.units < 2) return "too short to cut";
  const cuts = cutsOf(r, cut).length, x = row(r, cut);
  return `${count(cuts, "cut")} · ${x ? `Pk ${d3(value(x.pk))} · WindowDiff ${d3(value(x.windowDiff))}` : "no turn to score them against"}`;
}

// ---------------------------------------------------------------- the text
// The text as one run, as far as the page draws it (SHOWN): each token-sequence a span, each gap between two a mark
// that can be picked, each term a span of its own. Where the text is cut and where it turns are set on the marks as
// classes (`marks`), so the page changes them without writing the text again; a mark holds no word of its own, so
// the text read without its styles is the text. A sentence whose words are not located
// (words.js) is kept whole, the gaps inside it after it. Gives the markup, what to say of a text not all drawn, and
// how many gaps are drawn.
export function textHtml(W, r, marks = null) {
  const out = [`<span class="tq" data-u="0">`], w = r.w;
  let words = 0, gaps = 0;
  const gap = (g) => {
    if (g >= r.units - 1) return;
    const m = marks ? `${marks.cuts.has(g) ? " cut" : ""}${marks.turns.has(g) ? " turn" : ""}` : "";
    out.push(`</span><span class="tg${m}" data-g="${g}" title="Gap ${num(g + 1)}, after word ${num(after(r, g))}"></span><span class="tq" data-u="${g + 1}">`);
    gaps = g + 1;
  };
  for (let s = 0; s < W.sentences.length && s < SHOWN.sentences && words < SHOWN.words; s++) {
    const text = W.sentences[s], a = W.first[s], end = Math.min(W.first[s + 1], a + SHOWN.words - words), whole = end >= W.first[s + 1];
    if (s) out.push(" ");
    if (W.at[a] < 0 && end > a) {
      out.push(whole ? esc(text) : `${esc(text.slice(0, 6 * (end - a)))}…`);
      for (let i = a + 1; i <= end; i++) if (i % w === 0) gap(i / w - 1);
    } else {
      let from = 0;
      for (let i = a; i < end; i++) {
        const at = W.at[i], t = W.term[i];
        out.push(esc(text.slice(from, at)));
        if (i > 0 && i % w === 0) gap(i / w - 1);
        const word = esc(text.slice(at, at + W.len[i]));
        out.push(t < 0 ? word : `<span class="pw" data-t="${t}">${word}</span>`);
        from = at + W.len[i];
      }
      out.push(whole ? esc(text.slice(from)) : "…");
    }
    words += end - a;
  }
  out.push("</span>");
  return [`<p class="tx">${out.join("")}</p>`, words < W.term.length ? `The first ${num(words)} of the text's ${num(W.term.length)} words are drawn; the play cuts and scores them all.` : "", gaps];
}
// what stands on the gaps under a cutoff: where the text is cut, and where it turns
export const marksOf = (r, cut) => ({ cuts: new Set(cutsOf(r, cut)), turns: new Set(r.seams) });

// ---------------------------------------------------------------- the strip: the text end to end
// A lane a line, each as wide as the text is long: the stretches the cuts leave, shaded in turn, with a line at each
// cut; a tick where the text turns; and a lane for each word followed (`picked`, terms), a tick wherever it stands.
// Drawn on a width of its own (STRIP) and stretched to the place it has, so it holds at any width.
const x1 = (v, n) => ((STRIP * v) / (n || 1)).toFixed(1);
const ticks = (xs, cls) => [...new Set(xs)].map((x) => `<line class="${cls}" x1="${x}" x2="${x}" y1="0" y2="14" vector-effect="non-scaling-stroke"/>`).join("");
const lane = (name, body, cls = "") => `<div class="ts-row${cls}"><span class="ts-k">${name}</span><svg class="ts-l" viewBox="0 0 ${STRIP} 14" preserveAspectRatio="none" aria-hidden="true">${body}</svg></div>`;
export function stripHtml(W, r, cut, picked = []) {
  const n = r.n, cuts = cutsOf(r, cut), ends = [0, ...cuts.map((g) => Math.min(n, after(r, g))), n];
  const bands = ends.slice(0, -1).map((a, i) => `<rect class="ts-${i % 2 ? "b" : "a"}" x="${x1(a, n)}" y="0" width="${(x1(ends[i + 1], n) - x1(a, n)).toFixed(1)}" height="14"/>`).join("");
  const rows = [
    lane("fastwsp cuts", bands + ticks(cuts.map((g) => x1(after(r, g), n)), "ts-c"), " ts-cuts"),
    lane(r.own ? "your turns" : "paragraphs", ticks(Array.from(r.seams, (g) => x1(after(r, g), n)), "ts-t"), " ts-turns"),
  ];
  for (const t of picked.slice(0, LANES)) {
    const at = [];
    for (let i = 0; i < W.term.length; i++) if (W.term[i] === t) at.push(x1(i + 0.5, n));
    rows.push(lane(esc(W.shown[t]), ticks(at, "ts-w"), " ts-word"));
  }
  return rows.join("\n");
}
// what the strip says to a reader who cannot see it
export function stripSays(r, cut) {
  const cuts = cutsOf(r, cut), words = (gs) => some(Array.from(gs, (g) => num(after(r, g))));
  if (r.units < 2) return "The text is one sequence: too short to cut.";
  return `The text end to end, ${num(r.n)} words. fastwsp cuts it ${cuts.length ? `into ${num(cuts.length + 1)} stretches, after words ${words(cuts)}` : "nowhere"}. `
    + (r.seams.length ? `${r.own ? "You say it turns" : "Its paragraphs begin nearest the gaps"} after words ${words(r.seams)}.` : r.own ? "You have marked no turn." : "It is one paragraph.");
}

// ---------------------------------------------------------------- the score
// a row for each cutoff and for the two segmentations that need no reading: its cuts, Pk and WindowDiff, each a
// decimal with its exact text; the same again in a row of its own, which a narrow table shows in place of the columns
export function rowsHtml(r, cut) {
  if (!r.rows) return `<tr class="pg-norow"><td colspan="4">${r.units < 2 ? "The text is one sequence: there is no gap to cut at." : "There is no turn to hold the cuts against. Pick a gap and mark a turn there."}</td></tr>`;
  const names = [...CUTOFFS, ...BASES];
  const both = (text) => `${d3(value(text))}${text.includes("/") ? ` <small>${text}</small>` : ""}`;
  return r.rows.map((x) => {
    const c = names.find((m) => m.id === x.id), base = BASES.some((b) => b.id === x.id), on = x.id === cut;
    return `<tr data-cut="${x.id}"${on ? ` class="hot"` : ""}><td>${base ? esc(c.name) : `<button type="button" class="pg-pick" data-cut="${x.id}" aria-pressed="${on}">${esc(c.name)}</button>`}</td>`
      + `<td class="n">${num(x.cuts)}</td><td class="n pg-wide">${both(x.pk)}</td><td class="n pg-wide">${both(x.windowDiff)}</td></tr>\n`
      + `<tr class="pg-facts" data-cut="${x.id}"><td colspan="4">Pk ${both(x.pk)}, WindowDiff ${both(x.windowDiff)}</td></tr>`;
  }).join("\n");
}

// ---------------------------------------------------------------- the answer
// What was found, in words: the cuts under the cutoff shown, the turns they are held against and how they score,
// beside cutting nowhere and everywhere, and the second count (`c`: undefined while it counts, else what it said).
export function answerHtml(W, r, cut, c) {
  const ps = [], cuts = cutsOf(r, cut), off = cutoffOf(cut), gaps = r.units - 1;
  if (r.units < 2) ps.push(`<p class="pg-said">The text is ${count(r.n, "word")}: one sequence of ${r.w} at most, with no gap to cut at. Take a shorter sequence, or load a longer text.</p>`);
  else {
    ps.push(`<p class="pg-said">${cuts.length ? `fastwsp cuts the text into <b>${count(cuts.length + 1, "stretch", "stretches")}</b>, at ${num(cuts.length)} of its ${count(gaps, "gap")}: after ${cuts.length === 1 ? "word" : "words"} ${some(cuts.map((g) => num(after(r, g))))}.` : `fastwsp cuts the text <b>nowhere</b>: none of its ${count(gaps, "gap")} is a valley deep enough.`}</p>`);
    ps.push(`<p class="pg-proof">The text is ${num(r.n)} words: ${count(r.units, "sequence")} of ${r.w}. A gap's score is the cosine of the ${r.k} sequences before it and the ${r.k} after, as a whole number of 2<sup>−${r.f}</sup>; the scores are smoothed once over ${WIDTH} gaps, and a valley is cut where it is ${off.says}, the deepest first, cuts at least ${APART} gaps apart. Every step is exact.</p>`);
    const x = row(r, cut);
    if (x) {
      const none = row(r, "none"), every = row(r, "every"), seams = Array.from(r.seams, (g) => num(after(r, g)));
      ps.push(`<p class="pg-proof">${r.own ? `You say it turns after ${seams.length === 1 ? "word" : "words"} ${some(seams)}` : `Its paragraphs begin ${count(r.seams.length, "time")} after the first, nearest the gaps after ${seams.length === 1 ? "word" : "words"} ${some(seams)}`}. `
        + `Against ${r.own ? "your turns" : "them"}, by a probe of ${count(r.probe, "sequence")}: <b>Pk ${d3(value(x.pk))}</b>${x.pk.includes("/") ? ` (${x.pk})` : ""} and <b>WindowDiff ${d3(value(x.windowDiff))}</b>${x.windowDiff.includes("/") ? ` (${x.windowDiff})` : ""}, each the share of ${count(x.probes, "probe")} that the cuts get wrong: 0 is every probe right.</p>`);
      ps.push(`<p class="pg-proof">For scale, cutting nowhere scores Pk ${d3(value(none.pk))} and WindowDiff ${d3(value(none.windowDiff))}; cutting at every gap, ${d3(value(every.pk))} and ${d3(value(every.windowDiff))}.</p>`);
    } else ps.push(`<p class="pg-proof">${r.own ? "You have marked no turn" : "The text is one paragraph"}, so there is nothing to hold the cuts against. Pick a gap, in the text or on the curve, and mark a turn there.</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in whole numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.scores && c.depths && c.cuts && c.probes, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in whole numbers, with nothing of fastwsp's: ${mark(c.scores, "every gap's score")}, ${mark(c.depths, "the smoothing and every depth")}, ${mark(c.cuts, "the cuts under each cutoff")}, ${mark(c.probes, "every probe of both measures")}.</p>`);
  }
  return ps.join("\n");
}
