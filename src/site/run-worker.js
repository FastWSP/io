// "Run it here": an algorithm's JavaScript example, run in this Worker against the one wasm the site serves. Its lines
// are recorded as Node's console.log writes these programs' values, so the page can set them beside what the same
// program printed in Node, Python and Rust when the site was built.
// It says { type: "ready", version, loadMs } once loaded, then answers each message as below.
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";

const started = performance.now();
const wasm = await init();   // the instance the package made: its memory is the module's own
postMessage({ type: "ready", version: fw.version, loadMs: performance.now() - started });

const show = (v) => (typeof v === "string" ? v : typeof v === "bigint" ? `${v}n` : String(v));
// one program: its lines and its time, or why it stopped
async function one(slug) {
  const lines = [];
  const console = { log: (...a) => lines.push(a.map(show).join(" ")), info: () => {}, warn: () => {}, error: () => {} };
  try {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`no example named ${slug}`);
    const program = (await import(/* @vite-ignore */ `/run/${slug}.mjs`)).default;
    const t = performance.now();
    await program(fw, console);
    return { lines, ms: performance.now() - t };
  } catch (e) {
    return { lines, error: e?.message || String(e) };
  }
}
//   in:  { slug }     one program: { type: "done", lines, ms, memory } or { type: "error", message, lines }
//   in:  { slugs }    each in turn: { type: "one", slug, lines, ms, error } for each, then { type: "all", ms, memory }
onmessage = async ({ data: { slug, slugs } }) => {
  if (slugs) {
    const t = performance.now();
    for (const s of slugs) postMessage({ type: "one", slug: s, ...(await one(s)) });
    postMessage({ type: "all", ms: performance.now() - t, memory: wasm.memory.buffer.byteLength });
    return;
  }
  const r = await one(slug);
  postMessage(r.error ? { type: "error", message: r.error, lines: r.lines } : { type: "done", lines: r.lines, ms: r.ms, memory: wasm.memory.buffer.byteLength });
};
