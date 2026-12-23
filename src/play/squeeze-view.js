// What Squeeze the words shows of a run, as markup: the slots a square each, the text with what the squeeze did to
// each sentence, the table of every number of slots, one sentence slot by slot, and the answer. The build writes it
// into the page for the run the page opens with (tools/pages.mjs), so the page reads whole before any script runs,
// and the page writes it again for every run and every move of the slots (squeeze-page.js): one source, so the two
// cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { parted, lead } from "./weigh.js";
import { chance, apart } from "./learn-view.js";
import { FOLDS, SLOTS, slotIn, salted, weightsOf, pulls, inBits, hexOf } from "./squeeze.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const some = (xs, most = 6) => (xs.length > most ? `${xs.slice(0, most).join(", ")} and ${num(xs.length - most)} more` : list(xs));
export const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const bits = (r, units) => inBits(r, units).toFixed(2);
const bitsSay = (r, units) => { const b = bits(r, units); return `${b} ${b === "1.00" ? "bit" : "bits"}`; };
export const partName = (c) => `part ${c + 1}`;
export const GRID_MOST = 1024;                      // the most slots drawn, a square each
export const NAMED_MOST = 8;                        // the most words of a slot named in a line
export const HASH_BITS = Math.log2(SLOTS[SLOTS.length - 1]);   // the last bits of a hash that are shown: as many as the most slots take
// the part a sentence of the text is in
export const partAt = (r, s) => { let c = 0; while (c + 1 < r.k && r.starts[c + 1] <= s) c++; return c; };
// where a part's sentences end
const endOfPart = (r, c) => (c + 1 < r.k ? r.starts[c + 1] : r.n);
// how many bits of a hash a number of slots reads
export const bitsOf = (slots) => Math.log2(slots);
// a number of slots, said
export const slotsSay = (slots) => count(slots, "slot");

// the run in a line, at the level shown: how many sentences the squeezed network has right, and every word its own
export function sumSays(r, i) {
  if (!r.k) return "too short to divide";
  return `${num(r.at[i].right)} of ${count(r.n, "sentence")} right · every word its own: ${num(r.own.right)}`;
}

// ---------------------------------------------------------------- the slots
// how deep a slot is tinted: by how many bits it leans to one part over the next
export const depthOf = (r, units) => { const b = inBits(r, units); return b >= 2 ? 4 : b >= 1 ? 3 : b >= 0.5 ? 2 : b > 0 ? 1 : 0; };
// The slots at a level, a square each, as far as GRID_MOST: in each, how many words fall in it, and the square
// tinted by how far the slot leans to one part. `R` is the level read (reading), `at` the slot stood at.
export function gridHtml(r, R, at = -1) {
  const n = Math.min(R.slots, GRID_MOST), cells = [];
  for (let j = 0; j < n; j++) {
    const m = R.of[j].length;
    cells.push(`<li class="sq-c${m ? ` b${depthOf(r, R.slot.by[j])}` : " e"}${j === at ? " on" : ""}" data-j="${j}">${m ? num(m) : ""}</li>`);
  }
  return `<ol class="sq-grid${R.slots > 256 ? " dense" : ""}" data-slots="${R.slots}">${cells.join("")}</ol>`;
}
// what stands in the grid's place where the text is too short to divide
export const NONE = `<p class="pg-none">The text is too short to divide into parts, so there is no network to squeeze. Load a longer text.</p>`;
// under the grid: what the squeeze did to the words at this level
export function gridSays(r, R) {
  const drawn = R.slots > GRID_MOST ? ` The first ${num(GRID_MOST)} of the ${num(R.slots)} slots are drawn; the play counts them all.` : "";
  return `${count(r.terms, "word")} in ${slotsSay(R.slots)}: ${num(R.used)} ${R.used === 1 ? "holds" : "hold"} a word, the fullest ${num(R.most)}, and in ${num(R.meet)} of them words that lean to different parts meet. `
    + `${num(R.kept)} of the words fall in a slot that leans the way they lean on their own; ${num(R.lost)} are outweighed in theirs.${drawn}`;
}
// what the grid says to a reader who cannot see it
export const gridLabel = (r, R) => `The ${num(R.slots)} slots, a square each, numbered from 0: ${num(R.used)} hold a word, the fullest ${num(R.most)}.`;
// a word with the part it leans to on its own, as a slot's line names it
const leaning = (W, R, t) => `${esc(W.shown[t])} (${R.word.to[t] + 1})`;
// What is read out of a slot: its words, each with the part it leans to on its own, the part the slot leans to and
// by how much, and how many of its words lean that way.
export function slotSays(W, r, R, j) {
  if (!(j >= 0 && j < R.slots)) return ["", "Point at a slot, or press one, to read which words share it. Press a word in the list of words to find its slot."];
  const ts = R.of[j], name = `Slot ${num(j)}`;
  if (!ts.length) return [name, ` is empty: none of the text's ${count(r.terms, "word")} falls in it.`];
  const to = R.slot.to[j], with_ = ts.filter((t) => R.word.to[t] === to).length;
  const leans = R.slot.by[j] > 0 ? `It leans to ${partName(to)} by ${bitsSay(r, R.slot.by[j])}` : `It leans to no part`;
  const says = ts.length === 1 ? `${leans}, as its one word does.` : R.slot.by[j] > 0 ? `${leans}: ${with_ === ts.length ? "all its words lean that way" : `${num(with_)} of its ${num(ts.length)} words lean that way`} on their own.` : `${leans}.`;
  return [name, ` holds ${count(ts.length, "word")}: ${some(ts.map((t) => leaning(W, R, t)), NAMED_MOST)}. ${says}`];
}
// a hash's last bits, the ones a number of slots reads set apart: the slot is those bits read as a number
export function endOfHash(r, t, slots) {
  const all = r.low[t].toString(2).padStart(32, "0").slice(-HASH_BITS), n = bitsOf(slots);
  return [all.slice(0, HASH_BITS - n), all.slice(HASH_BITS - n)];
}
// What is read out of a word picked: what is hashed for it (its stem, after the way's number where the way is not
// the first), its hash, the bits of it the slots read, and the slot that makes.
export function wordSays(W, r, R, t) {
  const j = slotIn(r.low[t], R.slots), n = bitsOf(R.slots), [, read] = endOfHash(r, t, R.slots), [, rest] = slotSays(W, r, R, j);
  return [`“${W.shown[t]}”`, ` is hashed as ${salted(r.way, W.terms[t])}: ${hexOf(r, t)}. ${n === 1 ? "Its last bit" : `Its last ${num(n)} bits`}, ${read}, ${n === 1 ? "is" : "are"} ${num(j)}: slot ${num(j)}, which${rest}`];
}

