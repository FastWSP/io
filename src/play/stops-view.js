// What Where it stops shows of a run, as markup: the text a line a sentence as a step's list cuts it, the types with
// their scores against the threshold, one type taken apart, the table of the list's changes, and the answer. The
// build writes it into the page for the run the page opens with (tools/pages.mjs), so the page reads whole before any
// script runs, and the page writes it again for every run and every step (stops-page.js): one source, so the two
// cannot differ. Every word of a text is escaped. It touches no DOM.
import { SHOWN } from "./words.js";
import { NOT_YET, ORDINARY, UNDECIDED, ABBREVIATION, coreOf, tokensOf, typesOf, cutAt, cutGiven, marksOf, mistakesOf, aboutOf, sightsOf, stepOf, fractionOf } from "./stops.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const num = (x) => Math.round(x).toLocaleString("en-GB");
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const some = (xs, most = 8) => (xs.length > most ? `${xs.slice(0, most).join(", ")} and ${num(xs.length - most)} more` : list(xs));
export const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
// how often, said
export const times = (n) => (n === 0 ? "never" : n === 1 ? "once" : n === 2 ? "twice" : `${num(n)} times`);
export const TYPES_MOST = 60;                       // the most types the table draws a row for
export const SIGHTS_MOST = 12;                      // the most places of a type that are listed
export const BAR_LO = -0.5, BAR_HI = 4;             // how far a bar reaches, in thresholds: half of one under nought, four over it
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
// a score as a reader reads it: as many places as its size needs, a very small one as a power of ten
export function scoreSays(s) {
  const a = Math.abs(s), sign = s < 0 ? "−" : "";
  if (a === 0) return "0";
  if (a >= 100) return sign + num(a);
  if (a >= 0.0001) return sign + a.toFixed(a >= 10 ? 1 : a >= 0.1 ? 2 : 4);
  const [m, e] = a.toExponential(0).split("e-");
  return `${sign}${m} × 10⁻${Array.from(e, (d) => SUP[+d]).join("")}`;
}
// the threshold as a number
export const thresholdOf = (r) => { const [a, b] = fractionOf(r.threshold).map(Number); return a / b; };
// what a step makes of a type, in a word
export const VERDICT = { [NOT_YET]: "not met yet", [ORDINARY]: "ordinary", [UNDECIDED]: "undecided", [ABBREVIATION]: "abbreviation" };
// what the slider stands at: how much of the text is read
export const whatSays = (r, i) => `${num(r.at[i])} of ${count(r.n, "piece")}`;
// a step in a line: the list it has, and what the cut with that list comes to
export const sumSays = (r, st) => `${count(st.size, "abbreviation")} · ${count(st.sentences, "sentence")}${r.truth ? ` · ${count(st.wrong, "false end")}, ${num(st.lost)} lost` : ""}`;
// a type's two counts, said
const stood = (a) => `stood ${times(a.k)} before a full stop and ${times(a.c)} without`;
// a count in a sentence, where nought is said
const none = (n, one, many = `${one}s`) => (n ? count(n, one, many) : `no ${many}`);

