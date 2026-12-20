// The home page's tool: your text, through fastwsp, in a Worker (src/text/text-worker.js). The page starts a Worker
// for each run, sends the text once the Worker says it is ready, draws each step as it reports it, and closes the
// Worker at the end, which gives its memory back. The array is drawn on a canvas, a row a sentence and a column a
// slot; the programs below it are redrawn for the visitor's own question and slots.
import { programs, SAMPLE, QUESTION } from "./text.js";
import { highlight } from "../lab/code.js";

const $ = (id) => document.getElementById(id);
const form = { text: $("try-text"), q: $("try-q"), slots: $("try-slots"), go: $("try-go") };
const out = { status: $("try-status"), steps: $("try-steps"), figure: $("try-figure"), canvas: $("try-array"), cap: $("try-array-cap"), ranked: $("try-ranked"), rank: $("try-rank"), none: $("try-none"), files: $("try-files"), lines: $("try-lines") };

// each step, the algorithm it runs and what it is
const STEP = {
  "LEX-SPLIT": "split into sentences",
  "LEX-PORTER": "words stemmed by Porter's rules",
  "LEX-HASHING": "stems hashed into signed slots",
  "VEC-INT8": "held as int8 vectors",
  "RANK-BM25": "sentences ranked by BM25",
};
const MiB = (b) => `${(b / 1048576).toFixed(2)} MiB`;
const ms = (t) => (t < 1 ? `${t.toFixed(2)} ms` : `${t.toFixed(1)} ms`);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const save = (name, type, data) => {
  const a = el("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

let last = null;
let worker = null;

// the array, a row a sentence and a column a slot: a stem counted + in the accent, counted - in green, 0 the paper
function draw(r) {
  const rows = r.sentences.length, slots = r.slots, shown = Math.min(rows, 400);
  const tall = Math.max(1, Math.min(16, Math.round(slots / 4 / Math.max(1, shown))));
  const cv = out.canvas, ctx = cv.getContext("2d");
  cv.width = slots; cv.height = shown * tall;
  const css = getComputedStyle(document.documentElement), plus = css.getPropertyValue("--accent").trim() || "#b85c00", minus = css.getPropertyValue("--good").trim() || "#137049";
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < shown; i++) for (let j = 0; j < slots; j++) {
    const v = r.codes[i * slots + j];
    if (!v) continue;
    ctx.globalAlpha = 0.18 + 0.82 * (Math.abs(v) / 127);
    ctx.fillStyle = v > 0 ? plus : minus;
    ctx.fillRect(j, i * tall, 1, tall);
  }
  ctx.globalAlpha = 1;
  out.cap.replaceChildren(`${rows} sentence${rows === 1 ? "" : "s"} × ${slots} slots: ${r.bytes.length} bytes, digest ${r.digest.slice(0, 16)}…${shown < rows ? ` The first ${shown} rows are drawn.` : ""} Each sentence's largest count is 127. `,
    el("span", "swatch swatch-plus"), "a stem counted with the hash's plus sign ", el("span", "swatch swatch-minus"), "with its minus sign");
  out.figure.hidden = false;
}

// the sentences the question finds: those scoring above 0. BM25 counts a word against a sentence where most sentences
// hold it, and a sentence with none of the question's words scores 0, so the rest of the top are left out here (the
// lines printed below keep them all)
function rank(r) {
  const found = r.ranked.filter(([, s]) => BigInt(s) > 0n);
  out.rank.replaceChildren(...found.map(([i, s]) => {
    const li = el("li"), score = Number(s) / 65536;
    li.append(el("q", "", r.sentences[i]), el("span", "try-score", `sentence ${i + 1} · BM25 ${score.toFixed(4)} · ${s} at 2^-16`));
    return li;
  }));
  out.none.textContent = found.length ? "" : `No sentence holds a word of the question that is rare in the text${r.asked.length ? `: its words ${r.asked.map((w) => `“${w}”`).join(", ")} are in most sentences or in none` : ""}.`;
  out.ranked.hidden = false;
}

// the programs, redrawn when the question or the slots are not the sample's
function code(question, slots) {
  const p = programs({ question, slots });
  for (const lang of ["python", "javascript", "rust"]) {
    const c = document.querySelector(`#try-code #ed-p-${lang} code`);
    if (c) c.replaceChildren(highlight(p[lang], lang));
  }
}

function run() {
  const text = form.text.value, question = form.q.value, slots = +form.slots.value;
  if (!text.trim()) { out.status.textContent = "Paste a text first."; return; }
  worker?.terminate();
  out.steps.replaceChildren();
  out.status.textContent = "Starting a Worker…";
  form.go.disabled = true;
  const w = new Worker(new URL("./text-worker.js", import.meta.url), { type: "module" });
  worker = w;
  const t0 = performance.now();
  const end = () => { w.terminate(); if (worker === w) worker = null; form.go.disabled = false; };
  w.onerror = (e) => { out.status.textContent = `The Worker failed: ${e.message || "it could not start"}`; end(); };
  w.onmessage = ({ data: m }) => {
    if (m.type === "ready") {
      out.status.textContent = `A Worker loaded fastwsp ${m.version} in ${ms(m.loadMs)}; its module holds ${MiB(m.memory)}.`;
      w.postMessage({ text, question, slots });
    } else if (m.type === "step") {
      const li = el("li");
      const a = el("a", "", m.code); a.href = `/algorithms/${m.code.toLowerCase()}/`;
      li.append(a, el("span", "try-what", STEP[m.code] || ""), el("span", "try-ms", `${ms(m.ms)} · ${MiB(m.memory)}`));
      out.steps.append(li);
    } else if (m.type === "done") {
      const r = m.result;
      last = { ...r, text, question };
      draw(r); rank(r);
      out.lines.textContent = m.lines.join("\n");
      out.files.hidden = false;
      const disk = m.opfs.written ? `wrote its ${m.opfs.written} bytes to the browser's private file system and read them back ${m.opfs.same ? "the same" : "DIFFERENT"}` : `kept nothing on disk: ${m.opfs.why}`;
      out.status.textContent = `${r.sentences.length} sentences, ${r.words} words, ${r.distinct} distinct stems. Inside fastwsp ${ms(m.spent.core)}; the Worker ${disk}; its module held ${MiB(m.memory)}, given back as it closed. ${ms(performance.now() - t0)} in all.`;
      if (question !== QUESTION || slots !== 256) code(question, slots);
      end();
    } else if (m.type === "error") {
      out.status.textContent = `Stopped: ${m.message}.`;
      end();
    }
  };
}

form.go.addEventListener("click", run);
$("try-dl-vectors").addEventListener("click", () => last && save("your-text.vectors", "application/octet-stream", last.bytes));
$("try-dl-json").addEventListener("click", () => last && save("your-text.json", "application/json", JSON.stringify({ slots: last.slots, sentences: last.sentences, digest: last.digest, codes: Array.from(last.codes) })));
$("try-dl-text").addEventListener("click", () => save("text.txt", "text/plain", form.text.value || SAMPLE));
// once the page is idle, a first run on the sample, so the array is there to see
(window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => { if (!last && !worker) run(); });
