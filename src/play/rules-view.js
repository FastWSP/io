// What Write the rules shows of a run, as markup: the list rule by rule with what each rule does, the network the
// list compiles to with what every unit holds at a point, the text with the rule that answers each sentence, the
// test's table, and the answer. The build writes it into the page for the run the page opens with (tools/pages.mjs),
// so the page reads whole before any script runs, and the page writes it again for every run (rules-page.js): one
// source, so the two cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { FOLDS, SUGGESTED, RULES_MOST, partAt, readLayers, valuesAt, pointAt, ruleAt, answerAt } from "./rules.js";
import { esc, num, chance, apart, partName, markOf } from "./learn-view.js";

export { esc, num, chance, apart, partName };
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
const endOfPart = (r, c) => (c + 1 < r.k ? r.starts[c + 1] : r.n);
export const NET_WIDE = 720;                        // the width the network is drawn at before the page knows its own
const HEADS_APART = 46;                             // the least the network's columns stand apart for their heads to share a line
export const NONE = "The text is too short to divide into parts.";
// the word a rule is made of, and a word short enough to stand beside its unit
export const wordOf = (W, r, c) => W.shown[r.cols[c]];
const short = (w, most) => (w.length > most ? `${w.slice(0, most - 1)}…` : w);
// a list in a line: its rules, and where every other sentence goes
export const listSays = (W, r, l) => `${l.rules.map(([c, to]) => `${wordOf(W, r, c)} → ${to + 1}`).join(", ")}${l.rules.length ? "; " : ""}any other → ${l.def + 1}`;