// ---------------------------------------------------------------- the text
// What the squeeze did to a sentence: nothing to say where both networks give it to its own part; won where the
// squeezed one does and every word its own does not; lost, and to where, the other way about; and wrong either way.
export function markOf(own, to, alone) {
  if (to === own) return alone === own ? { cls: "", says: "" } : { cls: " won", says: "won" };
  if (alone === own) return { cls: " no", says: to < 0 ? "lost · no answer" : `lost → ${partName(to)}` };
  return { cls: " mute", says: "wrong either way" };
}
// The text as the test sees it: its parts one after another, each sentence a span that can be picked, as far as the
// page draws it (SHOWN). What the squeeze did to a sentence is set on its span as a class and a few words
// (`data-says`, drawn by the page's styles), so the page changes them without writing the text again. Gives the
// markup, what to say of a text not all drawn, and how many sentences are drawn.
export function textHtml(W, r, i, at = -1) {
  const out = [], part = r.k ? parted(r.starts, r.n) : null;
  let words = 0, s = 0;
  const sentence = (j) => {
    const m = r.k ? markOf(part[j], r.at[i].to[j], r.own.to[j]) : { cls: "", says: "" };
    return `<span class="ws${m.cls}${j === at ? " on" : ""}" data-s="${j}"${m.says ? ` data-says="${m.says}"` : ""}>${esc(W.sentences[j])}</span>`;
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
  return [out.join("\n"), s < W.sentences.length ? `The first ${num(s)} of the text's ${num(W.sentences.length)} sentences are drawn; the play counts and answers them all.` : "", s];
}
// what the two networks say of a sentence of the text, whether or not it is the one in view
export function sentenceSays(r, i, s) {
  const own = partAt(r, s), to = r.at[i].to[s], alone = r.own.to[s], said = (c) => (c < 0 ? "no answer" : c === own ? `${partName(c)}, right` : `${partName(c)}, wrong`);
  return [`Sentence ${num(s + 1)}`, ` is of ${partName(own)}. In ${slotsSay(r.at[i].slots)}: ${said(to)}. Every word its own: ${said(alone)}.`];
}

// ---------------------------------------------------------------- the curve
// what the exact test makes of a level against every word its own, in a few words
export const testSays = (x) => (x.wins + x.losses === 0 ? "no sentence differs" : `chance ${chance(x)}`);
// A row for each number of slots: its weights, how many sentences it has right, how many it loses and wins against
// every word its own, and the chance of a split that uneven. The same again in a row of its own, which a narrow
// table shows in place of the columns. The last row is every word its own.
export function rowsHtml(r, i) {
  if (!r.k) return `<tr class="pg-norow"><td colspan="6">The text is too short to divide into parts: each part needs two sentences, one to count while the other is held out.</td></tr>`;
  const rows = r.at.map((x, l) => {
    const on = l === i;
    return `<tr data-level="${l}"${on ? ` class="hot"` : ""}><td><button type="button" class="pg-pick" data-level="${l}" aria-pressed="${on}">${num(x.slots)}</button></td>`
      + `<td class="n pg-wide">${num(weightsOf(r, x.slots))}</td><td class="n">${num(x.right)} <small>of ${num(r.n)}</small></td><td class="n pg-wide">${num(x.losses)}</td><td class="n pg-wide">${num(x.wins)}</td><td class="n pg-wide">${x.wins + x.losses ? chance(x) : "–"}</td></tr>\n`
      + `<tr class="pg-facts" data-level="${l}"><td colspan="6">${count(weightsOf(r, x.slots), "weight")} · ${num(x.losses)} lost, ${num(x.wins)} won: ${testSays(x)}</td></tr>`;
  });
  rows.push(`<tr class="sq-own"><td>every word its own</td><td class="n pg-wide">${num(weightsOf(r, r.terms))}</td><td class="n">${num(r.own.right)} <small>of ${num(r.n)}</small></td><td class="n pg-wide">–</td><td class="n pg-wide">–</td><td class="n pg-wide">–</td></tr>\n`
    + `<tr class="pg-facts sq-own"><td colspan="6">${count(weightsOf(r, r.terms), "weight")}, one for each of ${count(r.terms, "word")} in each part</td></tr>`);
  return rows.join("\n");
}
// what the curve says to a reader who cannot see it
export const curveSays = (r) => (r.k ? `The sentences right at each number of slots: ${r.at.map((x) => `${num(x.slots)} slots ${num(x.right)}`).join(", ")}; every word its own ${num(r.own.right)}, of ${num(r.n)}.` : "");
// what is read out of a level on the curve
export function levelSays(r, i) {
  const x = r.at[i];
  return [`${num(x.slots)} slots`, `: ${num(x.right)} of ${count(r.n, "sentence")} right, ${num(x.wrong)} wrong${x.none ? `, ${num(x.none)} not answered` : ""}, with ${count(weightsOf(r, x.slots), "weight")}. Against every word its own the squeeze loses ${num(x.losses)} and wins ${num(x.wins)}${x.wins + x.losses ? `: ${testSays(x)}` : ""}.`];
}

// ---------------------------------------------------------------- the sentence in view
// the sentence in view, named
export const whatOf = (v) => `sentence ${num(v.s + 1)}`;
// A sentence's answers up the levels, a button each: the number of slots and the part answered, right or wrong; and
// last, every word its own. A button moves the slots there.
export function ladderHtml(r, v, i) {
  const own = partAt(r, v.s), said = (to) => (to < 0 ? "none" : `${to + 1}`), cls = (to) => (to === own ? "ok" : to < 0 ? "mute" : "no");
  const steps = v.at.map((x, l) => `<li><button type="button" class="sq-step ${cls(x.to)}" data-level="${l}" aria-pressed="${l === i}" aria-label="${num(x.slots)} slots: ${x.to < 0 ? "no answer" : `${partName(x.to)}, ${x.to === own ? "right" : "wrong"}`}"><b>${num(x.slots)}</b><span>${x.to === own ? "✓" : "✗"} ${said(x.to)}</span></button></li>`);
  steps.push(`<li class="sq-alone ${cls(v.own.to)}"><b>own</b><span>${v.own.to === own ? "✓" : "✗"} ${said(v.own.to)}</span></li>`);
  return steps.join("");
}
// The sentence in view slot by slot at a level, a row a counted word in the order they stand: the word, the end of
// its hash with the bits the slots read set apart, its slot, the other words of the text that share the slot, and
// what the slot's weight adds, in the network that never read the sentence.
export function wordsHtml(W, r, R, v, i) {
  const ps = pulls(W, r, i, v.s);
  if (!ps.length) return `<tr class="pg-norow"><td colspan="5">No word of this sentence is counted: the parts' own sizes alone decide.</td></tr>`;
  return ps.map(({ t, id, pull }) => {
    const [rest, read] = endOfHash(r, t, R.slots), others = R.of[id].filter((u) => u !== t);
    let best = 0;
    for (let c = 1; c < pull.length; c++) if (pull[c] > pull[best]) best = c;
    const adds = pull[best] > 0.005 ? `${partName(best)} +${pull[best].toFixed(2)}` : "nowhere";
    const shares = others.length ? some(others.map((u) => esc(W.shown[u])), 3) : "no other word";
    return `<tr data-t="${t}"><td><button type="button" class="pg-pick" data-t="${t}">${esc(W.shown[t])}</button></td><td class="sq-hash pg-wide">…${rest}<b>${read}</b></td><td class="n">${num(id)}</td><td class="pg-wide sq-with">${shares}</td><td class="sq-adds">${adds}</td></tr>\n`
      + `<tr class="pg-facts" data-t="${t}"><td colspan="5">shares its slot with ${shares}</td></tr>`;
  }).join("\n");
}
// The sentence in view in a sentence: whose it is, what the squeezed network makes of it and by how much, and what
// every word its own makes of it. `strong` wraps what is to stand out.
export function viewSays(r, v, i, strong = (s) => s) {
  const own = partAt(r, v.s), x = v.at[i], out = x.out.map(Number), { best, by } = lead(out, 0, r.k);
  let next = -1;
  for (let c = 0; c < r.k; c++) if (c !== best && (next < 0 || out[c] > out[next])) next = c;
  const squeezed = x.to < 0 ? (by > 0 ? `has ${partName(best)} ahead of ${partName(next)} by ${bitsSay(r, by)}, a lead the rounding could have made: ${strong("no answer")}` : `has ${partName(best)} and ${partName(next)} level: ${strong("no answer")}`)
    : `gives it to ${strong(partName(x.to))}, ${bitsSay(r, by)} ahead of ${partName(next)}: ${x.to === own ? "right" : strong("wrong")}`;
  const alone = v.own.to < 0 ? "no answer" : `${partName(v.own.to)}, ${v.own.to === own ? "right" : "wrong"}`;
  return `Sentence ${num(v.s + 1)} is of ${partName(own)}. Squeezed into ${slotsSay(x.slots)}, the network counted without it ${squeezed}. With every word its own: ${alone}.`;
}

// ---------------------------------------------------------------- the answer
// What was found, in words: the squeeze at the level shown, what it did to the words, how it stands against every
// word its own, the parts and the test, the sentence in view, and the second count (`c`: undefined while it counts,
// else what it said).
export function answerHtml(W, r, R, i, c) {
  const ps = [], b = (s) => `<b>${s}</b>`;
  if (!r.k) ps.push(`<p class="pg-said">The text is ${count(r.n, "sentence")}: too short to divide into parts. Each part needs two sentences, one to count while the other is held out. Load a longer text.</p>`);
  else {
    const x = r.at[i];
    ps.push(`<p class="pg-said">Squeezed into ${b(slotsSay(x.slots))}, the network gives ${b(`${num(x.right)} of ${count(r.n, "sentence")}`)} to ${r.n === 1 ? "its" : "their"} own part. With every word its own weight it gives ${b(num(r.own.right))}. It has ${count(weightsOf(r, x.slots), "weight")}, against ${num(weightsOf(r, r.terms))}.</p>`);
    ps.push(`<p class="pg-proof">${gridSays(r, R)}</p>`);
    ps.push(`<p class="pg-proof">Sentence by sentence against every word its own, the squeeze loses ${b(num(x.losses))} and wins ${b(num(x.wins))}. ${x.wins + x.losses ? `Were the squeeze to make no difference, a split that uneven would come about with chance ${chance(x)}: ${apart(x) ? "the test tells the two networks apart" : "too little to tell the two networks apart"}.` : "The two networks answer every sentence alike."}</p>`);
    ps.push(`<p class="pg-proof">${viewSays(r, r.view, i, b)}</p>`);
    ps.push(`<p class="pg-proof">The text is divided into ${b(`${r.k} parts`)}${r.k < r.asked ? `, not the ${r.asked} asked for: a part needs two sentences` : ""}, cut ${r.by === "paragraphs" ? "at its paragraph breaks nearest the even places" : "at even places, sentence by sentence"}: ${some(Array.from({ length: r.k }, (_, c) => `sentences ${num(r.starts[c] + 1)} to ${num(endOfPart(r, c))}`), 8)}. `
      + `The test: the sentences are dealt into ${FOLDS} hands, and each is answered by a network counted without its hand. A lead the rounding could have made is no answer.</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in whole numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.parts && c.hash && c.weights && c.answers && c.score && c.view, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in whole numbers, with nothing of fastwsp's: ${mark(c.parts, "the parts, the deal and each part's counts")}, ${mark(c.hash, "every word's hash and every slot's words")}, ${mark(c.weights, "every weight of every network")}, ${mark(c.answers, "every sentence's answer at every number of slots")}, ${mark(c.score, "the squeeze against every word its own")}, ${mark(c.view, "the sentence weighed")}.</p>`);
  }
  return ps.join("\n");
}
