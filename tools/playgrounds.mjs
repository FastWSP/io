// Which algorithm plays where in the lab, read from the lab's own source (src/lab) each time the site is built:
// a place of its own (the systems that src/lab/systems/index.js imports; kit.js is their shared helpers), a scene
// (src/lab/scenes), or a tool that works on the bench (toolbox.js's RUN). tools/pages.mjs links each algorithm's page
// to its playground from this, and vite.config.js lists the places on the home page.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const LAB = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lab");
const read = (f) => readFileSync(join(LAB, f), "utf8");
const str = (text, key) => { const m = text.match(new RegExp(`\\b${key}: '((?:[^'\\\\]|\\\\.)*)'`)); return m ? m[1].replace(/\\'/g, "'") : null; };
const list = (text, key) => { const m = text.match(new RegExp(`\\b${key}: \\[([^\\]]*)\\]`)); return m ? [...m[1].matchAll(/'([A-Z0-9-]+)'/g)].map((x) => x[1]) : []; };

export function playgrounds() {
  const places = [...read("systems/index.js").matchAll(/^import \w+ from '\.\/([\w-]+\.js)';$/gm)].map((m) => m[1]).sort().map((f) => {
    const t = read(`systems/${f}`);
    return { id: str(t, "id"), name: str(t, "name"), who: str(t, "who"), lede: str(t, "lede"), codes: list(t, "codes") };
  });
  const scenes = readdirSync(join(LAB, "scenes")).filter((f) => f.endsWith(".js")).sort().map((f) => {
    const t = read(`scenes/${f}`);
    return { id: str(t, "id"), title: str(t, "title"), lede: str(t, "lede"), caps: list(t, "caps") };
  });
  const run = read("toolbox.js").match(/export const RUN = new Set\(\[([\s\S]*?)\]\)/);
  if (!run) throw new Error("src/lab/toolbox.js: RUN, the tools that work on the bench, was not found");
  const tools = [...run[1].matchAll(/'([A-Z0-9-]+)'/g)].map((x) => x[1]);
  for (const p of places) if (!p.id || !p.name || !p.who || !p.lede || !p.codes.length) throw new Error(`src/lab/systems: a place without its id, name, people, lede or codes: ${JSON.stringify(p)}`);
  for (const s of scenes) if (!s.id || !s.title) throw new Error(`src/lab/scenes: a scene without its id or title: ${JSON.stringify(s)}`);
  return { places, scenes, tools };
}