// ---------------------------------------------------------------- the list
// what a rule does, of the sentences it answers: how many, and how many of them rightly
export const didSays = (n, right) => (n ? `${count(n, "sentence")}, ${right === n ? (n === 1 ? "right" : "all right") : right ? `${num(right)} right` : n === 1 ? "wrong" : "none right"}` : "no sentence");
// how many of the sentences answered are answered rightly, as a sentence ends
const rightly = (n, right) => (right === n ? (n === 1 ? "rightly" : "all rightly") : right ? `${num(right)} of them rightly` : n === 1 ? "wrongly" : "none of them rightly");
// the run in a line: how many of the text's sentences the list gives their part
export const sumSays = (r) => (r.k ? `${num(r.tally.right)} of ${count(r.n, "sentence")} right` : "too short to divide");
// the parts to choose from, the one chosen selected
const partsOf = (k, on, name, live) => `<select class="rl-to" aria-label="${esc(name)}"${live ? "" : " disabled"}>${Array.from({ length: k }, (_, c) => `<option value="${c}"${c === on ? " selected" : ""}>${partName(c)}</option>`).join("")}</select>`;
// The list: a rule a row, with its word, the part it sends a sentence to, what it does, and what moves it or takes
// it out; then the row of the sentences no rule answers. `at` is the row stood at (-1 the last); `live` is false in
// the page as it is built, where nothing can be pressed yet.
export function listHtml(W, r, at = -2, live = true) {
  if (!r.k) return `<li class="rl-none">${NONE}</li>`;
  const L = r.list, R = L.rules.length, off = live ? "" : " disabled";
  const rows = L.rules.map(([c, to], i) => {
    const w = esc(wordOf(W, r, c)), [n, right] = r.tally.rules[i];
    return `<li data-i="${i}"${i === at ? ` class="on"` : ""}><span class="rl-n">${i + 1}</span><span class="rl-if">holds <b>${w}</b></span><label class="rl-then"><span>goes to</span> ${partsOf(r.k, to, `The part for a sentence that holds ${wordOf(W, r, c)}`, live)}</label><span class="rl-did${n ? "" : " rl-idle"}">${didSays(n, right)}</span>`
      + `<span class="rl-do"><button type="button" class="rl-b" data-do="up" aria-label="Move the rule on ${w} up"${i ? off : " disabled"}>↑</button><button type="button" class="rl-b" data-do="down" aria-label="Move the rule on ${w} down"${i + 1 < R ? off : " disabled"}>↓</button><button type="button" class="rl-b" data-do="drop" aria-label="Take the rule on ${w} out"${off}>×</button></span></li>`;
  });
  const [n, right] = r.tally.rest;
  rows.push(`<li class="rl-rest${at === -1 ? " on" : ""}" data-i="-1"><span class="rl-n"></span><span class="rl-if">${R ? "any other sentence" : "every sentence"}</span><label class="rl-then"><span>goes to</span> ${partsOf(r.k, L.def, "The part for a sentence no rule answers", live)}</label><span class="rl-did${n ? "" : " rl-idle"}">${didSays(n, right)}</span><span class="rl-do"></span></li>`);
  return rows.join("\n");
}
// under the list: how to read it, and how many rules it may hold
export function listCap(r) {
  if (!r.k) return "";
  const R = r.list.rules.length;
  return `Read from the top: the first rule whose word a sentence holds answers it, and a rule lower down never sees that sentence. ${R >= RULES_MOST ? `The list is full at ${RULES_MOST} rules.` : `Press a word in the list of words to make a rule of it${R ? ", or to take its rule out" : ""}.`}`;
}
// What is read out of a row stood at: a rule (i), or the sentences no rule answers (-1).
export function ruleSays(W, r, i) {
  if (!r.k) return ["", NONE];
  const L = r.list, R = L.rules.length;
  if (i >= 0 && i < R) {
    const [c, to] = L.rules[i], [n, right] = r.tally.rules[i], w = r.net ? r.net.layers[2][0][to][i] : null;
    const does = n ? `It answers ${count(n, "sentence")} that no rule above it answers, ${rightly(n, right)}.` : `It answers no sentence: ${i ? "the rules above it answer every sentence that holds the word" : "no sentence holds the word"}.`;
    return [`Rule ${i + 1}. `, `A sentence that holds ${wordOf(W, r, c)} goes to ${partName(to)}. ${does}${w === null ? "" : ` In the network its unit sends ${num(Number(w))} to ${partName(to)}, and all that comes after it in the list sends ${num(Number(w) - 1)} at the most.`}`];
  }
  const [n, right] = r.tally.rest;
  return [R ? "Any other sentence. " : "Every sentence. ", `${R ? (n ? `${count(n, "sentence")} ${n === 1 ? "holds" : "hold"} none of the list's words and ${n === 1 ? "goes" : "go"}` : "A sentence that held none of the list's words would go") : `The list has no rule, so all ${count(n, "sentence")} go`} to ${partName(L.def)}${n ? `, ${rightly(n, right)}` : ""}.${r.net ? ` In the network that part's output starts at 1, before any rule speaks.` : ""}`];
}

// ---------------------------------------------------------------- the network
// the words of the list as they stand in the sentence shown: a button a word, pressed where the sentence holds it
export function pointHtml(W, r, point, live = true) {
  if (!r.net) return "";
  const R = r.list.rules.length, x = pointAt(point, R);
  return r.list.rules.map(([c], i) => `<button type="button" class="rn-t" data-i="${i}" aria-pressed="${x[i] === 1}"${live ? "" : " disabled"}>${esc(wordOf(W, r, c))}</button>`).join("");
}
// the layers drawn: the shuffled network where the units are shuffled, else the network as compiled
export const layersOf = (r) => (r.shuffled ? r.shuffled.layers : r.net.layers);
// The network, drawn at a width: a column of words, a column of the units that step, a column of the units that are
// a rule each, a column of parts; a line a weight that is not nought, dashed where it is under nought. At the point
// shown, a unit that holds more than nought is lit with what it holds beside it, and so is every line out of it.
// Where the columns stand too close for their heads to be read on one line, the heads take two.
export function netHtml(W, r, point, width = NET_WIDE) {
  if (!r.net) return "";
  const L = r.list, R = L.rules.length, k = r.k, layers = layersOf(r), x = pointAt(point, R), vals = valuesAt(readLayers(layers), x);
  const narrow = width < 520, left = narrow ? 80 : 128, right = narrow ? 78 : 112, rad = narrow ? 5 : 7;
  const apart = (width - left - right) / 3, stepped = apart < HEADS_APART;
  const rows = Math.max(2 * R, k, 3), pitch = rows > 16 ? 22 : rows > 12 ? 24 : 28, top = stepped ? 42 : 28, H = top + rows * pitch + 6;
  const X = [0, 1, 2, 3].map((l) => left + apart * l), sizes = [R, 2 * R, R, k];
  const Y = (l, u) => top + (rows * pitch * (u + 0.5)) / sizes[l];
  const f = (v) => v.toFixed(1), lead = answerAt(L, x), out = [];
  // the heads of the columns
  out.push(["words", "steps", "rules", "parts"].map((h, l) => `<text class="rn-h" x="${f(X[l])}" y="${stepped && l % 2 ? 26 : 12}" text-anchor="middle">${h}</text>`).join(""));
  // the lines, under the units
  const lines = [];
  layers.forEach(([rowsOf], l) => rowsOf.forEach((row, u) => row.forEach((w, i) => {
    if (w === "0") return;
    lines.push(`<line class="rn-e${w.startsWith("-") ? " neg" : ""}${vals[l][i] !== "0" ? " on" : ""}" x1="${f(X[l] + rad)}" y1="${f(Y(l, i))}" x2="${f(X[l + 1] - rad)}" y2="${f(Y(l + 1, u))}"/>`);
  })));
  // the lit lines last, over the others
  out.push(lines.filter((s) => !s.includes(" on\"")).join(""), lines.filter((s) => s.includes(" on\"")).join(""));
  // the words: each with a place to press
  L.rules.forEach(([c], i) => {
    const y = Y(0, i), on = x[i] === 1;
    out.push(`<g class="rn-in${on ? " on" : ""}" data-i="${i}"><rect class="rn-hit" x="0" y="${f(y - pitch / 2)}" width="${f(X[0] + rad + 4)}" height="${pitch}"/><text class="rn-w" x="${f(X[0] - rad - 6)}" y="${f(y + 4)}" text-anchor="end">${esc(short(wordOf(W, r, c), narrow ? 10 : 15))}</text><circle class="rn-n${on ? " on" : ""}" cx="${f(X[0])}" cy="${f(y)}" r="${rad}"/></g>`);
  });
  // the hidden units, each with what it holds where that is more than nought
  for (const l of [1, 2]) vals[l].forEach((v, u) => {
    const y = Y(l, u), on = v !== "0";
    out.push(`<circle class="rn-n${on ? " on" : ""}" cx="${f(X[l])}" cy="${f(y)}" r="${rad}"/>${on ? `<text class="rn-v" x="${f(X[l])}" y="${f(y - rad - 3)}" text-anchor="middle">${esc(v)}</text>` : ""}`);
  });
  // the parts, each with its output
  vals[3].forEach((v, c) => {
    const y = Y(3, c), on = c === lead;
    out.push(`<circle class="rn-n rn-o${on ? " top" : v !== "0" ? " on" : ""}" cx="${f(X[3])}" cy="${f(y)}" r="${rad}"/><text class="rn-p${on ? " top" : ""}" x="${f(X[3] + rad + 6)}" y="${f(y + 4)}">${narrow ? `p. ${c + 1}` : partName(c)}<tspan class="rn-v" dx="6">${esc(v)}</tspan></text>`);
  });
  return `<svg class="rn" id="pg-net" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-label="${esc(netLabel(W, r, point))}">${out.join("")}</svg>`;
}
// what the drawing says to a reader who cannot see it
export function netLabel(W, r, point) {
  if (!r.net) return "The list has no rule, so there is no network.";
  const R = r.list.rules.length, x = pointAt(point, R), to = answerAt(r.list, x);
  return `The network the list compiles to${r.shuffled ? ", its hidden units shuffled" : ""}: ${count(R, "input")}, a word each; ${count(2 * R, "unit")} that step, two a word; ${count(R, "unit")}, a rule each; and ${count(r.k, "output")}, a part each. As the words stand, the output of ${partName(to)} is the largest.`;
}
// What is read out of the network at a point: the words held, the rule that answers, the outputs, and how many of
// the text's sentences stand so (`stands`, where the page has counted it).
export function netSays(W, r, point, stands) {
  if (!r.k) return ["", NONE];
  if (!r.net) return ["No rule, no network. ", `Every sentence goes to ${partName(r.list.def)}. Press a word in the list of words to make a rule of it.`];
  const L = r.list, R = L.rules.length, x = pointAt(point, R), i = ruleAt(x), to = answerAt(L, x), outs = valuesAt(readLayers(layersOf(r)), x)[3];
  const held = L.rules.filter((_, j) => x[j] === 1).map(([c]) => wordOf(W, r, c));
  const so = stands === undefined ? "" : stands ? ` ${count(stands, "sentence")} of the text ${stands === 1 ? "stands" : "stand"} so.` : " No sentence of the text holds just these of the list's words, and the network answers all the same.";
  return [held.length ? `With ${list(held)}. ` : "With none of the list's words. ", `${i < R ? `Rule ${i + 1} answers first, on ${wordOf(W, r, L.rules[i][0])}: ${partName(to)}.` : `No rule answers, so ${partName(to)}.`} The outputs are ${list(outs)}, and the largest is ${partName(to)}'s.${so}`];
}
// under the drawing: what the columns are, and what the shuffle did
export function netCap(r) {
  if (!r.net) return "";
  const R = r.list.rules.length, S = r.shuffled;
  return `${count(r.net.params, "weight")}, as the size law says for ${count(R, "rule")} and ${count(r.k, "part")}: each word has two units that step, each rule one unit, each part one output. `
    + (S ? `Shuffle ${r.shuffle} put the hidden units in another order and scaled each one, in by a number and out by one over it: ${num(S.moved)} of the weights are other numbers now, and every output is the same.` : "A unit is lit where it holds more than nought, with the number it holds.");
}

// ---------------------------------------------------------------- the text
// The text, part by part, each sentence a span with the rule that answers it before it and, where the list gives it
// to the wrong part, that part after it; `on` is the sentence whose words stand in the network. Drawn as far as the
// playground draws a text; says how far.
export function textHtml(W, r, on = -1) {
  const out = [], R = r.list.rules.length;
  let words = 0, s = 0;
  const sentence = (i) => {
    const at = r.k ? r.fired[i] : R, m = r.k ? markOf(partAt(r, i), at < R ? r.list.rules[at][1] : r.list.def) : { cls: "", says: "" };
    return `<span class="ws${m.cls}${i === on ? " on" : ""}" data-s="${i}"${at < R ? ` data-rule="${at + 1}"` : ""}${m.says ? ` data-says="${m.says}"` : ""}>${esc(W.sentences[i])}</span>`;
  };
  const more = () => s < W.sentences.length && s < SHOWN.sentences && words < SHOWN.words;
  if (!r.k) {
    const all = [];
    while (more()) { all.push(sentence(s)); words += W.first[s + 1] - W.first[s]; s++; }
    out.push(`<p class="tx">${all.join(" ")}</p>`);
  } else for (let c = 0; c < r.k && more(); c++) {
    const end = endOfPart(r, c), own = [];
    while (s < end && more()) { own.push(sentence(s)); words += W.first[s + 1] - W.first[s]; s++; }
    out.push(`<section class="wp" data-c="${c}"><p class="wp-h"><b>Part ${c + 1}</b> <span>sentences ${num(r.starts[c] + 1)} to ${num(end)}</span></p>\n<p class="tx">${own.join(" ")}</p></section>`);
  }
  return [out.join("\n"), s < W.sentences.length ? `The first ${num(s)} of the text's ${num(W.sentences.length)} sentences are drawn.` : "", s];
}
// What is read out of a sentence of the text: the rule that answers it, whether rightly, and what the test says of it.
export function sentenceSays(W, r, s) {
  const own = partAt(r, s), L = r.list, R = L.rules.length, at = r.fired[s], to = at < R ? L.rules[at][1] : L.def;
  const how = to === own ? "right" : `wrong, for it is of ${partName(own)}`;
  const now = at < R ? `Rule ${at + 1} answers it, on ${wordOf(W, r, L.rules[at][0])}: ${partName(to)}, ${how}.` : `${R ? "No rule answers it, so it goes" : "The list has no rule, so it goes"} to ${partName(to)}: ${how}.`;
  const held = r.tests.held[s] === own ? "right" : `wrong, for ${partName(r.tests.held[s])}`, counted = r.tests.heldCounted[s] === own ? "right" : `wrong, for ${partName(r.tests.heldCounted[s])}`;
  return [`Sentence ${num(s + 1)}, of ${partName(own)}. `, `${now} In the test, a list suggested without it has it ${held}, and counting has it ${counted}.`];
}

// ---------------------------------------------------------------- the test
const norow = (cols, says) => `<tr class="pg-norow"><td colspan="${cols}">${says}</td></tr>`;
// The test's table: a row for the lists suggested and one for counting; how many of the sentences held out each has
// right and wrong, and how the lists do against counting on the same sentences.
export function rowsHtml(r) {
  if (!r.tests) return norow(5, "The text is too short to divide into parts: each part needs two sentences.");
  const T = r.tests, row = (id, name, says, x, against) => `<tr data-way="${id}"><th scope="row" title="${esc(says)}">${esc(name)}</th><td class="n">${num(x.right)}</td><td class="n">${num(x.wrong)}</td><td class="n pg-wide">${against ? `${num(T.wins)} : ${num(T.losses)}` : "–"}</td><td class="n">${against ? chance(T) : "–"}</td></tr>`;
  return [row("rules", "Written: rules suggested", `for each hand, a list of ${SUGGESTED} rules at the most, suggested from the other hands`, T.rules, true), row("counted", "Counted: naive Bayes", "the counts of Weigh the words, on the same sentences", T.counted, false)].join("\n");
}
// under the table: what the exact test makes of the lists against counting, and what the list on the page is no test of
export function testSays(r) {
  if (!r.tests) return "";
  const T = r.tests;
  const told = T.wins + T.losses === 0
    ? "The lists and counting are right and wrong on the very same sentences"
    : `The lists have ${T.wins ? count(T.wins, "sentence") : "no sentence"} right that counting has wrong, and counting has ${T.losses ? num(T.losses) : "none"} right that they have wrong. Were the two as good as each other, a split as uneven would come up with chance ${chance(T)}`;
  return `Each of the ${count(r.n, "sentence")} is answered by a list that never read it: the sentences are dealt into ${FOLDS} hands, and for each hand the library suggests a list from the other hands. ${told}. ${apart(T) ? "That is under one in twenty: on this text the two differ by more than a deal's luck." : "That is not under one in twenty: nothing here tells the two apart."} The list on the page has read every sentence, so its ${sumSays(r)} is no test of it.`;
}
// the lists the test suggested, a hand a line
export function handsHtml(W, r) {
  if (!r.tests) return "";
  return r.tests.lists.map((l, h) => (l ? `<li><span class="rl-hand">Without hand ${h + 1}</span> ${esc(listSays(W, r, l))}</li>` : "")).join("\n");
}

// ---------------------------------------------------------------- the answer
// What it found, and what the second count says of it. `c` is undefined while the second count runs.
export function answerHtml(W, r, c) {
  const ps = [], b = (s) => `<b>${s}</b>`;
  if (!r.k) ps.push(`<p class="pg-said">The text is ${count(r.n, "sentence")}: too short to divide into parts. Each part needs two sentences. Load a longer text.</p>`);
  else {
    const L = r.list, R = L.rules.length, T = r.tests, P = 1 << R;
    ps.push(`<p class="pg-said">${R ? `The list of ${b(count(R, "rule"))} gives ${b(`${num(r.tally.right)} of the ${count(r.n, "sentence")}`)} their part.` : `The list has no rule: every sentence goes to ${partName(L.def)}, and ${b(`${num(r.tally.right)} of the ${count(r.n, "sentence")}`)} are of it.`}${r.none ? " The library has no rule more to suggest: no word tells anything of the sentences left." : ""}</p>`);
    const cut = `The text is divided into ${b(`${r.k} parts`)}${r.k < r.asked ? `, not the ${r.asked} asked for: a part needs two sentences` : ""}, cut ${r.by === "paragraphs" ? "at its paragraph breaks nearest the even places" : "at even places, sentence by sentence"}. `;
    if (R) {
      const read = r.read.structure?.same ? `Read back from the weights alone, it is ${b("the same list")}, rule for rule.` : "Read back from the weights, it is not the list: that should not be.";
      ps.push(`<p class="pg-proof">${cut}fastwsp compiled the list into a network of ${b(count(r.net.params, "weight"))}${r.net.law === r.net.params ? ", the number the size law gives" : ""}. Run at all ${num(P)} ways its ${R === 1 ? "word" : `${num(R)} words`} can stand in a sentence, it decides as the list at ${r.agrees === "1" ? "every one" : `${esc(r.agrees)} of them`}. ${read}</p>`);
      if (r.shuffled) {
        const S = r.shuffled;
        ps.push(`<p class="pg-proof">Shuffle ${r.shuffle}: the hidden units in another order, each scaled. ${b(`${num(S.moved)} of the ${num(r.net.params)} weights`)} are other numbers, and the outputs are ${S.same ? "the same at every one of the" : "not the same at the"} ${num(P)} points. The reader that looks where the compiler put things reads ${S.position ? (S.position.same ? "the list still" : "another list") : "nothing"}; the reader that goes by what the weights do reads ${S.structure?.same ? b("the same list") : "no list"}.${S.canonical === 0 ? " Brought to one form, the two networks are weight for weight the same." : ""}</p>`);
      }
    } else ps.push(`<p class="pg-proof">${cut}A list with no rule compiles to nothing: there is no network to read.</p>`);
    ps.push(`<p class="pg-proof">The test, on sentences the lists never read: lists the library suggests have ${b(`${num(T.rules.right)} of ${num(r.n)}`)} right, and counting ${b(num(T.counted.right))}. ${T.wins + T.losses === 0 ? "The two are right and wrong on the very same sentences: nothing here tells them apart" : `Against counting the lists win ${num(T.wins)} and lose ${num(T.losses)}, a split that chance alone makes with probability ${chance(T)}: ${apart(T) ? "the two differ" : "nothing here tells the two apart"}`}.</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in whole numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.parts && c.suggested && c.answers && c.network && c.read && c.shuffle && c.held && c.score, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in whole numbers and exact fractions, with nothing of fastwsp's: ${mark(c.parts, "the parts and the hands")}, ${mark(c.suggested, "the rules suggested")}, ${mark(c.answers, "the rule that answers every sentence")}, ${mark(c.network, "the network at every point")}, ${mark(c.read, "the list read back")}, ${mark(c.shuffle, "the shuffle")}, ${mark(c.held, "every answer of the test")}, ${mark(c.score, "the test's sums and its chance")}.</p>`);
  }
  return ps.join("\n");
}
