// Write the rules, the playground's seventh play, on its page (/play/rules/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: the list a reader writes rule by rule, the network the list compiles
// to with the words of a sentence switched on and off, the text with the rule that answers each sentence, and the
// test (rules.js counts it, in the frame's Worker; rules-view.js writes what is shown, as it wrote the page's first
// run when the site was built).
import { frame, $, el } from "./frame.js";
import { PARTS, SHUFFLES, RULES_MOST, DEFAULTS, kept, worth, pointOf } from "./rules.js";
import { listHtml, listCap, ruleSays, sumSays, pointHtml, netHtml, netLabel, netSays, netCap, textHtml, sentenceSays, rowsHtml, testSays, handsHtml, answerHtml, wordOf, partName, NET_WIDE } from "./rules-view.js";

const ui = {
  parts: $("pg-parts"), shuffle: $("pg-shuffle"), suggest: $("pg-suggest"), anew: $("pg-anew"), clear: $("pg-clear"), sum: $("pg-sum"),
  rules: $("pg-rules"), rulesCap: $("pg-rules-cap"), point: $("pg-point"), netbox: $("pg-netbox"), netNone: $("pg-net-none"), netCap: $("pg-net-cap"),
  passages: $("pg-passages"), drawn: $("pg-drawn"), rows: $("pg-rows"), testCap: $("pg-test-cap"), hands: $("pg-hands"),
  view: { rules: $("pg-view-rules"), network: $("pg-view-network"), text: $("pg-view-text"), score: $("pg-view-score") },
  list: $("pg-list"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "rules",
  walking: "Compiling the list…",
  listNote: "A word pressed becomes the list's last rule, and pressed again it is taken out; beside a word, the part most of the sentences it would answer are of.",
  // the list goes with every run once the reader has one; a link's rules go as words, read beside the text
  ask: () => ({ parts: S.parts, shuffle: S.shuffle, ...(S.list ? { list: { rules: S.list.rules, def: S.def } } : S.words ? { words: S.words.words, to: S.words.to, def: S.def } : {}), ...(S.suggest ? { suggest: true } : {}) }),
  // another text is another list: the library's, and the text's first sentence in the network
  onText: () => { S.list = null; S.words = null; S.def = null; S.suggest = false; S.at = -2; S.pick = 0; S.held = null; S.cursor = -1; },
  onWords: (fresh) => {
    if (!fresh) return;
    S.g = null; S.worth = null; S.cols = null; S.points = null;
    ui.rules.replaceChildren(); ui.rulesCap.textContent = ""; ui.point.replaceChildren(); ui.netbox.replaceChildren(); ui.netCap.textContent = ""; ui.passages.replaceChildren(); ui.drawn.textContent = "";
    ui.rows.replaceChildren(); ui.testCap.textContent = ""; ui.hands.replaceChildren(); ui.read.textContent = ""; ui.sum.textContent = "";
    for (const b of [ui.suggest, ui.anew, ui.clear]) b.disabled = true;
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: () => { if (!S.r) return; if (S.view === "network") drawNet(); says(); toAddress(); },
  wordMark,
  onList: marksList,
  pick: (t) => press(t),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin, setView } = frame(play);
Object.assign(S, {
  parts: DEFAULTS.parts, shuffle: DEFAULTS.shuffle,   // the dials
  list: null, def: null,       // the list as the reader has it (null: the library's), and the part chosen for the sentences no rule answers (null: the commonest)
  words: null,                 // a link's rules as words, until the first run has read them
  suggest: false,              // the run asked for adds the rule the library suggests next
  at: -2, focus: null,         // the row of the list stood at (-1 the last, -2 none), and the control an edit was made with
  pick: 0, held: null,         // the sentence whose words stand in the network (-1: set by hand), and the columns that stand there
  cursor: -1,                  // the sentence stood at in the text
  g: null, worth: null, cols: null, points: null,   // what the page keeps of a run: the sentences as the play takes them, what a rule of each word would do, each term's column, each sentence's point
});
let shown = "rules";                                                      // the view the address asks for
let wide = 0;                                                             // the width the network is drawn at
const NET_LEAST = 260;                                                    // the least width it is drawn at

// ---------------------------------------------------------------- the address: a list on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (PARTS.includes(+q.get("parts"))) S.parts = +q.get("parts");
  const shuffle = Number(q.get("shuffle"));
  if (q.has("shuffle") && Number.isInteger(shuffle) && shuffle >= 1 && shuffle <= SHUFFLES) S.shuffle = shuffle;
  if (q.get("view") in ui.view) shown = q.get("view");
  const s = Number(q.get("s"));
  if (q.has("s") && Number.isInteger(s) && s >= 1) S.pick = s - 1;
  const part = (v) => { const p = Number(v); return v !== null && v !== "" && Number.isInteger(p) && p >= 1 && p <= PARTS.at(-1) ? p - 1 : null; };
  if (q.has("rules")) {
    const words = [], to = [];
    for (const one of q.get("rules").split(/\s+/)) {
      const cut = one.lastIndexOf("-"), p = part(one.slice(cut + 1));
      if (cut > 0 && p !== null && words.length < RULES_MOST) { words.push(one.slice(0, cut)); to.push(p); }
    }
    S.def = part(q.get("else"));
    if (words.length) S.words = { words, to }; else S.list = { rules: [] };
  }
}
// whether the list in force is the one the library suggests for the text
const suggested = (r) => !!r.suggested && S.def === null && r.list.rules.length === r.suggested.rules.length && r.list.rules.every(([c, to], i) => c === r.suggested.rules[i][0] && to === r.suggested.rules[i][1]);
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v)), r = S.r;
  set("parts", String(S.parts), String(DEFAULTS.parts));
  set("shuffle", String(S.shuffle), String(DEFAULTS.shuffle));
  set("view", S.view, "rules");
  set("s", S.pick > 0 ? String(S.pick + 1) : "", "");
  // a word of a visitor's own text stays out of the address, and so do the rules made of its words: there the
  // address holds the dials and a sentence's number alone
  const own = !S.name && r && r.k && !suggested(r);
  u.searchParams.delete("rules"); u.searchParams.delete("else");
  if (own) {
    u.searchParams.set("rules", r.list.rules.map(([c, to]) => `${wordOf(S.W, r, c)}-${to + 1}`).join(" "));
    if (S.def !== null) u.searchParams.set("else", String(S.def + 1));
  }
  // a browser may refuse an address written too often: the next change writes it
  try { history.replaceState(null, "", u); } catch { /* the address stays as it was */ }
}

