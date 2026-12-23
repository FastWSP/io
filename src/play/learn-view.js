// What Learn by mistakes shows of a run, as markup: the strip of the passes with a tick a mistake, the weights as they
// stand after a mistake, the text with what the network then says of each sentence, the test's table, and the answer.
// The build writes it into the page for the run the page opens with (tools/pages.mjs), so the page reads whole before
// any script runs, and the page writes it again for every run and every step (learn-page.js): one source, so the two
// cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { WAYS, FOLDS, MOST, OUT, partAt, mistakeAt, moved, leans } from "./learn.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const some = (xs, most = 6) => (xs.length > most ? `${xs.slice(0, most).join(", ")} and ${num(xs.length - most)} more` : list(xs));
const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const partName = (c) => `part ${c + 1}`;
export const STRIP = 1000;                          // the strip's own width, whatever the screen's: it is stretched to fit
export const TOLD_MOST = 30;                        // the most words the weights are shown for
export const LEVELS = 4;                            // how many depths a weight's tint has
export const TICKS_WIDE = 150;                      // past so many mistakes, a tick on the strip is drawn thin
// what stands in a table's place where the text is too short to divide
const norow = (cols, says) => `<tr class="pg-norow"><td colspan="${cols}">${says}</td></tr>`;
// a weight as it is shown: a whole number with its sign, the minus a true minus
export const signed = (v) => (v > 0 ? `+${num(v)}` : v < 0 ? `−${num(-v)}` : "0");
// where a part's sentences end
const endOfPart = (r, c) => (c + 1 < r.k ? r.starts[c + 1] : r.n);
export const mistakesOf = (r) => r.mistakes.length / 3;
// an exact chance as it is shown: the fraction where it is short, and always a decimal
export function chance(x) {
  const [a, b = "1"] = String(x.exact ?? "").split("/"), v = x.exact === null ? (x.lo + x.hi) / 2 : Number(a) / Number(b);
  const d = v >= 0.995 ? "1" : v >= 0.01 ? v.toFixed(2) : v >= 0.0001 ? String(+v.toPrecision(1)) : "under 0.0001";
  return x.exact !== null && x.exact.length <= 9 && x.exact !== d ? `${x.exact} (${d})` : d;
}
// whether the test tells the two apart: by custom, a chance under one in twenty
export const apart = (x) => x.hi < 0.05;