// ---------------------------------------------------------------- the text
// What a cut makes of a boundary: an end or held together, and where the text's own sentences are known, whether
// that is a mistake: a false end, or an end lost.
export function markOf(r, x, held) {
  const cls = held ? " held" : " end";
  if (!r.truth) return { cls, says: "" };
  if (!held && !r.truth[x]) return { cls: `${cls} no`, says: "false end" };
  if (held && r.truth[x]) return { cls: `${cls} no`, says: "end lost" };
  return { cls, says: "" };
}
// The text piece by piece, as far as the page draws it (SHOWN). A piece is a span; after it, where a sentence could
// end inside a paragraph, stands a mark that is a line's end or nothing, by the cut of the step shown. The word
// before a full stop that could end a sentence is in bold, and every other place a candidate stands is a span of its own,
// so the page can mark a type wherever it stands. What a step changes are classes and a few words (`data-says`,
// drawn by the page's styles): the page sets them without writing the text again. Gives the markup, what to say of a
// text not all drawn, and how many pieces are drawn.
export function textHtml(r, i) {
  const id = new Map(r.words.map((w, t) => [w, t])), type = typesOf(r), held = cutAt(r, i, type), out = [];
  let x = 0, words = 0;
  const more = () => x < r.n && x < SHOWN.sentences && words < SHOWN.words;
  while (more()) {
    const p = r.para[x], line = [];
    while (x < r.n && r.para[x] === p && more()) {
      const toks = tokensOf(r.pieces[x]), boundary = x + 1 < r.n && r.para[x + 1] === p;
      const inner = toks.map((tok, j) => {
        if (j === toks.length - 1 && r.single[x]) return `<b class="ws-e${held[x] ? " on" : ""}" data-x="${x}">${esc(tok)}</b>`;
        const core = coreOf(tok, r.stop), t = core && core.stops < 2 ? id.get(core.type) : undefined;
        return t === undefined ? esc(tok) : `<span class="ws-t" data-t="${t}">${esc(tok)}</span>`;
      }).join(" ");
      const m = boundary ? markOf(r, x, !!held[x]) : null;
      line.push(`<span class="ws-p${x >= r.at[i] ? " un" : ""}" data-x="${x}">${inner}</span>${m ? `<span class="ws-m${m.cls}" data-x="${x}"${m.says ? ` data-says="${m.says}"` : ""}></span>` : ""}`);
      words += toks.length; x++;
    }
    out.push(`<p class="tx">${line.join(" ")}</p>`);
  }
  return [out.join("\n"), x < r.n ? `The first ${num(x)} of the text's ${num(r.n)} pieces are drawn; the play counts them all.` : "", x];
}
// the step a type joined the list at, where a step's list has it
const since = (r, i, t) => { const T = r.words.length; let j = i; while (j > 0 && r.v[(j - 1) * T + t] === ABBREVIATION) j--; return j; };
// What is read out of a full stop that could end a sentence: the word before it, whether the step's list holds it,
// and why; and where the text's own sentences are known, whether the cut is right there.
export function stopSays(r, i, x, type, held) {
  if (!(x >= 0 && x < r.n && r.single[x])) return ["", "A word in bold stands before a full stop that could end a sentence. Point at one, or press it, to read why its full stop ends a sentence at this step, or does not."];
  const name = `“${tokensOf(r.pieces[x]).at(-1)}”`, t = type[r.word[x]], w = r.stoppers[r.word[x]];
  if (r.fixed[x]) return [name, " ends a line of a list, or the line before one: no list of abbreviations holds a full stop there."];
  if (held[x]) return [name, ` is on the list, since piece ${num(r.at[since(r, i, t)])}: its full stop ends no sentence, and the line runs on.${r.truth ? (r.truth[x] ? " The text's own sentence ends here: an end lost." : " So does the text's own sentence.") : ""}`];
  const tail = r.truth ? (r.truth[x] ? " So does the text's own." : " The text's own sentence runs on: a false end.") : "";
  if (t < 0) return [name, ` ends a sentence: the counts hold no type spelt ${w}.${tail}`];
  const a = aboutOf(r, i, t);
  if (!a) return [name, ` ends a sentence: as far as the text is read, ${w} has not stood before a full stop.${tail}`];
  return [name, ` ends a sentence: ${w} is not on the list. It has ${stood(a)}, a score of ${scoreSays(a.score)} against ${r.threshold}.${tail}`];
}

