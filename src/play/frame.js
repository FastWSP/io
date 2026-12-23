// The playground's frame, as every play's page shares it (/play/…). The frame is written by tools/pages.mjs; this
// brings to life what is the same whatever the play: the texts kept and the one chosen, a text loaded or dropped, a
// run and what it cost, the views, and the list of the text's words. A play's own page (lights-page.js, …) says what
// is its own.
//
// Each run starts a Worker (play-worker.js), which loads fastwsp, reads the text and runs the play, and is closed
// when it is done; a second Worker, which loads nothing of fastwsp, counts the result again (check-worker.js). A text
// a visitor loads is kept in the browser's private file system by a third (store-worker.js) and read from there;
// where the browser has none, it is kept for this visit. Nothing leaves the browser.
import "./play.css";
import { PIECES } from "../notebook/tiling.js";
import { plainText, SHOWN } from "./words.js";
import { nameOf, MOST } from "./store.js";

export const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const svg = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; };
export const num = (x) => Math.round(x).toLocaleString("en-GB");
export const ms = (t) => (t < 1 ? `${t.toFixed(2)} ms` : t < 100 ? `${t.toFixed(1)} ms` : `${num(t)} ms`);
export const size = (b) => (b >= 2 ** 20 ? `${(b / 2 ** 20).toFixed(2)} MiB` : b >= 1024 ? `${(b / 1024).toFixed(1)} KiB` : `${b} bytes`);
export const pct = (v) => `${(100 * v).toFixed(v >= 0.1 ? 1 : 2)}%`;
export const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// A thing is pointed at by a pointer that moves. When a page scrolls, or is drawn again, under a pointer at rest, the
// browser tells of the thing that came under it as if the pointer had gone there, at the place the pointer already
// was. That is no pointing, and a line read out must not be taken over by it; nor is the first a page hears of a
// pointer, which says where it is and not that it moved. A finger's touch is always an act.
let was = null, now = null;                         // where the pointer was before the event being told, and where it is
for (const type of ["pointerover", "pointermove"]) addEventListener(type, (e) => { was = now; now = [e.clientX, e.clientY]; }, true);
const moved = (e) => e.pointerType === "touch" || (was !== null && (was[0] !== now[0] || was[1] !== now[1]));
// `act` is told of the thing of `where` that matches `sel` and lies under a pointer that moved
export function pointed(where, sel, act) {
  const on = (e) => { const at = moved(e) && e.target.closest(sel); if (at) act(at); };
  where.addEventListener("pointerover", on);
  where.addEventListener("pointermove", on);
}

export const BUILT_IN = PIECES.join("\n\n");
const SESSION = "\u0000visit";                      // the select's value for a text kept for this visit only
const LISTED = SHOWN.terms;

