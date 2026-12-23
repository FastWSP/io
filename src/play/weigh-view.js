// What Weigh the words shows of a run, as markup: the scale a sentence is weighed on word by word, the text with what
// the test says of each sentence, the words that tell the parts apart, the table of the margins, and the answer. The
// build writes it into the page for the run the page opens with (tools/pages.mjs), so the page reads whole before any
// script runs, and the page writes it again for every run (weigh-page.js): one source, so the two cannot differ.
// Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { MARGINS, FOLDS, TOLD_MOST, value, answer, lead, marginOf, parted, sums, leans, telling, countsOf, inBits } from "./weigh.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const some = (xs, most = 6) => (xs.length > most ? `${xs.slice(0, most).join(", ")} and ${num(xs.length - most)} more` : list(xs));
const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const d3 = (x) => x.toFixed(3);
// a lead or a weight in bits, as it is shown: two places
export const bits = (r, units) => inBits(r, units).toFixed(2);
const bitsSay = (r, units) => { const b = bits(r, units); return `${b} ${b === "1.00" ? "bit" : "bits"}`; };
export const partName = (c) => `part ${c + 1}`;
export const marginOfId = (id) => MARGINS.find((m) => m.id === id) || MARGINS[0];
export const ROW = 24;                              // a row of the scale, in pixels: a word a row
export const ROWS_MOST = 60;                        // the most words of a sentence the scale draws a row for
export const PLOT = 1000;                           // the scale's own width, whatever the screen's: it is stretched to fit
const rowOf = (r, id) => (r.rows || []).find((x) => x.id === id);
// the part a sentence of the text is in
export const partAt = (r, s) => { let c = 0; while (c + 1 < r.k && r.starts[c + 1] <= s) c++; return c; };
// how many of a sentence's words are terms
const termsIn = (W, s) => { let n = 0; for (let i = W.first[s]; i < W.first[s + 1]; i++) if (W.term[i] >= 0) n++; return n; };
// where a part's sentences end
const endOfPart = (r, c) => (c + 1 < r.k ? r.starts[c + 1] : r.n);

// the test in a line: how many sentences are answered under the margin shown, and how many of the answers are wrong
export function sumSays(r, margin) {
  const x = rowOf(r, margin);
  if (!x) return "too short to divide";
  return `${num(x.right + x.wrong)} of ${count(r.n, "sentence")} answered · ${num(x.wrong)} wrong`;
}
// what the test says of every sentence under a margin: the part answered, or -1 for none
export function verdicts(W, r, margin) {
  const to = new Int8Array(r.n);
  for (let s = 0; s < r.n; s++) to[s] = answer(r.held, s * r.k, r.k, marginOf(margin, termsIn(W, s)));
  return to;
}