// ---------------------------------------------------------------- the types
// A score against the threshold, as a bar from nought: twenty units a threshold, so the threshold's line stands
// twenty from nought, and a bar that reaches it is an abbreviation's. A bar is cut off at four thresholds, and at
// half of one under nought.
export function barHtml(r, score, says) {
  const zero = -20 * BAR_LO, to = zero + 20 * Math.max(BAR_LO, Math.min(BAR_HI, score / thresholdOf(r))), x = Math.min(zero, to), w = Math.max(1.5, Math.abs(to - zero));
  return `<svg class="ws-bar" viewBox="0 0 ${20 * (BAR_HI - BAR_LO)} 10" preserveAspectRatio="none" aria-hidden="true"><rect class="ws-fill${says === ABBREVIATION ? " up" : ""}" x="${+x.toFixed(2)}" y="2" width="${+w.toFixed(2)}" height="6"/><line class="ws-zero" x1="${zero}" x2="${zero}" y1="1" y2="9"/><line class="ws-thr" x1="${zero + 20}" x2="${zero + 20}" y1="0" y2="10"/></svg>`;
}
// the types the table draws: the first of the order, and the type in view where it is not among them
export const drawnOf = (order, pick) => { const rows = order.slice(0, TYPES_MOST); if (pick >= 0 && !rows.includes(pick) && order.includes(pick)) rows.push(pick); return rows; };
// A row a type, in the one order of every step: its two counts as far as the text is read, its score, the score
// against the threshold as a bar, and what the step makes of it. What a narrow table has no room for stands again in
// a row of its own under the type: what the step makes of it, and its count without a full stop. A type not met yet
// is a row all the same, so no row moves as the text is read.
export function typesHtml(r, order, i, pick = -1) {
  if (!order.length) return `<tr class="pg-norow"><td colspan="6">No word of this text stands before a single full stop: there is nothing to count.</td></tr>`;
  const T = r.words.length;
  return drawnOf(order, pick).map((t) => {
    const a = aboutOf(r, i, t), says = r.v[i * T + t], word = `<button type="button" class="pg-pick" data-t="${t}" aria-pressed="${t === pick}">${esc(r.words[t])}</button>`;
    const cls = `${t === pick ? "pk" : ""}${a ? "" : " un"}${says === ABBREVIATION ? " ab" : ""}`.trim();
    if (!a) return `<tr data-t="${t}"${cls ? ` class="${cls}"` : ""}><td>${word}</td><td class="n">–</td><td class="n pg-wide">–</td><td class="n">–</td><td class="ws-b pg-wide"></td><td class="ws-v pg-wide">${VERDICT[says]}</td></tr>\n<tr class="pg-facts" data-t="${t}"><td colspan="6">${VERDICT[says]} · first read at piece ${num(firstOf(r, t))}</td></tr>`;
    return `<tr data-t="${t}"${cls ? ` class="${cls}"` : ""}><td>${word}</td><td class="n">${num(a.k)}</td><td class="n pg-wide">${num(a.c)}</td><td class="n">${scoreSays(a.score)}</td><td class="ws-b pg-wide">${barHtml(r, a.score, says)}</td><td class="ws-v pg-wide">${VERDICT[says]}</td></tr>\n`
      + `<tr class="pg-facts${says === ABBREVIATION ? " up" : ""}" data-t="${t}"><td colspan="6">${VERDICT[says]} · ${times(a.c)} without a full stop</td></tr>`;
  }).join("\n");
}
// how many pieces are read when a type first stands before a full stop
export const firstOf = (r, t) => { const T = r.words.length; let i = 1; while (i < r.steps && !r.k[i * T + t]) i++; return r.at[i]; };
// under the table: how many types there are, and how many of them are drawn
export function typesNote(r, order) {
  if (!order.length) return "";
  return `${count(order.length, "type")} stand before a single full stop somewhere in the text${order.length > TYPES_MOST ? `: the ${TYPES_MOST} that end with the highest scores are drawn, and Find reaches the rest` : ""}. They are in the order of the scores they end with, so a row stays where it is as the text is read.`;
}
// What is read out of a type at a step: its counts so far, its score, and what the step makes of it.
export function typeSays(r, i, t) {
  if (!(t >= 0 && t < r.words.length)) return ["", "Point at a type, or press one, to read how it scores as far as the text is read."];
  const a = aboutOf(r, i, t), name = r.words[t];
  if (!a) return [name, ` has not stood before a full stop yet: it first does at piece ${num(firstOf(r, t))}.`];
  const says = a.says === ABBREVIATION ? `${r.threshold} or more: an abbreviation, since piece ${num(r.at[since(r, i, t)])}` : a.says === UNDECIDED ? `too near ${r.threshold} for its two ends to say: undecided, and left off the list` : `under ${r.threshold}: an ordinary word`;
  return [name, ` has ${stood(a)}, among ${count(a.N, "token")} of which ${num(a.dots)} end in one. Its score is ${scoreSays(a.score)}, ${says}.`];
}