// One play's page. `play` says what is its own:
//   name          the play, as its Workers know it
//   walking       what the foot says while the play runs
//   listNote      what the note under the words adds for this play
//   ask()         the options of the run asked for now
//   onStart()     a run begins
//   onText()      another text was chosen, loaded or forgotten (S.name says which)
//   onWords(fresh)  the text is read (S.W); `fresh` when it is another text than the one on the screen
//   onDone(again)   the play's result is in (S.r); `again` when only a part of it was run again
//   onCheck()     the second count has answered (S.c)
//   onView(view)  a view is shown
//   wordMark(t)   for a term in the list: { pressed, ring }, whether it is picked and what stands in its ring
//   onList()      the list was drawn
//   pick(t)       a term taken from the list with Enter
// What comes back: S, the state the frame and the play share, and what the play may call.
export function frame(play) {
  const pg = $("pg");
  const ui = {
    text: $("pg-text"), load: $("pg-load"), file: $("pg-file"), forget: $("pg-forget"), full: $("pg-full"),
    find: $("pg-find"), list: $("pg-list"), wordsNote: $("pg-words-note"), answer: $("pg-answer"), status: $("pg-status"), meta: $("pg-meta"),
  };
  const panes = Object.fromEntries([...pg.querySelectorAll(".pg-seg [data-view]")].map((b) => [b.dataset.view, $(`pg-view-${b.dataset.view}`)]));
  const S = {
    name: "", visit: null,                  // the text: "" the one built in, a name in the private file system, or SESSION
    view: Object.keys(panes)[0],
    W: null, key: null, r: null, c: null,   // the text read (and which text it is), the play's result, the second count
    run: 0, worker: null, checker: null, whole: false,   // whole: a run of the whole play is under way
    load: null, memory: 0, spent: {}, total: 0, chars: 0, bytes: 0, stored: true,
  };

  // ---------------------------------------------------------------- the texts kept
  // one message to the store's Worker, which is closed once it has answered
  const store = (message) => new Promise((done) => {
    const w = new Worker(new URL("./store-worker.js", import.meta.url), { type: "module" });
    const end = (said) => { w.terminate(); done(said); };
    w.onmessage = ({ data }) => end(data);
    w.onerror = (e) => end({ ok: false, why: e.message || "the store's Worker stopped" });
    w.postMessage(message);
  });
  async function texts(select = S.name) {
    const said = await store({ op: "list" });
    S.stored = said.ok;
    const kept = said.ok ? said.texts : [];
    ui.text.replaceChildren(new Option("Four passages, built in", ""), ...kept.map((t) => new Option(`${t.name} · ${size(t.bytes)}`, t.name)), ...(S.visit ? [new Option(`${S.visit.name} · this visit only`, SESSION)] : []));
    S.name = [...ui.text.options].some((o) => o.value === select) ? select : "";
    ui.text.value = S.name;
    ui.forget.hidden = !S.name;
  }
  async function take(file) {
    if (!file) return;
    status(`Reading ${file.name}…`);
    let text;
    try {
      text = plainText(file.name, await file.text(), (html) => new DOMParser().parseFromString(html, "text/html"));
    } catch (e) {
      return refuse(`${file.name} could not be read: ${e.message}`);
    }
    if (!text.trim()) return refuse(`${file.name} holds no text.`);
    if (text.length > MOST) return refuse(`${file.name} holds ${num(text.length)} characters, and the playground takes ${num(MOST)}.`);
    const name = nameOf(file.name), said = await store({ op: "put", name, text });
    if (said.ok) await texts(name);
    else { S.visit = { name, text }; await texts(SESSION); }
    // a file loaded again under its name may hold other words of the same number: it is drawn again
    S.key = null;
    play.onText();
    run();
  }
  async function forget() {
    if (S.name === SESSION) S.visit = null;
    else await store({ op: "remove", name: S.name });
    await texts("");
    play.onText();
    run();
  }

  // ---------------------------------------------------------------- a run
  function status(text) { ui.status.textContent = text; }
  function fail(why) {
    S.worker?.terminate(); S.worker = null;
    pg.removeAttribute("aria-busy");
    status("Stopped.");
    ui.answer.replaceChildren(el("p", "pg-stopped", why));
  }
  // a file that could not be taken: said above the answer that stands, the play on the screen left as it is
  function refuse(why) {
    ui.answer.querySelector(".pg-stopped")?.remove();
    ui.answer.prepend(el("p", "pg-stopped", why));
    status(S.r ? "That file was not taken; the play shown is the one before." : "That file was not taken.");
  }
  // The play run on the text chosen. With `again`, only a part of it is run again, on what the last run gave and
  // without reading the text: the play's module says what a part is. A part is run again only on a whole result that
  // stands: while a whole run is under way, or none has ended, the whole play is run, so nothing asked for is lost.
  function run(again = null) {
    if (again && (S.whole || !S.r)) again = null;
    S.worker?.terminate(); S.checker?.terminate();
    play.onStart?.();
    const id = ++S.run, w = (S.worker = new Worker(new URL("./play-worker.js", import.meta.url), { type: "module" }));
    if (!again) { S.spent = {}; S.whole = true; }
    S.c = null;
    const started = performance.now(), now = new Set();   // now: the steps this run takes
    pg.setAttribute("aria-busy", "true");
    status("Loading fastwsp…");
    if (!again) for (const li of pg.querySelectorAll(".pg-steps > li")) li.classList.remove("ran");
    w.onmessage = ({ data: m }) => {
      if (id !== S.run) return;
      if (m.type === "ready") {
        // from the Worker's start to its word that the module stands: fetched (or taken from the cache), compiled, begun
        S.load = { version: m.version, ms: performance.now() - started };
        status(`fastwsp ${m.version} ready in ${ms(S.load.ms)}. ${again ? play.walking : "Reading the text…"}`);
        const text = again ? { again } : S.name === SESSION ? { text: S.visit.text } : S.name ? { name: S.name } : { text: BUILT_IN };
        w.postMessage({ play: play.name, ...text, opts: play.ask() });
      } else if (m.type === "step") {
        const s = (S.spent[m.code] ||= { ms: 0, calls: 0 });
        if (again && !s.again) { s.ms = 0; s.calls = 0; s.again = true; }
        s.ms += m.ms; s.calls++;
        now.add(m.code);
        S.memory = m.memory;
        pg.querySelector(`.pg-steps > li[data-code="${m.code}"]`)?.classList.add("ran");
      } else if (m.type === "words") {
        const key = `${S.name}\u0000${m.chars}\u0000${m.W.term.length}`, fresh = key !== S.key;
        S.W = m.W; S.chars = m.chars; S.bytes = m.bytes;
        // another text: nothing of the play before it is left to point at, and its words are there to pick from at once
        if (fresh) { S.key = key; S.r = null; }
        play.onWords(fresh);
        if (fresh) drawList();
        status(play.walking);
      } else if (m.type === "done") {
        w.terminate(); S.worker = null;
        for (const s of Object.values(S.spent)) delete s.again;
        // a part run again changes that part of the result and leaves the rest
        S.r = again ? { ...S.r, ...m.result } : m.result;
        if (!again) S.whole = false;
        S.total = m.total; S.memory = m.memory;
        drawTimes(now, !!again);
        play.onDone(!!again);
        pg.removeAttribute("aria-busy");
        // the second count, in a Worker that never loads fastwsp
        const c = (S.checker = new Worker(new URL("./check-worker.js", import.meta.url), { type: "module" }));
        c.onmessage = ({ data }) => { c.terminate(); if (id === S.run) { S.c = data; play.onCheck(); } };
        c.onerror = (e) => { c.terminate(); if (id === S.run) { S.c = { ok: false, why: e.message || "its Worker stopped" }; play.onCheck(); } };
        c.postMessage({ play: play.name, W: S.W, result: S.r });
      } else if (m.type === "error") fail(m.message);
    };
    w.onerror = (e) => { if (id === S.run) fail(e.message || "the Worker stopped."); };
  }
  // each step's time beside it, and the run's along the foot: of a part run again, the steps it took, the others'
  // times standing from the run before
  function drawTimes(now, again) {
    for (const out of pg.querySelectorAll(".pg-ms")) {
      const s = S.spent[out.dataset.ms];
      out.textContent = s ? (s.calls > 1 ? `${s.calls} calls, ${ms(s.ms)}` : ms(s.ms)) : "";
    }
    const took = [...now].map((code) => S.spent[code]), inside = took.reduce((n, s) => n + s.ms, 0), calls = took.reduce((n, s) => n + s.calls, 0);
    const where = S.name === SESSION ? "kept for this visit only" : S.name ? "read from the private file system" : "built in";
    status(`Done in ${ms(S.total)}: ${ms(inside)} inside fastwsp over ${calls} call${calls === 1 ? "" : "s"}${again ? ", the rest standing from the run before" : ""}.`);
    ui.meta.textContent = `fastwsp ${S.load.version}, ready in ${ms(S.load.ms)} · its module's memory ${size(S.memory)} · the text ${size(S.bytes)}, ${where} · the Worker closed`;
  }

  // ---------------------------------------------------------------- the words, to pick from
  function drawList() {
    const W = S.W, asked = ui.find.value.trim().toLowerCase();
    let terms = [...W.terms.keys()];
    if (asked) terms = terms.filter((t) => W.shown[t].includes(asked) || W.terms[t].includes(asked));
    terms.sort((a, b) => W.count[b] - W.count[a] || a - b);
    const all = terms.length;
    ui.list.replaceChildren(...terms.slice(0, LISTED).map((t) => {
      const li = el("li"), b = el("button", "pg-word"), mark = play.wordMark(t);
      b.type = "button"; b.dataset.t = t;
      b.setAttribute("aria-pressed", mark.pressed ? "true" : "false");
      b.append(el("span", "pg-w", W.shown[t]));
      if (mark.ring) b.append(el("span", "pg-place", mark.ring));
      b.append(el("span", "pg-n", `×${W.count[t]}`));
      li.append(b);
      return li;
    }));
    ui.wordsNote.textContent = asked
      ? `${num(all)} of the text's ${num(W.terms.length)} terms${all > LISTED ? `, the first ${LISTED} listed` : ""}.`
      : `${num(W.terms.length)} terms among ${num(W.term.length)} words in ${num(W.sentences.length)} sentences${all > LISTED ? `: the ${LISTED} commonest are listed, and Find reaches the rest` : ""}. ${play.listNote}`;
    play.onList?.();
  }

  // ---------------------------------------------------------------- the views
  function setView(view) {
    S.view = view;
    pg.dataset.view = view;
    for (const b of pg.querySelectorAll(".pg-seg [data-view]")) b.setAttribute("aria-checked", b.dataset.view === view ? "true" : "false");
    for (const k in panes) panes[k].hidden = k !== view;
    play.onView(view);
  }

  for (const b of pg.querySelectorAll(".pg-seg [data-view]")) b.addEventListener("click", () => setView(b.dataset.view));
  pg.querySelector(".pg-seg").addEventListener("keydown", (e) => {
    const views = Object.keys(panes), step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = views[(views.indexOf(S.view) + step + views.length) % views.length];
    setView(next);
    pg.querySelector(`.pg-seg [data-view="${next}"]`).focus();
  });
  ui.find.addEventListener("input", () => S.W && drawList());
  ui.find.addEventListener("keydown", (e) => { if (e.key === "Enter") { const b = ui.list.querySelector(".pg-word"); if (b) play.pick(+b.dataset.t); } });
  ui.text.addEventListener("change", () => { S.name = ui.text.value; ui.forget.hidden = !S.name; play.onText(); run(); });
  ui.load.addEventListener("click", () => ui.file.click());
  ui.file.addEventListener("change", () => { const f = ui.file.files[0]; ui.file.value = ""; take(f); });
  ui.forget.addEventListener("click", forget);
  pg.addEventListener("dragover", (e) => { e.preventDefault(); pg.classList.add("drop"); });
  pg.addEventListener("dragleave", (e) => { if (!pg.contains(e.relatedTarget)) pg.classList.remove("drop"); });
  pg.addEventListener("drop", (e) => { e.preventDefault(); pg.classList.remove("drop"); take(e.dataTransfer?.files?.[0]); });
  // The plays' row shows as many names as it has room for. Where it has more, a button beside it moves it on, and at
  // its end takes it back to the start. A browser gives a name that is partly in the row the focus without bringing
  // the rest of it in, so the row does that itself.
  // The button is there where the names do not fit the row's place without it: asked of the place, not of the row as
  // it stands, so that it does not turn on whether the button was there a moment before.
  const row = pg.querySelector(".pg-play"), on = $("pg-on"), rest = () => row.scrollWidth - row.clientWidth;
  const more = () => { on.hidden = row.scrollWidth <= row.parentElement.clientWidth + 1; on.classList.toggle("back", !on.hidden && row.scrollLeft >= rest() - 1); on.title = on.classList.contains("back") ? "Back to the first plays" : "More plays"; };
  row.addEventListener("scroll", more, { passive: true });
  new ResizeObserver(more).observe(row.parentElement);
  document.fonts?.ready.then(more);
  on.addEventListener("click", () => row.scrollTo({ left: on.classList.contains("back") ? 0 : Math.min(rest(), row.scrollLeft + Math.max(120, row.clientWidth * 0.8)), behavior: calm ? "auto" : "smooth" }));
  row.addEventListener("focusin", (e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" }));
  if (pg.requestFullscreen) { ui.full.hidden = false; ui.full.addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : pg.requestFullscreen())); }

  // the page begins: the view asked for, the texts kept listed, and the first run
  async function begin(view = S.view) {
    setView(view in panes ? view : S.view);
    ui.answer.replaceChildren(el("p", "", "Loading the play…"));
    await texts("");
    run();
  }
  return { S, pg, panes, status, fail, refuse, run, setView, drawList, begin };
}