// ---------------------------------------------------------------- a run done
// the point the words standing in the network make, as the list has them: word i held where bit R - 1 - i is set
function pointNow() {
  const L = S.r.list, R = L.rules.length;
  let p = 0;
  L.rules.forEach(([c], i) => { if (S.held?.has(c)) p |= 1 << (R - 1 - i); });
  return p;
}
// the run came back: the whole of it, or (`again`) the list changed or the units shuffled, the test standing
function done(again) {
  const { W, r } = S;
  if (!again || !S.g) {
    S.g = r.k ? kept(W, r) : null;
    S.cols = new Map(Array.from(r.cols, (t, c) => [t, c]));
    ui.view.text.scrollTop = 0;
  }
  // the list in force is the reader's from here on: a link's words are spent, and a rule suggested is in it
  if (S.def !== null && S.def !== r.list.def) S.def = null;
  S.list = { rules: r.list.rules.map(([c, to]) => [c, to]) };
  S.words = null; S.suggest = false;
  if (!(S.at < r.list.rules.length)) S.at = -2;
  if (S.g) {
    if (!(S.pick < r.n)) S.pick = 0;
    if (!S.held) S.held = new Set(S.pick >= 0 ? S.g.X[S.pick].c : []);
    S.worth = worth(S.g, r.list);
    S.points = Uint16Array.from({ length: r.n }, (_, s) => pointOf(S.g, r.list, s));
  } else { S.worth = null; S.points = null; S.held = null; }
  if (!(S.cursor >= 0 && S.cursor < r.n)) S.cursor = -1;
  ui.parts.value = String(S.parts); ui.shuffle.value = String(r.shuffle);
  S.shuffle = r.shuffle;
  drawList();
  drawNet();
  drawText();
  ui.rows.innerHTML = rowsHtml(r);
  ui.testCap.textContent = testSays(r);
  ui.hands.innerHTML = handsHtml(W, r);
  ui.sum.textContent = sumSays(r);
  const R = r.list.rules.length;
  ui.suggest.disabled = !r.k || R >= RULES_MOST || r.none;
  ui.anew.disabled = !r.k || suggested(r);
  ui.clear.disabled = !r.k || !R;
  ui.shuffle.disabled = !r.k || !R;
  marksList();
  says();
  drawAnswer();
  toAddress();
}
function drawAnswer() {
  if (S.r) ui.answer.innerHTML = answerHtml(S.W, S.r, S.c === null ? undefined : S.c);
}
// the list written again, and the control an edit was made with given the focus back; where the row no longer has
// it to give (a rule moved to the top has no way up), the row's next button has it, or the row's part
function drawList() {
  const { W, r } = S, had = ui.rules.contains(document.activeElement) ? S.focus : null;
  ui.rules.innerHTML = listHtml(W, r, S.at);
  ui.rulesCap.textContent = listCap(r);
  if (had) {
    const li = ui.rules.querySelector(`li[data-i="${Math.min(had[0], r.list.rules.length - 1)}"]`) || ui.rules.querySelector(".rl-rest");
    (li?.querySelector(`${had[1]}:not(:disabled)`) || li?.querySelector("button:not(:disabled)") || li?.querySelector("select"))?.focus();
  }
  S.focus = null;
}
// the network as the words stand: the words to press, the drawing at the width it has, and what is under it
function drawNet() {
  const { W, r } = S;
  ui.netNone.hidden = !!r.net;
  ui.netNone.textContent = r.k ? "The list has no rule, so there is nothing to compile. Press a word in the list of words to make a rule of it." : "The text is too short to divide into parts.";
  ui.view.network.classList.toggle("empty", !r.net);
  if (!r.net) { ui.point.replaceChildren(); ui.netbox.replaceChildren(); ui.netCap.textContent = ""; return; }
  const p = pointNow(), had = ui.point.contains(document.activeElement) ? document.activeElement.dataset.i : null;
  ui.point.innerHTML = pointHtml(W, r, p);
  if (had !== null) ui.point.querySelector(`[data-i="${had}"]`)?.focus();
  wide = Math.floor(ui.netbox.clientWidth);
  ui.netbox.innerHTML = netHtml(W, r, p, Math.max(NET_LEAST, wide || NET_WIDE));
  ui.netCap.textContent = netCap(r);
}
// the text: the sentence whose words stand in the network is marked while there is a network for them to stand in
function drawText() {
  const { W, r } = S, [html, drawn] = textHtml(W, r, r.net ? S.pick : -1);
  ui.passages.innerHTML = html;
  ui.drawn.textContent = drawn;
  ui.passages.querySelector(`.ws[data-s="${S.cursor}"]`)?.classList.add("at");
}
// what is read out under the view: of the rule stood at, of the words standing in the network, of the sentence stood at
function says() {
  const { W, r } = S, put = ([name, rest], more = "") => ui.read.replaceChildren(...(name ? [el("b", "", name)] : []), rest + more);
  if (!r) { ui.read.textContent = ""; return; }
  if (!r.k) { ui.read.textContent = "The text is too short to divide into parts."; return; }
  if (S.view === "rules") return S.at >= -1 ? put(ruleSays(W, r, S.at)) : void (ui.read.textContent = "Press a rule to read what it does. Press a word in the list of words to make a rule of it.");
  if (S.view === "network") {
    const p = pointNow();
    let stands = 0;
    for (const q of S.points) if (q === p) stands++;
    return put(netSays(W, r, p, stands), r.net ? (S.pick >= 0 ? ` These are the words of sentence ${(S.pick + 1).toLocaleString("en-GB")}; press a word to switch it.` : "") : "");
  }
  if (S.view === "text") {
    const s = S.cursor >= 0 ? S.cursor : S.pick;
    if (s < 0) { ui.read.textContent = "Press a sentence to read which rule answers it; press it again to put its words in the network."; return; }
    return put(sentenceSays(W, r, s), r.net ? (s === S.pick ? " Its words stand in the network." : " Press it again, or Enter, to put its words in the network.") : "");
  }
  ui.read.textContent = `The list on the page: ${sumSays(r)}. Lists suggested without a hand: ${r.tests.rules.right.toLocaleString("en-GB")} right on sentences they never read; counting: ${r.tests.counted.right.toLocaleString("en-GB")}.`;
}