// ---------------------------------------------------------------- one type
// A type's score taken apart, a row each: the ratio its counts give, and the three things the ratio is multiplied by.
export function makeHtml(r, i, t) {
  const a = t >= 0 ? aboutOf(r, i, t) : null;
  if (!a) return `<tr class="pg-norow"><td colspan="3">${t >= 0 ? `As far as the text is read, ${esc(r.words[t])} has not stood before a full stop: there is nothing to score yet.` : "No type is in view."}</td></tr>`;
  const letters = count(a.len, "character"), inside = a.inside - 1;
  const rows = [
    ["The ratio of two chances", scoreSays(a.lam), `it has ${stood(a)}, where ${num(a.dots)} of ${count(a.N, "token")} end in one`],
    ["× for being short", scoreSays(a.short), `e to the minus ${num(a.len)}: it is ${letters} long, full stops aside`],
    ["× for full stops inside", num(a.inside), inside ? `${count(inside, "full stop")} inside it, and one` : "none inside it: one"],
    ["× for standing without one", scoreSays(a.pen), a.c ? `divided by its length, ${num(a.len)}, ${times(a.c)}` : "never without a full stop: one"],
  ];
  rows.push(["Its score", scoreSays(a.score), a.says === ABBREVIATION ? `${r.threshold} or more: an abbreviation` : a.says === UNDECIDED ? `too near ${r.threshold} to say: undecided` : `under ${r.threshold}: an ordinary word`]);
  // the reason again in a row of its own, which a narrow table shows in place of the column
  return rows.map(([what, n, why], j) => { const cls = j === rows.length - 1 ? `ws-total${a.says === ABBREVIATION ? " ab" : ""}` : ""; return `<tr${cls ? ` class="${cls}"` : ""}><td>${what}</td><td class="n">${n}</td><td class="ws-why pg-wide">${why}</td></tr>\n<tr class="pg-facts"><td colspan="3">${why}</td></tr>`; }).join("\n");
}
// The places a type stands at, a line each, as far as SIGHTS_MOST: the piece (a press reads the text as far as it),
// the words about the place, and whether a full stop follows the type there. A place not read yet is quiet. `found`
// are the places where they have been looked for already (sightsOf).
export function sightsHtml(r, t, i, found = null) {
  if (!(t >= 0)) return "";
  const { all, sights } = found || sightsOf(r, t, SIGHTS_MOST);
  return sights.map((s) => `<li${s.x >= r.at[i] ? ` class="un"` : ""}><button type="button" class="pg-pick" data-step="${stepOf(r, s.x)}">piece ${num(s.x + 1)}</button> <span class="ws-where">${esc(s.before)} <b>${esc(s.word)}</b> ${esc(s.after)}</span> <span class="ws-dot${s.dot ? " yes" : ""}">${s.dot ? "full stop" : "none"}</span></li>`).join("\n")
    + (all > sights.length ? `\n<li class="ws-rest">and ${num(all - sights.length)} more</li>` : "");
}
// what the chart of one type says to a reader who cannot see it
export function typeChartSays(r, t) {
  if (!(t >= 0)) return "";
  const T = r.words.length, on = [];
  for (let i = 1; i <= r.steps; i++) if ((r.v[i * T + t] === ABBREVIATION) !== (r.v[(i - 1) * T + t] === ABBREVIATION)) on.push(`${r.v[i * T + t] === ABBREVIATION ? "on the list" : "off it"} from piece ${num(r.at[i])}`);
  const last = aboutOf(r, r.steps, t);
  return `The score of ${r.words[t]} as the text is read, against the threshold ${r.threshold}: ${on.length ? `${on.join(", ")}; ` : "never on the list; "}it ends at ${scoreSays(last.score)}.`;
}

