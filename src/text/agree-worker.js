// The agreement tool's Worker (src/text/agree.js): two coders' labels read and counted off the page's thread, fastwsp's
// fold given the confusion table cell by cell, and the Worker closed after, which gives its memory back.
//
// To the page:
//   { type: "ready", version, loadMs, memory }
//   { type: "done", read: { coders, skipped }, result, lines, tsv, ms, memory }
//   { type: "error", message }
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";
import { read, run, lines, tsv } from "./agree.js";

const started = performance.now();
const wasm = await init();
const memory = () => wasm.memory.buffer.byteLength;
postMessage({ type: "ready", version: fw.version, loadMs: performance.now() - started, memory: memory() });

onmessage = ({ data: { text, named } }) => {
  try {
    const t = performance.now();
    const pasted = read(text, { named });
    const result = run(fw, pasted);
    postMessage({ type: "done", read: { coders: pasted.coders, skipped: pasted.skipped }, result, lines: lines(result), tsv: tsv(pasted), ms: performance.now() - t, memory: memory() });
  } catch (e) {
    postMessage({ type: "error", message: e?.message || String(e) });
  }
};
