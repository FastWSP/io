// The home page's second Worker: a text of any size, a megabyte at a time (src/text/stream.js says what is done with
// each piece). A file is read a slice at a time and never whole; the made-up text is made again for each pass. The
// stems' numbers go to the browser's private file system (OPFS) in pass 1 and are read back from it in pass 2, so
// what the Worker holds is one piece, the vocabulary and the counts, whatever the size. The page closes the Worker
// to stop it, and at the end, which gives its memory back.
//
// To the page:
//   { type: "ready", version, loadMs, memory }
//   { type: "progress", pass, done, total, memory, sentences, distinct }   after each piece
//   { type: "done", lines, result, table, memory, peak, ms, opfs }
//   { type: "error", message }
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";
import { RULES } from "./text.js";
import { CHUNK, cutter, counter, scorer, finder, streamLines, made } from "./stream.js";

const started = performance.now();
const wasm = await init();
const memory = () => wasm.memory.buffer.byteLength;
postMessage({ type: "ready", version: fw.version, loadMs: performance.now() - started, memory: memory() });

const text = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.text();
};

// the text, a piece at a time with how far it has come: a File by slices, or the made-up text made again
function source(data) {
  if (data.file) {
    const f = data.file;
    return {
      total: f.size,
      async *pieces() {
        const dec = new TextDecoder();
        for (let at = 0; at < f.size; at += CHUNK) yield [dec.decode(await f.slice(at, at + CHUNK).arrayBuffer(), { stream: true }), Math.min(f.size, at + CHUNK)];
        const tail = dec.decode();
        if (tail) yield [tail, f.size];
      },
    };
  }
  return {
    total: data.made,
    async *pieces() {
      let buf = "", at = 0;
      for (const p of made(data.made)) { buf += p; at += p.length; if (buf.length >= CHUNK) { yield [buf, at]; buf = ""; } }
      if (buf) yield [buf, at];
    },
  };
}

// where pass 1's numbers go: a file in OPFS through a handle only a Worker may hold, or, where the browser has none,
// this Worker's memory (and the page is told)
async function store() {
  const why = !navigator.storage?.getDirectory ? "this browser offers no private file system" : null;
  if (!why) {
    try {
      const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("fastwsp", { create: true });
      // a stopped run may have left its file: each run writes its own, and takes away the others it can
      for await (const name of dir.keys()) if (name.endsWith(".numbers")) await dir.removeEntry(name).catch(() => {});
      const name = `stream-${Date.now()}.numbers`, file = await dir.getFileHandle(name, { create: true });
      if (file.createSyncAccessHandle) {
        const h = await file.createSyncAccessHandle();
        let size = 0;
        return {
          where: "opfs",
          write(nums) { const b = new Uint8Array(nums.buffer, nums.byteOffset, nums.byteLength); h.write(b, { at: size }); size += b.length; },
          get size() { return size; },
          *read() { const buf = new Uint8Array(CHUNK); for (let at = 0; at < size; at += CHUNK) { const n = h.read(buf, { at }); yield [new Uint32Array(buf.buffer, 0, n >> 2), at + n]; } },
          async close() { h.close(); await dir.removeEntry(name).catch(() => {}); },
        };
      }
    } catch { /* below */ }
  }
  const held = [];
  let size = 0;
  return {
    where: "memory", why: why || "this browser cannot write the private file system from a Worker",
    write(nums) { held.push(nums); size += nums.byteLength; },
    get size() { return size; },
    *read() { let at = 0; for (const n of held) { at += n.byteLength; yield [n, at]; } },
    async close() { held.length = 0; },
  };
}

onmessage = async ({ data }) => {
  let disk = null;
  try {
    const [splitter, porter] = await Promise.all([text(RULES.splitter), text(RULES.porter)]);
    const rules = { splitter, porter }, src = source(data), ms = [0, 0, 0];
    let peak = memory();
    const tick = (pass, done, total, extra = {}) => { peak = Math.max(peak, memory()); postMessage({ type: "progress", pass, done, total, memory: memory(), ...extra }); };
    disk = await store();
    // pass 1: the counts, and the numbers written out
    let t = performance.now();
    const c = counter(fw, rules), cut = cutter();
    for await (const [piece, at] of src.pieces()) {
      const run = cut.feed(piece);
      if (run) disk.write(c.add(run));
      tick(1, at, src.total, { sentences: c.sentences, distinct: c.vocabulary.size });
    }
    const last = cut.end();
    if (last) disk.write(c.add(last));
    ms[0] = performance.now() - t;
    if (!c.words) throw new Error("the text has no word in it");
    // pass 2: every sentence scored, the best kept
    t = performance.now();
    const asked = c.asked(data.question), s = scorer(c.collection, asked);
    for (const [nums, at] of disk.read()) { s.read(nums); tick(2, at, disk.size); }
    ms[1] = performance.now() - t;
    // pass 3: the words of the best
    t = performance.now();
    const f = finder(fw, rules, s.best.map(([i]) => i)), again = cutter();
    for await (const [piece, at] of src.pieces()) {
      const run = again.feed(piece);
      if (run) f.add(run);
      tick(3, at, src.total);
      if (f.found.size === s.best.length) break;
    }
    if (f.found.size < s.best.length) { const rest = again.end(); if (rest) f.add(rest); }
    ms[2] = performance.now() - t;
    const words = [...c.vocabulary.keys()];
    const result = { sentences: c.sentences, words: c.words, distinct: c.vocabulary.size, paragraphs: c.paragraphs, cuts: cut.cuts, top: 5, best: s.best, scored: s.scored, texts: s.best.map(([i]) => f.found.get(i)), asked: asked.map((i) => words[i]) };
    const table = c.table();
    c.free(); f.free();
    const opfs = { where: disk.where, bytes: disk.size, why: disk.why || "" };
    await disk.close();
    postMessage({ type: "done", lines: streamLines(result), result, table, memory: memory(), peak, ms, opfs });
  } catch (e) {
    try { await disk?.close(); } catch { /* the error below says what went wrong */ }
    postMessage({ type: "error", message: e?.message || String(e) });
  }
};
