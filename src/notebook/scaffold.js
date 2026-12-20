// /notebook/scaffold/: the second notebook's laws, run again in the reader's browser at a button. A Worker runs each
// code cell through fastwsp's WebAssembly build (scaffold-worker.js); each cell's printed text is set under what it
// printed when the notebook was stored, and marked the same or not, character for character.
// the notebook's laws, read from what it printed when stored, as the page shows it: each law's number, state and
// codes; its claim; and the test that holds it
const LAW = /^law (\d+) +(\w+) +(.+)\n {4}(.+)\n {4}held by (.+)$/gm;
const laws = [...document.querySelectorAll(".nb-cell > .snip > .ed-out .nb-out")].flatMap((pre) => [...pre.textContent.matchAll(LAW)])
  .map((m) => ({ n: +m[1], codes: m[3] === "the registry" ? [] : m[3].split(" "), claim: m[4], held_by: m[5] }));

const bar = document.querySelector("#run-laws");
if (bar && laws.length) {
  const go = bar.querySelector("button"), status = bar.querySelector(".live-status");
  const say = (t) => { status.textContent = t; };
  go.addEventListener("click", () => {
    go.disabled = true;
    bar.removeAttribute("data-done");
    for (const old of document.querySelectorAll(".nb-here")) old.remove();
    say("Loading fastwsp…");
    const w = new Worker(new URL("./scaffold-worker.js", import.meta.url), { type: "module" });
    let same = 0, differ = 0, version = "";
    const finish = (kind, text) => { say(text); bar.dataset.done = kind; go.disabled = false; go.textContent = "Run them again"; w.terminate(); };
    w.onmessage = ({ data: m }) => {
      if (m.type === "ready") { version = m.version; say(`fastwsp ${version} loaded in ${Math.round(m.ms)} ms; running the laws…`); w.postMessage({ laws }); }
      else if (m.type === "cell") {
        const cell = document.querySelector(`.nb-cell[data-cell="${m.cell}"]`);
        const stored = cell.querySelector(".nb-out").textContent, ok = m.printed === stored;
        ok ? same++ : differ++;
        cell.dataset.same = String(ok);
        const out = document.createElement("div");
        out.className = "ed-out nb-here";
        const head = document.createElement("p"), pre = document.createElement("pre");
        head.textContent = ok ? `Printed here, by fastwsp ${version} in your browser: the same, character for character` : `Printed here, by fastwsp ${version} in your browser: not what was stored`;
        pre.className = "nb-out";
        pre.textContent = m.printed;
        out.append(head, pre);
        cell.querySelector(".snip").append(out);
        say(`Cell ${same + differ} of ${document.querySelectorAll(".nb-cell").length} run, in ${Math.round(m.ms)} ms…`);
      } else if (m.type === "done") {
        const n = same + differ;
        finish(differ ? "differs" : "same", differ ? `${differ} of ${n} cells printed something else than was stored.` : `All ${laws.length} laws green, in ${Math.round(m.ms)} ms in fastwsp's WebAssembly build: every one of the ${n} cells printed here what Python printed when the notebook was stored, character for character.`);
      } else if (m.type === "error") finish("error", `Stopped: ${m.message}`);
    };
    w.onerror = (e) => finish("error", `Stopped: ${e.message}`);
  });
}