// ---------------------------------------------------------------- the words: what a rule of each would do
function wordMark(t) {
  const r = S.r, c = S.cols?.get(t);
  if (!r || !r.k || c === undefined || !S.list) return { pressed: false, ring: null, title: "" };
  const i = S.list.rules.findIndex((x) => x[0] === c);
  if (i >= 0) return { pressed: true, ring: `rule ${i + 1}`, title: "" };
  const w = S.worth;
  return w && w.holds[c] ? { pressed: false, ring: partName(w.to[c]), title: `${w.right[c].toLocaleString("en-GB")} of the ${w.holds[c].toLocaleString("en-GB")} sentences it would answer are of ${partName(w.to[c])}` } : { pressed: false, ring: null, title: "" };
}
// each listed word's mark, set on what is drawn: the list is not made again, so the word under a finger is still the
// one there when the finger comes up
function marksList() {
  if (!S.W) return;
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const m = wordMark(+b.dataset.t);
    b.setAttribute("aria-pressed", m.pressed ? "true" : "false");
    let ring = b.querySelector(".pg-place");
    if (m.ring) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, b.querySelector(".pg-n")); } ring.textContent = m.ring; }
    else ring?.remove();
    if (m.title) b.title = m.title; else b.removeAttribute("title");
  }
}

