// fastwsp's second notebook, its laws run again here: a Worker loads fastwsp's WebAssembly build and runs each code
// cell of the notebook (scaffold-laws.js), and posts what it printed, cell by cell, to the page, which sets it beside
// what the cell printed when the notebook was stored.
//   from the page: { laws }, the notebook's laws as its stored output names them
//   to the page:   { type: "ready", version, ms }, then { type: "cell", cell, printed, ms } for each code cell, then
//                  { type: "done", ms, memory }, or { type: "error", message } where a law's body fails
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";
import { cells, sha256 } from "./scaffold-laws.js";

const started = performance.now();
const wasm = await init();
postMessage({ type: "ready", version: fw.version, ms: performance.now() - started });
onmessage = async ({ data: { laws } }) => {
  const t0 = performance.now();
  try {
    for await (const { cell, printed } of cells(fw, laws, sha256)) postMessage({ type: "cell", cell, printed, ms: performance.now() - t0 });
    postMessage({ type: "done", ms: performance.now() - t0, memory: wasm.memory.buffer.byteLength });
  } catch (e) {
    postMessage({ type: "error", message: e.message });
  }
};