// ---------------------------------------------------------------- the run in time
// the mistakes made in each pass the run made
export function perPass(r) {
  const per = new Array(r.ran).fill(0);
  for (let m = 0; m < mistakesOf(r); m++) per[r.mistakes[3 * m]]++;
  return per;
}
// the mistakes (from 0) made on a sentence that holds a term: the ones that moved the term's weights
export function movesOf(W, r, term) {
  const out = [];
  for (let m = 0; m < mistakesOf(r); m++) {
    const s = r.taken[r.mistakes[3 * m + 1]];
    for (let i = W.first[s]; i < W.first[s + 1]; i++) if (W.term[i] === term) { out.push(m); break; }
  }
  return out;
}
// beside the stepper: how many mistakes stand on the weights, and the pass the last of them was made in
export function stepSays(r, m) {
  const M = mistakesOf(r);
  if (!r.k) return "nothing to learn";
  if (!M) return "no mistake made";
  return m <= 0 ? `none of ${num(M)}` : `${num(m)} of ${num(M)} · pass ${r.mistakes[3 * (m - 1)] + 1}`;
}
// the run in a line: how many of the sentences read the network has right as the weights stand
export function sumSays(r, m) {
  if (!r.k) return "too short to divide";
  return `${num(r.right[Math.max(0, Math.min(mistakesOf(r), m))])} of ${count(r.taken.length, "sentence")} right`;
}
// The strip: the reading from its first sentence to the last of the last pass made, a band a pass and a tick where a
// mistake was made; under it, where a word is followed, a tick at each mistake that moved the word. Drawn on a width
// of its own and stretched to the place it has.
const x1 = (v, n) => ((STRIP * v) / (n || 1)).toFixed(1);
const lane = (name, body, cls = "") => `<div class="ts-row${cls}"><span class="ts-k">${name}</span><svg class="ts-l" viewBox="0 0 ${STRIP} 14" preserveAspectRatio="none" aria-hidden="true">${body}</svg></div>`;
const ticks = (xs, cls) => xs.map((x) => `<line class="${cls}" x1="${x}" x2="${x}" y1="0" y2="14" vector-effect="non-scaling-stroke"/>`).join("");
// where along the reading a mistake was made: the sentences read before it, and half of its own
const readAt = (r, m) => r.mistakes[3 * m] * r.taken.length + r.mistakes[3 * m + 1] + 0.5;
export function stripHtml(W, r, word = -1) {
  if (!r.k) return "";
  const N = r.taken.length, all = r.ran * N, at = (m) => x1(readAt(r, m), all);
  const bands = Array.from({ length: r.ran }, (_, p) => `<rect class="ts-${p % 2 ? "b" : "a"}" x="${x1(p * N, all)}" y="0" width="${(STRIP / r.ran).toFixed(1)}" height="14"/>`).join("");
  const rows = [lane(count(r.ran, "pass", "passes"), bands + ticks(Array.from({ length: mistakesOf(r) }, (_, m) => at(m)), "ts-c"), ` ts-cuts${mistakesOf(r) > TICKS_WIDE ? " ts-many" : ""}`)];
  if (word >= 0) rows.push(lane(esc(W.shown[word]), ticks(movesOf(W, r, word).map(at), "ts-w"), " ts-word"));
  return rows.join("\n");
}
// where along the strip the weights stand after m mistakes: at the last of them, as a share of the strip
export function stripAt(r, m) {
  const all = r.ran * r.taken.length;
  return !all || m <= 0 ? 0 : readAt(r, Math.min(mistakesOf(r), m) - 1) / all;
}
// how many mistakes were made by a place along the strip, a share of it
export function mistakesBy(r, v) {
  const all = r.ran * r.taken.length;
  let m = 0;
  while (m < mistakesOf(r) && readAt(r, m) / all <= v) m++;
  return m;
}
// what the strip says to a reader who cannot see it
export function stripSays(r) {
  if (!r.k) return "The text is too short to divide into parts.";
  return `The reading: ${count(r.ran, "pass", "passes")} through ${count(r.taken.length, "sentence")}. ${perPass(r).map((n, p) => `In pass ${p + 1}, ${n ? count(n, "mistake") : "no mistake"}`).join(". ")}.`;
}
// What is read out of the weights as they stand after m mistakes: the mistake that last moved them, as a name and
// the rest of the sentence.
export function mistakeSays(W, r, m) {
  if (!r.k) return ["", "The text is too short to divide into parts."];
  if (!mistakesOf(r)) return ["No mistake. ", "Every weight is still nought, and a tie goes to part 1: the play has nothing to learn from here."];
  if (m <= 0) return ["Before any mistake. ", `Every weight is nought, so every sum ties, and a tie goes to part 1: the ${count(r.right[0], "sentence")} read of part 1 ${r.right[0] === 1 ? "is" : "are"} right, and no other.`];
  const e = mistakeAt(r, m - 1), known = new Set(r.cols), terms = [];
  for (let i = W.first[e.s]; i < W.first[e.s + 1]; i++) { const t = W.term[i]; if (known.has(t) && !terms.includes(W.shown[t])) terms.push(W.shown[t]); }
  return [`Mistake ${num(m)}, pass ${e.pass + 1}. `, `Sentence ${num(e.s + 1)}, of ${partName(e.own)}, was given to ${partName(e.chosen)}. ${terms.length === 1 ? `Its one word (${terms[0]}) goes up for ${partName(e.own)} and down for ${partName(e.chosen)}.` : terms.length ? `Its words (${some(terms, 8)}) go up for ${partName(e.own)} and down for ${partName(e.chosen)}.` : "It has no word the network knows: only the two parts' own shares move."}`];
}
// What is read out of a word followed: its weight towards each part as the weights stand (st, from learn.standAt),
// how many mistakes moved it, and the part it leans to at the end.
export function wordSays(W, r, term, st) {
  const name = `${W.shown[term]}. `, i = Array.from(r.cols).indexOf(term);
  if (!r.k) return [name, "The text is too short to divide into parts."];
  if (i < 0) return [name, `The network has no input for it: a long text is learned from its ${num(r.terms)} commonest terms.`];
  const l = leans(r), n = movesOf(W, r, term).length;
  const now = Array.from({ length: r.k }, (_, c) => `${partName(c)} ${signed(st.w[c * r.terms + i])}`).join(", ");
  return [name, `As the weights stand: ${now}. ${n ? `${count(n, "mistake")} moved it` : "No mistake moved it"}, and at the end it leans to ${l.by[i] > 0 ? `${partName(l.to[i])} by ${num(l.by[i])}` : "no part"}.`];
}