// ---------------------------------------------------------------- the list's changes
// the types of a change, named
const named = (r, ts) => some(ts.map((t) => esc(r.words[t])), 4);
// what a step did to the list, in a few words
export const changeSays = (r, st) => [st.joined.length ? `${named(r, st.joined)} ${st.joined.length === 1 ? "joins" : "join"}` : "", st.left.length ? `${named(r, st.left)} ${st.left.length === 1 ? "leaves" : "leave"}` : ""].filter(Boolean).join("; ");
// the last step, at or before one, at which the list changed
export const changeAt = (story, i) => { let j = i; while (j > 0 && !story[j].joined.length && !story[j].left.length) j--; return j; };
// A row for each step at which the list changed, and one for the start: how much was read, what joined or left, how
// many types the list holds, and what the cut it makes of the whole text comes to. Last, the cuts to hold it
// against: with the list delivered, and the text's own sentences where they are known.
export function changesHtml(r, story, i) {
  const at = changeAt(story, i), key = !!r.truth, wide = key ? 6 : 4, dash = `<td class="n pg-wide">–</td>`;
  const row = (st) => {
    const on = st.i === at, what = st.i ? changeSays(r, st) : "nothing read: no list";
    return `<tr data-step="${st.i}"${on ? ` class="hot"` : ""}><td><button type="button" class="pg-pick" data-step="${st.i}" aria-pressed="${on}">${num(st.read)}</button></td><td>${what}</td><td class="n pg-wide">${num(st.size)}</td><td class="n">${num(st.sentences)}</td>${key ? `<td class="n pg-wide">${num(st.wrong)}</td><td class="n pg-wide">${num(st.lost)}</td>` : ""}</tr>\n`
      + `<tr class="pg-facts" data-step="${st.i}"><td colspan="${wide}">${count(st.size, "type")} on the list${key ? ` · ${count(st.wrong, "false end")}, ${num(st.lost)} lost` : ""}</td></tr>`;
  };
  const rows = story.filter((st) => !st.i || st.joined.length || st.left.length).map(row);
  const g = marksOf(r, cutGiven(r));
  rows.push(`<tr class="ws-ref"><td colspan="2">the list delivered, ${count(r.given.length, "type")}</td>${dash}<td class="n">${num(g.sentences)}</td>${key ? `<td class="n pg-wide">${num(g.wrong)}</td><td class="n pg-wide">${num(g.lost)}</td>` : ""}</tr>\n`
    + `<tr class="pg-facts ws-ref"><td colspan="${wide}">${key ? `${count(g.wrong, "false end")}, ${num(g.lost)} lost` : `${count(r.given.length, "type")} on it`}</td></tr>`);
  if (key) rows.push(`<tr class="ws-ref"><td colspan="2">the text's own sentences</td>${dash}<td class="n">${num(r.key.length)}</td><td class="n pg-wide">0</td><td class="n pg-wide">0</td></tr>`);
  return rows.join("\n");
}
// what the curve says to a reader who cannot see it
export function curveSays(r, story) {
  const g = marksOf(r, cutGiven(r));
  return `How many sentences the text is, cut with the list as it stands after each piece read: ${num(story[0].sentences)} with nothing read, ${num(story.at(-1).sentences)} at the end; with the list delivered ${num(g.sentences)}${r.truth ? `; the text's own, ${num(r.key.length)}` : ""}.`;
}
// what is read out of a step on the curve
export function stepSays(r, story, i) {
  const st = story[i], did = changeSays(r, st).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
  return [`${num(st.read)} of ${count(r.n, "piece")} read`, `: ${did ? `${did}. The` : "the"} list holds ${count(st.size, "type")}, and cut with it the whole text is ${count(st.sentences, "sentence")}${r.truth ? `, with ${none(st.wrong, "false end")} and ${none(st.lost, "end")} lost` : ""}.`];
}