// ---------------------------------------------------------------- the sentence in view
// The sentence weighed, at its end: each part's score, the part that leads and the next, by how much (units), the
// part a sentence of the text is in (own, -1 for one typed), and the answer under a margin (to, -1 for none).
export function endOf(r, v, margin) {
  return endFrom(r, v.out.map(Number), v.s >= 0 ? partAt(r, v.s) : -1, v.decided[MARGINS.findIndex((m) => m.id === margin)] ?? -1);
}
function endFrom(r, out, own, to) {
  const { best, by } = lead(out, 0, r.k);
  let next = -1;
  for (let c = 0; c < r.k; c++) if (c !== best && (next < 0 || out[c] > out[next])) next = c;
  return { out, best, next, by, own, to };
}
// the same of any sentence of the text, from the scores the test gave it: no run is needed to say what the test said
export const heldEnd = (W, r, s, margin) => endFrom(r, Array.from(r.held.subarray(s * r.k, (s + 1) * r.k)), partAt(r, s), answer(r.held, s * r.k, r.k, marginOf(margin, termsIn(W, s))));
// the sentence in view, named
export const whatOf = (v) => (v.s >= 0 ? `sentence ${num(v.s + 1)}` : "what you typed");
// The words of the sentence in view, in the order they stand: each as written, with its term, or -1 for a word that
// is no term and -2 for a term this text does not hold. A sentence of the text whose words are not located
// (words.js) gives its terms alone, each as the text most often writes it.
export function wordsOf(W, v) {
  if (!(v.s >= 0)) return (v.words || []).map(([w, t]) => [w, t]);
  const out = [], text = W.sentences[v.s];
  for (let i = W.first[v.s]; i < W.first[v.s + 1]; i++) {
    const t = W.term[i], at = W.at[i];
    if (at >= 0) out.push([text.slice(at, at + W.len[i]), t]);
    else if (t >= 0) out.push([W.shown[t], t]);
  }
  return out;
}
// The scale's rows: the first before any word, where the parts' own sizes stand alone, then one a word, as far as
// ROWS_MOST words, and where the sentence is longer a last row for the rest. For each row, each part's score so far
// (steps, in units), the same against the mean of the parts in bits (rel), and what the row's word added against
// that mean (pull).
export function scaleOf(W, r, v) {
  const words = wordsOf(W, v), cut = words.length > ROWS_MOST, shown = cut ? words.slice(0, ROWS_MOST) : words;
  const steps = sums(r, shown.map(([, t]) => t), v.s), labels = [["no word yet", -3], ...shown];
  if (cut) { steps.push(v.out.map(Number)); labels.push([`and ${count(words.length - ROWS_MOST, "more word")}`, -4]); }
  const rel = steps.map((row) => { const mean = row.reduce((a, b) => a + b, 0) / row.length; return row.map((x) => (x - mean) / 2 ** r.f); });
  const pull = rel.map((row, i) => row.map((x, c) => (i ? x - rel[i - 1][c] : x)));
  return { labels, steps, rel, pull, cut };
}
// what a row's word did, in a few words: the part it pulls towards most and by how many bits against the mean
function pullSays(sc, i) {
  const [, t] = sc.labels[i], p = sc.pull[i];
  if (t === -1) return "left out";
  if (t === -2) return "not in the text";
  let best = 0;
  for (let c = 1; c < p.length; c++) if (p[c] > p[best]) best = c;
  if (!(p[best] > 0.005)) return i ? "pulls nowhere" : "level";
  return `${partName(best)} +${p[best].toFixed(2)}`;
}
// The scale as markup: the words down its left, a row each; the plot, a line a part, drawn on a width of its own and
// stretched to the place it has; and at the right what each word did. The part that leads at the end, the next, and
// the sentence's own part are drawn apart from the rest. Under a margin wider than nothing, a band at the foot
// reaches from the leader back by the margin: the next part inside it is no answer. `at` is the row picked.
export function scaleHtml(W, r, v, margin, at = -1) {
  const sc = scaleOf(W, r, v), e = endOf(r, v, margin), n = sc.labels.length, H = n * ROW + 16;
  let lo = Math.min(...sc.rel.flat()), hi = Math.max(...sc.rel.flat());
  if (hi - lo < 0.5) { const mid = (hi + lo) / 2; lo = mid - 0.25; hi = mid + 0.25; }
  const pad = (hi - lo) * 0.06, range = hi - lo + 2 * pad, x = (b) => ((PLOT * (b - lo + pad)) / range).toFixed(1), y = (i) => ROW * i + ROW / 2;
  const g = [];
  for (let i = 0; i < n; i++) g.push(`<rect class="wr${i === at ? " on" : ""}" data-i="${i}" x="0" y="${ROW * i}" width="${PLOT}" height="${ROW}"/>`);
  g.push(`<line class="wz" x1="${x(0)}" x2="${x(0)}" y1="0" y2="${n * ROW}" vector-effect="non-scaling-stroke"/>`);
  const m = marginOf(margin, v.tokens) / 2 ** r.f, last = sc.rel[n - 1];
  if (m >= range / 200) g.push(`<rect class="wm" x="${x(Math.max(lo - pad, last[e.best] - m))}" y="${ROW * (n - 1) + 3}" width="${(x(last[e.best]) - x(Math.max(lo - pad, last[e.best] - m))).toFixed(1)}" height="${ROW - 6}"/>`);
  const cls = (c) => `${c === e.best ? " lead" : c === e.next ? " next" : ""}${c === e.own ? " own" : ""}`;
  const order = Array.from({ length: r.k }, (_, c) => c).sort((a, b) => (a === e.best) - (b === e.best) || (a === e.next) - (b === e.next) || (a === e.own) - (b === e.own));
  for (const c of order) {
    g.push(`<polyline class="wl${cls(c)}" data-c="${c}" points="${sc.rel.map((row, i) => `${x(row[c])},${y(i)}`).join(" ")}" vector-effect="non-scaling-stroke"/>`);
    if (cls(c)) g.push(`<path class="wd${cls(c)}" d="${sc.rel.map((row, i) => `M${x(row[c])} ${y(i)}h0`).join("")}" vector-effect="non-scaling-stroke"/>`);
  }
  // a bar at the foot, a round number of bits long, says how wide the plot is
  const bar = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((b) => b <= range / 4).pop() || 0.1, bw = (PLOT * bar) / range;
  g.push(`<path class="wb" d="M8 ${H - 11}v6M8 ${H - 8}h${bw.toFixed(1)}M${(8 + bw).toFixed(1)} ${H - 11}v6" vector-effect="non-scaling-stroke"/>`);
  const word = ([w, t], i) => `<li class="wg-w${t === -1 ? " nt" : t === -2 ? " un" : t < -2 ? " base" : ""}${i === at ? " on" : ""}" data-i="${i}"${t >= 0 ? ` data-t="${t}"` : ""}>${esc(w)}</li>`;
  const pulls = sc.labels.map(([, t], i) => `<li class="${t === -1 || t === -2 ? "nt" : ""}${i === at ? " on" : ""}" data-i="${i}">${i || r.k ? esc(i ? pullSays(sc, i) : "the parts' sizes") : ""}</li>`);
  return `<div class="wg" data-rows="${n}">
<ol class="wg-words">${sc.labels.map(word).join("")}<li class="wg-foot">the bar: ${bar} ${bar === 1 ? "bit" : "bits"}</li></ol>
<svg class="wg-plot" viewBox="0 0 ${PLOT} ${H}" height="${H}" preserveAspectRatio="none" aria-hidden="true">${g.join("")}</svg>
<ol class="wg-pulls">${pulls.join("")}</ol>
</div>
<p class="pg-cap wg-ends">${endsSays(r, v, margin)}</p>`;
}
// what stands in the scale's place where the text is too short to divide
export const NONE = `<p class="pg-none">The text is too short to divide into parts, so there is nothing to weigh a sentence against. Load a longer text.</p>`;
// where the weighing ends, in words: the part that leads, and each other part by how far it is behind
export function endsSays(r, v, margin) {
  const e = endOf(r, v, margin), order = Array.from({ length: r.k }, (_, c) => c).sort((a, b) => e.out[b] - e.out[a] || a - b);
  const own = (c) => (c === e.own ? " (its own)" : "");
  return `At the end <b>${partName(order[0])}</b>${own(order[0])} ${e.by > 0 ? "leads" : "stands first"}; `
    + `${order.slice(1).map((c, i) => `${partName(c)}${own(c)} ${i ? "" : "is "}${bits(r, e.out[order[0]] - e.out[c])}${i ? "" : " bits behind"}`).join(", ")}.`;
}
// what the scale says to a reader who cannot see it
export function scaleSays(W, r, v, margin) {
  const e = endOf(r, v, margin), words = wordsOf(W, v);
  return `${whatOf(v)[0].toUpperCase()}${whatOf(v).slice(1)} weighed word by word, ${count(words.length, "word")}, a line for each of the ${r.k} parts: at the end ${partName(e.best)} ${e.by > 0 ? `leads ${partName(e.next)} by ${bitsSay(r, e.by)}` : `and ${partName(e.next)} stand level`}.`;
}
// What is read out of a row picked on the scale: what the word is to the text, what it adds to each part against the
// mean of the parts, and who leads once it is read.
export function rowSays(W, r, v, i) {
  const sc = scaleOf(W, r, v);
  if (!(i >= 0 && i < sc.labels.length)) return ["", "Press a word on the scale to see what it adds to each part."];
  const [w, t] = sc.labels[i], row = sc.steps[i], { best, by } = lead(row, 0, r.k), p = sc.pull[i];
  let next = -1;
  for (let c = 0; c < r.k; c++) if (c !== best && (next < 0 || row[c] > row[next])) next = c;
  const stands = by > 0 ? `${partName(best)} leads ${partName(next)} by ${bitsSay(r, by)}` : `${partName(best)} and ${partName(next)} stand level`;
  if (t === -3) return ["Before any word", `, each part has its share of the text's sentences and nothing else: ${stands}.`];
  if (t === -4) return [`The rest of the sentence`, `, ${w.replace(/^and /, "")}, is weighed and not drawn word by word: at its end ${stands}.`];
  if (t === -1) return [`“${w}”`, ` is left out: the stop list holds it, or it is one character. It adds nothing, and ${stands}.`];
  if (t === -2) return [`“${w}”`, ` is not a word of this text, so the network has no weight for it. It adds nothing, and ${stands}.`];
  const order = Array.from({ length: r.k }, (_, c) => c).sort((a, b) => p[b] - p[a] || a - b), sign = (x) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(2)}`;
  if (!(p[order[0]] > 0.005)) return [`“${w}”`, ` weighs alike towards every part. After it ${stands}.`];
  return [`“${w}”`, ` weighs most towards ${partName(order[0])}: ${sign(p[order[0]])} bits against the mean of the parts (${order.slice(1).map((c) => `${partName(c)} ${sign(p[c])}`).join(", ")}). After it ${stands}.`];
}
// The sentence in view in a sentence: whose it is, who leads at its end and by how much, and what the margin makes
// of that. `strong` wraps what is to stand out.
export function viewSays(r, v, margin, strong = (s) => s) {
  const e = endOf(r, v, margin), text = v.s >= 0;
  return saysOf(r, e, margin, text ? `Sentence ${num(v.s + 1)} is of ${partName(e.own)}. The network counted without it` : "What you typed, weighed by the network counted on the whole text,", text, strong);
}
// what the test says of a sentence of the text, whether or not it is on the scale: its name, and the rest
export const sentenceSays = (W, r, s, margin) => [`Sentence ${num(s + 1)}`, saysOf(r, heldEnd(W, r, s, margin), margin, ` is of ${partName(partAt(r, s))}. The network counted without it`, true)];
function saysOf(r, e, margin, who, text, strong = (s) => s) {
  const m = marginOfId(margin);
  if (!(e.by > 0)) return `${who} has ${partName(e.best)} and ${partName(e.next)} level: ${strong("no answer")}.`;
  if (e.to < 0) return `${who} has ${partName(e.best)} ahead of ${partName(e.next)} by ${bitsSay(r, e.by)}, ${m.bits ? `not the ${m.name} asked for` : "a lead the rounding could have made"}: ${strong("no answer")}.`;
  return `${who} gives it to ${strong(partName(e.to))}, ${bitsSay(r, e.by)} ahead of ${partName(e.next)}${text ? `: ${e.to === e.own ? "right" : `${strong("wrong")}`}` : ""}.`;
}

// ---------------------------------------------------------------- the text
// The text as the test sees it: its parts one after another, each sentence a span that can be picked, as far as the
// page draws it (SHOWN). What the test says of a sentence is set on its span as a class and a few words (`data-says`,
// drawn by the page's styles), so the page changes them without writing the text again and the text read without its
// styles is the text. Gives the markup, what to say of a text not all drawn, and how many sentences are drawn.
export function textHtml(W, r, margin, at = -1) {
  const out = [], to = r.k ? verdicts(W, r, margin) : null, part = r.k ? parted(r.starts, r.n) : null;
  let words = 0, s = 0;
  const sentence = (i) => {
    const m = to ? markOf(part[i], to[i]) : { cls: "", says: "" };
    return `<span class="ws${m.cls}${i === at ? " on" : ""}" data-s="${i}"${m.says ? ` data-says="${m.says}"` : ""}>${esc(W.sentences[i])}</span>`;
  };
  const more = () => s < W.sentences.length && s < SHOWN.sentences && words < SHOWN.words;
  if (!r.k) {
    const all = [];
    while (more()) { all.push(sentence(s)); words += W.first[s + 1] - W.first[s]; s++; }
    out.push(`<p class="tx">${all.join(" ")}</p>`);
  } else for (let c = 0; c < r.k && more(); c++) {
    const end = endOfPart(r, c), own = [];
    while (s < end && more()) { own.push(sentence(s)); words += W.first[s + 1] - W.first[s]; s++; }
    out.push(`<section class="wp" data-c="${c}"><p class="wp-h"><b>Part ${c + 1}</b> <span>sentences ${num(r.starts[c] + 1)} to ${num(end)} · ${count(r.tokens[c], "word")} counted</span></p>\n<p class="tx">${own.join(" ")}</p></section>`);
  }
  return [out.join("\n"), s < W.sentences.length ? `The first ${num(s)} of the text's ${num(W.sentences.length)} sentences are drawn; the play counts and weighs them all.` : "", s];
}
// what stands on a sentence: nothing where the test answers right, the part it answers where that is wrong, and that
// it gives no answer
export const markOf = (own, to) => (to === own ? { cls: "", says: "" } : to < 0 ? { cls: " mute", says: "no answer" } : { cls: " no", says: `→ ${partName(to)}` });