// ---------------------------------------------------------------- the weights
// the largest weight the run ends on, either way: a weight that large is tinted deepest
export function topOf(r) {
  let top = 1;
  for (const v of r.weights) if (Math.abs(v) > top) top = Math.abs(v);
  return top;
}
// A weight's cell: the number, tinted by its sign and its size against the largest (`top`), and marked where the last
// mistake moved it (`pushed`: 1 up, -1 down).
export function cellOf(v, top, pushed = 0) {
  const depth = Math.max(1, Math.min(LEVELS, Math.ceil((LEVELS * Math.abs(v)) / top)));
  return { text: signed(v), cls: `n lw${v > 0 ? ` p${depth}` : v < 0 ? ` m${depth}` : " z"}${pushed > 0 ? " up" : pushed < 0 ? " dn" : ""}` };
}
// The rows of the weights' table as the weights stand (st): one for each of the words the whole run leans furthest
// on, by its term, and a last one (term -1) for each part's own share. A cell is what cellOf gives.
export function weightsRows(W, r, st, most = TOLD_MOST) {
  const T = r.terms, top = topOf(r), e = st.m > 0 ? mistakeAt(r, st.m - 1) : null, hit = new Set();
  if (e) for (let i = W.first[e.s]; i < W.first[e.s + 1]; i++) if (W.term[i] >= 0) hit.add(W.term[i]);
  const pushed = (c, on) => (e && on ? (c === e.own ? 1 : c === e.chosen ? -1 : 0) : 0);
  const rows = moved(r, most).map((t) => ({ t: r.cols[t], col: t, cells: Array.from({ length: r.k }, (_, c) => cellOf(st.w[c * T + t], top, pushed(c, hit.has(r.cols[t])))) }));
  rows.push({ t: -1, col: -1, cells: Array.from({ length: r.k }, (_, c) => cellOf(st.b[c], top, pushed(c, true))) });
  return rows;
}
// the head of the weights' table: a column a part
export const weightsHead = (r) => `<tr><th scope="col">Word</th>${Array.from({ length: r.k }, (_, c) => `<th scope="col" class="n" title="${partName(c)}">${c + 1}</th>`).join("")}<th scope="col" class="pg-wide">Leans to</th></tr>`;
// The table's body: a row a word, the word a button; its weight towards each part; and the part it leans to at the
// end. `on` is the term followed.
export function weightsHtml(W, r, st, on = -1, most = TOLD_MOST) {
  if (!r.k) return norow(2, "The text is too short to divide into parts.");
  const l = leans(r);
  return weightsRows(W, r, st, most).map(({ t, col, cells }) => {
    const tds = cells.map((c) => `<td class="${c.cls}">${c.text}</td>`).join("");
    if (t < 0) return `<tr class="lw-own" data-t="-1"><th scope="row">a part's own share</th>${tds}<td class="pg-wide lw-to"></td></tr>`;
    return `<tr data-t="${t}"${t === on ? ` class="on"` : ""}><th scope="row"><button type="button" class="pg-pick" data-t="${t}" aria-pressed="${t === on}">${esc(W.shown[t])}</button></th>${tds}<td class="pg-wide lw-to">${l.by[col] > 0 ? `${partName(l.to[col])}, by ${num(l.by[col])}` : "no part"}</td></tr>`;
  }).join("\n");
}
// under the weights' table: how much of the network the mistakes moved
export function weightsSays(r) {
  if (!r.k) return "";
  const all = r.k * r.terms + r.k, shown = Math.min(TOLD_MOST, moved(r, Infinity).length);
  return `A weight is a whole number: how often the mistakes added its word to the part, less how often they took it away. The run moved ${num(r.changed)} of the network's ${num(all)} weights. The ${shown === 1 ? "word" : `${num(shown)} words`} it ends leaning furthest on ${shown === 1 ? "is" : "are"} shown, a column a part, and the last row is each part's own share, which a mistake moves by one.`;
}

