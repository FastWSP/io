// Where the playground keeps a visitor's texts: one folder of the browser's private file system (OPFS), read by the
// Worker that stores them (store-worker.js) and by the Worker that plays them (play-worker.js). No DOM.

export const FOLDER = "fastwsp-play";
export const NONE = "this browser offers no private file system here";
// the most of a text the playground takes, in characters: a play counts every pair of near words, in one tab's memory
export const MOST = 2_000_000;

// the folder, made when it is not there; null where the browser has no OPFS (or refuses it, as some private windows do)
export async function folder() {
  if (!globalThis.navigator?.storage?.getDirectory) return null;
  try {
    return await (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
  } catch {
    return null;
  }
}

// a text by its name there
export async function textOf(name) {
  const dir = await folder();
  if (!dir) throw new Error(NONE);
  return (await (await dir.getFileHandle(name)).getFile()).text();
}

// the name a loaded file is kept under: its own, without what a file system would read as a path, and no longer than 80
export const nameOf = (file) => (file.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/^[.\s-]+/, "").slice(0, 80).trim() || "text");
