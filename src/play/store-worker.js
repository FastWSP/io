// The playground's texts, kept in the browser's private file system (OPFS), in a folder of their own: a text a
// visitor loads is written there once and read from there by every play after, on this visit and the next. Nothing
// leaves the browser. A Worker, because only a Worker may hold the handle that writes in every browser; it loads
// nothing of fastwsp, answers one message and is closed by the page.
//
//   { op: "list" }                 -> { ok, texts: [{ name, bytes }] }
//   { op: "put", name, text }      -> { ok, name, bytes }
//   { op: "remove", name }         -> { ok }
//   anything, with no OPFS here    -> { ok: false, why }
import { folder, NONE } from "./store.js";

onmessage = async ({ data }) => {
  try {
    const dir = await folder();
    if (!dir) return postMessage({ ok: false, why: NONE });
    if (data.op === "put") {
      const file = await dir.getFileHandle(data.name, { create: true });
      if (!file.createSyncAccessHandle) return postMessage({ ok: false, why: "this browser cannot write its private file system from a Worker" });
      const bytes = new TextEncoder().encode(data.text), h = await file.createSyncAccessHandle();
      try { h.truncate(0); h.write(bytes, { at: 0 }); h.flush(); } finally { h.close(); }
      return postMessage({ ok: true, name: data.name, bytes: bytes.length });
    }
    if (data.op === "remove") { await dir.removeEntry(data.name); return postMessage({ ok: true }); }
    const texts = [];
    for await (const [name, handle] of dir.entries()) if (handle.kind === "file") texts.push({ name, bytes: (await handle.getFile()).size });
    texts.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    postMessage({ ok: true, texts });
  } catch (e) {
    postMessage({ ok: false, why: e?.message || String(e) });
  }
};