// ---------------------------------------------------------------- the weights
// The words that tell the parts apart best, a row each: the word, a button that puts it on the scale; the part it
// leans to and by how many bits over the next part; and how often it stands in each part.
export function weightsHtml(W, r, most = TOLD_MOST) {
  if (!r.k) return `<tr class="pg-norow"><td colspan="4">The text is too short to divide into parts.</td></tr>`;
  const ts = telling(W, r, most), of = countsOf(W, r, ts), { to, by } = leans(r);
  return ts.map((t, i) => `<tr data-t="${t}"><td><button type="button" class="pg-pick" data-t="${t}">${esc(W.shown[t])}</button></td>`
    + `<td>${by[t] > 0 ? partName(to[t]) : "no part"}</td><td class="n">${bits(r, by[t])}</td><td class="n pg-wide wt-of">${of[i].join(" · ")}</td></tr>`).join("\n");
}

// ---------------------------------------------------------------- the score
// a row for each margin: how many sentences are answered, how many right and wrong, and the risk, the share of the
// answers that are wrong, a decimal with its exact text; the same again in a row of its own, which a narrow table
// shows in place of the columns
export function rowsHtml(r, margin) {
  if (!r.rows) return `<tr class="pg-norow"><td colspan="5">The text is too short to divide into parts: each part needs two sentences, one to count while the other is held out.</td></tr>`;
  const risk = (x) => (x.risk === null ? "–" : `${d3(value(x.risk))}${x.risk.includes("/") ? ` <small>${x.risk}</small>` : ""}`);
  return r.rows.map((x) => {
    const m = marginOfId(x.id), on = x.id === margin, given = x.right + x.wrong;
    return `<tr data-margin="${x.id}"${on ? ` class="hot"` : ""}><td><button type="button" class="pg-pick" data-margin="${x.id}" aria-pressed="${on}">${esc(m.name)}</button></td>`
      + `<td class="n">${num(given)} <small>of ${num(r.n)}</small></td><td class="n pg-wide">${num(x.right)}</td><td class="n pg-wide">${num(x.wrong)}</td><td class="n pg-wide">${risk(x)}</td></tr>\n`
      + `<tr class="pg-facts" data-margin="${x.id}"><td colspan="5">${num(x.right)} right, ${num(x.wrong)} wrong: risk ${risk(x)}</td></tr>`;
  }).join("\n");
}
// The answers under a margin, part by part: a row for the part a sentence is in, a column for the part answered, and
// a last column for no answer. The diagonal is what is right.
export function gridOf(W, r, margin) {
  const to = verdicts(W, r, margin), part = parted(r.starts, r.n), of = Array.from({ length: r.k }, () => new Array(r.k + 1).fill(0));
  for (let s = 0; s < r.n; s++) of[part[s]][to[s] < 0 ? r.k : to[s]]++;
  return of;
}
export function gridHtml(W, r, margin) {
  if (!r.k) return "";
  const of = gridOf(W, r, margin), head = Array.from({ length: r.k }, (_, c) => `<th scope="col" class="n">${c + 1}</th>`).join("");
  return `<thead><tr><th scope="col">Its part</th>${head}<th scope="col" class="n">none</th></tr></thead>\n<tbody>`
    + of.map((row, c) => `<tr><th scope="row">${partName(c)}</th>${row.map((x, j) => `<td class="n${j === c ? " hit" : j === r.k ? " mute" : x ? " miss" : ""}">${x ? num(x) : "·"}</td>`).join("")}</tr>`).join("\n") + `</tbody>`;
}
// what the grid says, in a line over it
export const gridSays = (r, margin) => `Answered as, under ${esc(marginOfId(margin).name)}: a row for the part a sentence is in, a column for the part the test gives it.`;