// ---------------------------------------------------------------- the text
// what stands on a sentence: nothing where the weights give it its part, the part they give it where that is wrong;
// a sentence the play does not read is set back
export const markOf = (own, to) => (to < 0 ? { cls: " off", says: "" } : to === own ? { cls: "", says: "" } : { cls: " no", says: `→ ${partName(to)}` });
// The text, part by part, each sentence a span marked by what the weights as they stand say of it (`given`, from
// learn.givenAt); `on` is the sentence last mistaken. Drawn as far as the playground draws a text; says how far.
export function textHtml(W, r, given, on = -1) {
  const out = [];
  let words = 0, s = 0;
  const sentence = (i) => {
    const m = given ? markOf(partAt(r, i), given[i]) : { cls: "", says: "" };
    return `<span class="ws${m.cls}${i === on ? " on" : ""}" data-s="${i}"${m.says ? ` data-says="${m.says}"` : ""}>${esc(W.sentences[i])}</span>`;
  };
  const more = () => s < W.sentences.length && s < SHOWN.sentences && words < SHOWN.words;
  if (!r.k) {
    const all = [];
    while (more()) { all.push(sentence(s)); words += W.first[s + 1] - W.first[s]; s++; }
    out.push(`<p class="tx">${all.join(" ")}</p>`);
  } else for (let c = 0; c < r.k && more(); c++) {
    const end = endOfPart(r, c), own = [];
    let read = 0;
    for (let i = r.starts[c]; i < end; i++) if (r.hand[i] !== OUT) read++;
    while (s < end && more()) { own.push(sentence(s)); words += W.first[s + 1] - W.first[s]; s++; }
    out.push(`<section class="wp" data-c="${c}"><p class="wp-h"><b>Part ${c + 1}</b> <span>sentences ${num(r.starts[c] + 1)} to ${num(end)}${read < end - r.starts[c] ? ` · ${num(read)} of them read` : ""}</span></p>\n<p class="tx">${own.join(" ")}</p></section>`);
  }
  return [out.join("\n"), s < W.sentences.length ? `The first ${num(s)} of the text's ${num(W.sentences.length)} sentences are drawn.` : "", s];
}
// What is read out of a sentence of the text: how the weights as they stand take it (`given`), how often the run was
// mistaken about it (`times`, from learn.mistakenOf), and what the test says of it.
export function sentenceSays(r, s, given, times) {
  const own = partAt(r, s), name = `Sentence ${num(s + 1)}, of ${partName(own)}. `;
  if (given[s] < 0) return [name, `The play does not read it: a long text is learned from ${num(MOST.sentences)} of its sentences.`];
  const now = given[s] === own ? "As the weights stand it goes to its own part." : `As the weights stand it goes to ${partName(given[s])}: wrong.`;
  const held = r.heldLast[s] === own ? "right" : `wrong, for ${partName(r.heldLast[s])}`, counted = r.heldCounted[s] === own ? "right" : `wrong, for ${partName(r.heldCounted[s])}`;
  const mistaken = times[s] === 0 ? "The run was never mistaken about it." : `The run was mistaken about it ${times[s] === 1 ? "once" : `${num(times[s])} times`}.`;
  return [name, `${now} ${mistaken} In the test, a network that never read it has it ${held}, and counting has it ${counted}.`];
}

// ---------------------------------------------------------------- the test
// The test's table: a row for each of the two networks learned and one for counting; how many of the sentences held
// out each has right and wrong, and for the two learned how they do against counting on the same sentences.
export function rowsHtml(r) {
  if (!r.tests) return norow(5, "The text is too short to divide into parts: each part needs two sentences.");
  const row = (id, name, says, x, against) => `<tr data-way="${id}"><th scope="row" title="${esc(says)}">${esc(name)}</th><td class="n">${num(x.right)}</td><td class="n">${num(x.wrong)}</td><td class="n pg-wide">${against ? `${num(x.wins)} : ${num(x.losses)}` : "–"}</td><td class="n">${against ? chance(x) : "–"}</td></tr>`;
  return [...WAYS.map((w, i) => row(w.id, `Learned: ${w.name}`, w.says, r.tests[i], true)), row("counted", "Counted: naive Bayes", "the counts of Weigh the words, on the same sentences", r.counted, false)].join("\n");
}
// under the table: what the exact test makes of the last weights against counting
export function testSays(r) {
  if (!r.tests) return "";
  const N = r.taken.length, x = r.tests[0];
  const told = x.wins + x.losses === 0
    ? "The last weights and counting are right and wrong on the very same sentences"
    : `The last weights have ${x.wins ? count(x.wins, "sentence") : "no sentence"} right that counting has wrong, and counting has ${x.losses ? num(x.losses) : "none"} right that they have wrong. Were the two as good as each other, a split as uneven would come up with chance ${chance(x)}`;
  return `Each of the ${count(N, "sentence")} read is answered by networks that never read it: the sentences are dealt into ${FOLDS} hands, and each hand is held out in turn. ${told}. ${apart(x) ? "That is under one in twenty: on this text the two differ by more than a deal's luck." : "That is not under one in twenty: nothing here tells the two apart."}`;
}

