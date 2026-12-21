// "Run the JavaScript here", under the library's own example on an algorithm's page: the example's JavaScript run in a
// Worker in this browser, against the WebAssembly this site serves, given an assert that counts its checks
// (src/site/assert.js). It says how many held, or the one that stopped it.
const ms = (t) => (t < 1 ? `${(t * 1000).toFixed(0)} µs` : t < 100 ? `${t.toFixed(1)} ms` : `${Math.round(t)} ms`);
const mib = (b) => `${(b / 1048576).toFixed(1)} MiB`;
const asserts = (n) => `${n} assert${n === 1 ? "" : "s"}`;
for (const box of document.querySelectorAll(".dx-run")) {
  const go = box.querySelector(".dx-go"), said = box.querySelector(".dx-said");
  go.addEventListener("click", () => {
    go.disabled = true;
    delete box.dataset.done;
    said.textContent = "Loading fastwsp in a Worker…";
    const w = new Worker(new URL("./run-worker.js", import.meta.url), { type: "module" });
    const end = (how) => { w.terminate(); go.disabled = false; box.dataset.done = how; };
    w.onerror = (e) => { said.textContent = `The Worker could not start: ${e.message || "no reason was given"}.`; end("error"); };
    w.onmessage = ({ data: m }) => {
      if (m.type === "ready") { said.textContent = `fastwsp ${m.version} loaded in ${ms(m.loadMs)}. Running…`; w.postMessage({ doc: box.dataset.doc }); return; }
      if (m.type === "error") {
        said.textContent = m.name === "AssertionError"
          ? `Assert ${m.asserts} did not hold: ${m.message}. A fault, which this site's tests are there to catch.`
          : `It stopped after ${asserts(m.asserts)}: ${m.name}: ${m.message}`;
        end("error");
        return;
      }
      box.dataset.asserts = m.asserts;
      said.textContent = `Ran here in ${ms(m.ms)}: ${asserts(m.asserts)}, every one holding, in ${mib(m.memory)} of WebAssembly memory.`;
      end("ok");
    };
  });
}