// ---------------------------------------------------------------- the answer
// What was found, in words: the parts, the network, the test under the margin shown, the sentence in view, and the
// second count (`c`: undefined while it counts, else what it said).
export function answerHtml(W, r, margin, c) {
  const ps = [], b = (s) => `<b>${s}</b>`;
  if (!r.k) ps.push(`<p class="pg-said">The text is ${count(r.n, "sentence")}: too short to divide into parts. Each part needs two sentences, one to count while the other is held out. Load a longer text.</p>`);
  else {
    const x = rowOf(r, margin), m = marginOfId(margin), v = r.view, given = x.right + x.wrong;
    ps.push(`<p class="pg-said">${viewSays(r, v, margin, b)}</p>`);
    if (v.s < 0) {
      const words = wordsOf(W, v), mine = words.filter(([, t]) => t >= 0).length, known = [...new Set(words.filter(([, t]) => t >= 0).map(([, t]) => W.shown[t]))], un = [...new Set(words.filter(([, t]) => t === -2).map(([w]) => w))];
      ps.push(`<p class="pg-proof">Of its ${count(words.length, "word")}, ${known.length ? `${num(mine)} ${mine === 1 ? "is a word" : "are words"} of this text (${some(known.map(esc))})` : "none is a word of this text, so the parts' sizes alone decide"}${un.length ? `; ${some(un.map(esc))} ${un.length === 1 ? "is" : "are"} not in it and ${un.length === 1 ? "weighs" : "weigh"} nothing` : ""}. Common words are left out.</p>`);
    }
    ps.push(`<p class="pg-proof">The text is divided into ${b(`${r.k} parts`)}${r.k < r.asked ? `, not the ${r.asked} asked for: a part needs two sentences` : ""}, cut ${r.by === "paragraphs" ? "at its paragraph breaks nearest the even places" : "at even places, sentence by sentence"}: ${some(Array.from({ length: r.k }, (_, c) => `sentences ${num(r.starts[c] + 1)} to ${num(endOfPart(r, c))}`), 8)}. `
      + `Naive Bayes counts how often each of the text's ${count(r.terms, "term")} stands in each part, and the counts are compiled into a network of one layer: ${num(r.terms)} inputs, ${r.k} outputs, a weight a word a part, each a logarithm as a whole number of 2<sup>−${r.f}</sup> bits.</p>`);
    ps.push(`<p class="pg-proof">The test: the sentences are dealt into ${FOLDS} hands, and each is weighed by a network counted without its hand. Answering on ${esc(m.name)}, ${b(`${num(given)} of ${count(r.n, "sentence")}`)} ${given === 1 ? "is" : "are"} answered${given ? ` and ${b(`${num(x.wrong)} of the answers ${x.wrong === 1 ? "is" : "are"} wrong`)}${x.wrong ? `, a risk of ${d3(value(x.risk))}${x.risk.includes("/") ? ` (${x.risk})` : ""}` : ""}` : ""}.</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in whole numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.parts && c.weights && c.held && c.score && c.view, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in whole numbers, with nothing of fastwsp's: ${mark(c.parts, "the parts, the deal and each part's counts")}, ${mark(c.weights, "every weight of every network")}, ${mark(c.held, "every sentence's scores")}, ${mark(c.score, "the answers under each margin")}, ${mark(c.view, "the sentence weighed")}.</p>`);
  }
  return ps.join("\n");
}