// ---------------------------------------------------------------- the answer
// What it found, and what the second count says of it. `c` is undefined while the second count runs.
export function answerHtml(W, r, c) {
  const ps = [], b = (s) => `<b>${s}</b>`;
  if (!r.k) ps.push(`<p class="pg-said">The text is ${count(r.n, "sentence")}: too short to divide into parts. Each part needs two sentences. Load a longer text.</p>`);
  else {
    const M = mistakesOf(r), N = r.taken.length, per = perPass(r), end = r.right[M];
    const how = r.converged
      ? `After ${b(count(M, "mistake"))} the network has all ${num(N)} sentences right: pass ${r.ran} went by without a mistake, and the learning stopped there.`
      : end === N
        ? `After ${b(count(M, "mistake"))} in ${count(r.ran, "pass", "passes")} the network has all ${num(N)} sentences right, and was given no pass more to show it.`
        : `After ${b(count(M, "mistake"))} in ${count(r.ran, "pass", "passes")} the network still has ${b(`${num(N - end)} of ${num(N)} sentences wrong`)}: it was given no more passes.`;
    ps.push(`<p class="pg-said">${how}</p>`);
    ps.push(`<p class="pg-proof">The text is divided into ${b(`${r.k} parts`)}${r.k < r.asked ? `, not the ${r.asked} asked for: a part needs two sentences` : ""}, cut ${r.by === "paragraphs" ? "at its paragraph breaks nearest the even places" : "at even places, sentence by sentence"}. `
      + `${N < r.n ? `Of its ${num(r.n)} sentences the play reads ${num(N)}, each part's share of them, ` : `Its ${count(N, "sentence")} are read `}in the order of their draws by a network of one layer that starts at nought: ${num(r.terms)} inputs, ${r.terms < r.all ? `the commonest of the text's ${num(r.all)} terms, ` : "a term each, "}and ${r.k} outputs. `
      + `The mistakes came ${per.length > 3 ? `${num(per[0])} in the first pass and ${per.at(-1) ? num(per.at(-1)) : "none"} in the last` : list(per.map((n, p) => `${n ? num(n) : "none"} in pass ${p + 1}`))}, and moved ${b(`${num(r.changed)} of its ${num(r.k * r.terms + r.k)} weights`)}.</p>`);
    const [last, mean] = r.tests;
    ps.push(`<p class="pg-proof">The test, on sentences the networks never read: the last weights have ${b(`${num(last.right)} of ${num(N)}`)} right, the averaged weights ${b(num(mean.right))}, and counting ${b(num(r.counted.right))}. ${last.wins + last.losses === 0 ? "The last weights and counting are right and wrong on the very same sentences: nothing here tells the two apart" : `Against counting the last weights win ${num(last.wins)} and lose ${num(last.losses)}, a split that chance alone makes with probability ${chance(last)}: ${apart(last) ? "the two differ" : "nothing here tells the two apart"}`}.</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in whole numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.parts && c.run && c.curve && c.held && c.score, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in whole numbers, with nothing of fastwsp's: ${mark(c.parts, "the parts, the order and the hands")}, ${mark(c.run, "every mistake and every weight")}, ${mark(c.curve, "the sentences right after each mistake")}, ${mark(c.held, "every answer of the test")}, ${mark(c.score, "the test's sums and its chance")}.</p>`);
  }
  return ps.join("\n");
}
