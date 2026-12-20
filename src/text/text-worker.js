// The home page's Worker: fastwsp's WebAssembly runs here, off the page's thread, on what a visitor pastes. The page
// starts one for each run and closes it after: a WebAssembly memory grows and never shrinks, and closing the Worker is
// what gives it back. Each call into fastwsp is synchronous and timed; between calls the Worker reports, and the
// vectors go to the browser's private file system (OPFS) and are read back. Nothing leaves the browser.
//
// To the page:
//   { type: "ready", version, loadMs, memory }      the package loaded, its module instantiated
//   { type: "step", code, ms, memory, says }        one step done: its algorithm, its time inside fastwsp, the memory
//   { type: "done", result, lines, spent, memory, opfs }
//   { type: "error", message }
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";
import { run, lines, RULES } from "./text.js";

const started = performance.now();
// the glue's init gives back the instance the package already made: its memory is the module's own
const wasm = await init();
const memory = () => wasm.memory.buffer.byteLength;
postMessage({ type: "ready", version: fw.version, loadMs: performance.now() - started, memory: memory() });

const text = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.text();
};

// the vectors' bytes to OPFS and back, through a handle only a Worker may hold; where the browser has no OPFS, says so
async function opfs(bytes) {
  if (!navigator.storage?.getDirectory) return { written: 0, back: null, why: "this browser offers no private file system" };
  const t = performance.now();
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("fastwsp", { create: true });
  const file = await dir.getFileHandle("your-text.vectors", { create: true });
  if (!file.createSyncAccessHandle) return { written: 0, back: null, why: "this browser cannot write the private file system from a Worker" };
  const h = await file.createSyncAccessHandle();
  try {
    h.truncate(0);
    h.write(bytes, { at: 0 });
    h.flush();
    const back = new Uint8Array(h.getSize());
    h.read(back, { at: 0 });
    return { written: bytes.length, back, ms: performance.now() - t };
  } finally {
    h.close();
  }
}

onmessage = async ({ data }) => {
  try {
    const [splitter, porter] = await Promise.all([text(RULES.splitter), text(RULES.porter)]);
    const spent = { core: 0, opfs: 0 };
    const t0 = performance.now();
    const result = run(fw, { splitter, porter }, data, (code, fn) => {
      const t = performance.now();
      const out = fn();
      const ms = performance.now() - t;
      spent.core += ms;
      if (code !== "read") postMessage({ type: "step", code, ms, memory: memory() });
      return out;
    });
    // the array as bytes, written to OPFS and read back: they must read as the same vectors
    const disk = await opfs(result.bytes);
    spent.opfs = disk.ms || 0;
    let same = null;
    if (disk.back) {
      const again = fw.ground.vec.Int8Vectors.read(disk.back);
      same = again.digest() === result.digest;
      again.free?.();
    }
    postMessage({
      type: "done", lines: lines(result), memory: memory(), total: performance.now() - t0, spent,
      opfs: { written: disk.written, same, why: disk.why || "" },
      result: { slots: result.slots, sentences: result.sentences, stems: result.stems, words: result.words, distinct: result.distinct, codes: result.codes, digest: result.digest, bytes: result.bytes, asked: result.asked, ranked: result.ranked },
    });
  } catch (e) {
    postMessage({ type: "error", message: e?.message || String(e) });
  }
};