// ---------------------------------------------------------------- what a visitor does
// the list changed: the network is compiled again from it, on what the page keeps of the run, and no text is read
function edit(rules, at = S.at, focus = null) {
  S.list = { rules };
  S.at = at; S.focus = focus;
  marksList();
  run(S.g);
}
// a word pressed: the list's last rule is made of it, for the part most of the sentences it would answer are of; a
// word that is a rule already has its rule taken out
function press(t) {
  const { W, r } = S;
  if (!r || !r.k || !S.list || !(t >= 0)) return;
  const c = S.cols.get(t), rules = S.list.rules, i = rules.findIndex((x) => x[0] === c);
  if (c === undefined) return void ui.read.replaceChildren(el("b", "", `${W.shown[t]}. `), `The network has an input for each of the text's ${r.terms.toLocaleString("en-GB")} commonest terms, and this is not one of them.`);
  if (i >= 0) return edit(rules.filter((_, j) => j !== i), -2);
  if (rules.length >= RULES_MOST) return void ui.read.replaceChildren(el("b", "", `${W.shown[t]}. `), `The list is full at ${RULES_MOST} rules: the network is run at every way its words can stand, ${(1 << RULES_MOST).toLocaleString("en-GB")} of them for ${RULES_MOST}. Take a rule out first.`);
  const w = worth(S.g, { rules });
  setView("rules");
  edit([...rules, [c, w.to[c]]], rules.length);
}
function move(i, by) {
  const rules = S.list.rules.slice(), j = i + by;
  if (!(i >= 0 && i < rules.length && j >= 0 && j < rules.length)) return;
  [rules[i], rules[j]] = [rules[j], rules[i]];
  edit(rules, j, [j, `[data-do="${by < 0 ? "up" : "down"}"]`]);
}
function drop(i) {
  if (!(i >= 0 && i < S.list.rules.length)) return;
  edit(S.list.rules.filter((_, j) => j !== i), -2, [i, `[data-do="drop"]`]);
}
// a rule's part chosen, or (i = -1) the part of the sentences no rule answers
function sendTo(i, part) {
  if (i < 0) { S.def = part; return edit(S.list.rules, -1, [-1, "select"]); }
  edit(S.list.rules.map(([c, to], j) => [c, j === i ? part : to]), i, [i, "select"]);
}
// a row of the list stood at: set on what is drawn, and read out
function stand(i) {
  S.at = i;
  for (const li of ui.rules.children) li.classList.toggle("on", +li.dataset.i === i);
  says();
}
// a word of the list switched in the network's sentence: nothing runs, the page counts what every unit holds itself
function toggle(i) {
  const rule = S.r?.list.rules[i];
  if (!rule || !S.held) return;
  if (S.held.has(rule[0])) S.held.delete(rule[0]); else S.held.add(rule[0]);
  S.pick = -1;
  for (const e of ui.passages.querySelectorAll(".ws.on")) e.classList.remove("on");
  drawNet();
  says();
  toAddress();
}
// a sentence's words put in the network
function show(s) {
  const { r } = S;
  if (!r || !r.k || !(s >= 0 && s < r.n)) return;
  S.pick = s; S.cursor = s; S.held = new Set(S.g.X[s].c);
  for (const e of ui.passages.querySelectorAll(".ws")) { e.classList.toggle("on", +e.dataset.s === s); e.classList.toggle("at", +e.dataset.s === s); }
  setView("network");
}
// a sentence stood at in the text: which rule answers it is read out, and nothing runs
function at(s, bring = false) {
  const last = ui.passages.querySelectorAll(".ws").length - 1;
  if (last < 0) return;
  S.cursor = Math.max(0, Math.min(last, s));
  for (const e of ui.passages.querySelectorAll(".ws.at")) e.classList.remove("at");
  const now = ui.passages.querySelector(`.ws[data-s="${S.cursor}"]`);
  now?.classList.add("at");
  if (bring) now?.scrollIntoView({ block: "nearest" });
  says();
}
// another division is another list: the library's, for the parts as they now are
ui.parts.addEventListener("change", () => { S.parts = +ui.parts.value; S.list = null; S.def = null; S.words = null; S.at = -2; S.held = null; run(); });
ui.shuffle.addEventListener("change", () => { S.shuffle = +ui.shuffle.value; run(S.g); });
ui.suggest.addEventListener("click", () => { if (!S.r?.k || !S.list) return; S.suggest = true; S.at = S.list.rules.length; setView("rules"); run(S.g); });
ui.anew.addEventListener("click", () => { if (!S.r?.suggested) return; S.def = null; setView("rules"); edit(S.r.suggested.rules.map(([c, to]) => [c, to]), -2); });
ui.clear.addEventListener("click", () => { if (!S.r?.k) return; S.def = null; setView("rules"); edit([], -2); });
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) press(+w.dataset.t); });
ui.rules.addEventListener("click", (e) => {
  const li = e.target.closest("li[data-i]");
  if (!li || !S.r?.k || !S.list) return;
  const i = +li.dataset.i, b = e.target.closest("[data-do]");
  if (b) return b.dataset.do === "drop" ? drop(i) : move(i, b.dataset.do === "up" ? -1 : 1);
  if (!e.target.closest("select")) stand(i);
});
ui.rules.addEventListener("change", (e) => { const li = e.target.closest("li[data-i]"); if (li && e.target.matches("select") && S.list) sendTo(+li.dataset.i, +e.target.value); });
ui.rules.addEventListener("focusin", (e) => { const li = e.target.closest("li[data-i]"); if (li && S.r?.k && +li.dataset.i !== S.at) stand(+li.dataset.i); });
ui.point.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) toggle(+b.dataset.i); });
ui.netbox.addEventListener("click", (e) => { const g = e.target.closest(".rn-in"); if (g) toggle(+g.dataset.i); });
// the drawing is made for the width it has: made again when that changes
new ResizeObserver(() => {
  const w = Math.floor(ui.netbox.clientWidth);
  if (w && w !== wide && S.r?.net && S.view === "network") drawNet();
}).observe(ui.netbox);
// a sentence pressed is stood at; pressed again, its words go into the network
ui.view.text.addEventListener("click", (e) => {
  const now = e.target.closest(".ws");
  if (!now || !S.r?.k) return;
  const s = +now.dataset.s;
  if (s === S.cursor && S.r.net) show(s); else at(s);
});
ui.view.text.addEventListener("keydown", (e) => {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const now = S.cursor >= 0 ? S.cursor : Math.max(0, S.pick);
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return S.r.net ? show(now) : at(now, true); }
  const to = { ArrowUp: now - 1, ArrowLeft: now - 1, ArrowDown: now + 1, ArrowRight: now + 1, Home: 0, End: Infinity }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  at(S.cursor < 0 && e.key.startsWith("Arrow") ? now : to, true);
});

// ---------------------------------------------------------------- begin
fromAddress();
ui.parts.value = String(S.parts); ui.shuffle.value = String(S.shuffle);
await begin(shown);