// ---------------------------------------------------------------- the answer
// a count in a sentence, where nought is said
const nn = (x) => (x ? num(x) : "none");
// the words a cut goes wrong after, each with its full stop
const after = (m) => { const ws = [...m.keys()].filter(Boolean); return ws.length ? ` (after ${some(ws.map((w) => `${esc(w)}.`), 6)})` : ""; };
// What was found, in words, of the text read to its end: the list learnt and the cut it makes, the cut against the
// text's own sentences where they are known, the counts, how the list changed on the way, and the second count
// (`c`: undefined while it counts, else what it said).
export function answerHtml(r, story, c) {
  const ps = [], b = (s) => `<b>${s}</b>`, T = r.words.length, end = story.at(-1), type = typesOf(r);
  const learnt = [], g = marksOf(r, cutGiven(r));
  for (let t = 0; t < T; t++) if (r.v[r.steps * T + t] === ABBREVIATION) learnt.push(r.words[t]);
  const others = `With no list it is ${num(story[0].sentences)}, and with the list this site's rules come with, ${num(g.sentences)}.`;
  if (!T) ps.push(`<p class="pg-said">No word of this text stands before a single full stop that could close it: there is ${b("nothing to count")}. The text is ${count(story[0].sentences, "sentence")}.</p>`);
  else if (!learnt.length) ps.push(`<p class="pg-said">Read to the end, the text's own counts make ${b("no abbreviation")}: no type scores ${esc(r.threshold)}. Cut with no list the text is ${b(count(end.sentences, "sentence"))}, and with the list this site's rules come with, ${num(g.sentences)}.</p>`);
  else ps.push(`<p class="pg-said">Read to the end, the text's own counts make ${b(count(learnt.length, "abbreviation"))}: ${some(learnt.map(esc), 12)}. Cut with ${learnt.length === 1 ? "it" : "them"} the text is ${b(count(end.sentences, "sentence"))}. ${others}</p>`);
  if (r.truth) {
    const m = mistakesOf(r, cutAt(r, r.steps, type));
    ps.push(`<p class="pg-proof">The text is ${b(count(r.key.length, "sentence"))} of its own. The cut with the list learnt ends ${b(nn(end.wrong))} where none ends${after(m.wrong)} and holds ${b(nn(end.lost))} that do end${after(m.lost)}. With the list delivered: ${nn(g.wrong)} and ${nn(g.lost)}. With no list: ${nn(story[0].wrong)} and ${nn(story[0].lost)}.${r.beyond ? ` ${count(r.beyond, "end")} of the text's own no list could find: no full stop that could end a sentence stands there.` : ""}</p>`);
  } else ps.push(`<p class="pg-proof">Where this text's sentences truly end the page does not know, so it marks no cut right or wrong. Read the joins in the text: a word in bold stands before a full stop the list holds, or lets end a sentence.</p>`);
  if (T) {
    const changes = story.filter((st) => st.joined.length || st.left.length).length, back = [];
    for (let t = 0; t < T; t++) if (r.v[r.steps * T + t] !== ABBREVIATION && story.some((st) => st.joined.includes(t))) back.push(r.words[t]);
    ps.push(`<p class="pg-proof">The text is ${count(r.tokens[r.steps], "token")}. ${num(r.periods[r.steps])} of them ${r.periods[r.steps] === 1 ? "ends" : "end"} in one full stop, ${r.periods[r.steps] === 1 ? "and it is" : "and they are"} of ${count(T, "type")}. A type is an abbreviation where its score is ${esc(r.threshold)} or more. Read in ${count(r.steps, "step")}${r.steps < r.n ? `, ${num(Math.ceil(r.n / r.steps))} pieces or so a step` : ", a piece a step"}, the list ${changes ? `changed ${b(times(changes))}` : b("never changed")}${back.length ? `: ${some(back.map(esc), 6)} joined it and left again` : ""}.</p>`);
  }
  if (c === undefined) ps.push(`<p class="pg-again">Counting it again in whole numbers…</p>`);
  else if (c && !c.ok) ps.push(`<p class="pg-again no">The second count could not run: ${esc(c.why)}.</p>`);
  else if (c) {
    const all = c.tokens && c.counts && c.scores && c.lists && c.cuts && c.marks, mark = (ok, text) => `<span class="${ok ? "pg-yes" : "pg-not"}">${ok ? "✓" : "✗"} ${text}</span>`;
    ps.push(`<p class="pg-again ${all ? "ok" : "no"}">Counted again in whole numbers, with nothing of fastwsp's: ${mark(c.tokens, "the tokens at every step")}, ${mark(c.counts, "each type's two counts at every step")}, ${mark(c.scores, "every score, between fastwsp's two doubles")}, ${mark(c.lists, "what each step makes of each type")}, ${mark(c.cuts, "how each piece ends")}${r.truth ? `, ${mark(c.marks, "where the text's own sentences end")}` : ""}.</p>`);
  }
  return ps.join("\n");
}
