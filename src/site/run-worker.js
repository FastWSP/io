// "Run it here": an algorithm's JavaScript example, run in this Worker against the one wasm the site serves. Its lines
// are recorded as Node's console.log writes these programs' values, so the page can set them beside what the same
// program printed in Node, Python and Rust when the site was built.
//   in:  { slug }
//   out: { type: "ready", version, loadMs } then { type: "done", lines, ms, memory } or { type: "error", message, lines }
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";

const started = performance.now();
const wasm = await init();   // the instance the package made: its memory is the module's own
postMessage({ type: "ready", version: fw.version, loadMs: performance.now() - started });

const show = (v) => (typeof v === "string" ? v : typeof v === "bigint" ? `${v}n` : String(v));
onmessage = async ({ data: { slug } }) => {
  const lines = [];
  const console = { log: (...a) => lines.push(a.map(show).join(" ")), info: () => {}, warn: () => {}, error: () => {} };
  try {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`no example named ${slug}`);
    const program = (await import(/* @vite-ignore */ `/run/${slug}.mjs`)).default;
    const t = performance.now();
    await program(fw, console);
    postMessage({ type: "done", lines, ms: performance.now() - t, memory: wasm.memory.buffer.byteLength });
  } catch (e) {
    postMessage({ type: "error", message: e?.message || String(e), lines });
  }
};
