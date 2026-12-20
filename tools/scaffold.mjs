// fastwsp.com: reads fastwsp's second notebook, FASTWSP-SCAFFOLD.ipynb ("How fastwsp's mathematics rests on itself"),
// at the tag of the release the site pins, into src/data/scaffold.json: each cell's kind, its text, and what it printed
// when it was stored. Its laws run against fastwsp's Python package, and the library's own gate runs them again
// (tests/test_notebook.py) and holds the stored output to a fresh run; the site shows the stored output, and runs none
// of it. Run at each pin: `npm run scaffold`.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies["@fastwsp/fastwsp"];
const FILE = "FASTWSP-SCAFFOLD.ipynb";
const url = `https://raw.githubusercontent.com/FastWSP/fastwsp/v${pin}/${FILE}`;
const r = await fetch(url, { headers: { "User-Agent": "fastwsp.com site build" } });
if (!r.ok) throw new Error(`${url}: ${r.status}`);
const nb = await r.json();
const text = (s) => (Array.isArray(s) ? s.join("") : String(s ?? ""));
const cells = nb.cells.map((c, i) => {
  if (c.cell_type !== "markdown" && c.cell_type !== "code") throw new Error(`cell ${i} is a ${c.cell_type} cell`);
  const cell = { type: c.cell_type, source: text(c.source) };
  if (c.cell_type === "code") {
    // the notebook prints text only; anything else would need a way to be shown here
    for (const o of c.outputs || []) if (o.output_type !== "stream" || o.name !== "stdout") throw new Error(`cell ${i} stored a ${o.output_type} ${o.name || ""}`);
    cell.output = (c.outputs || []).map((o) => text(o.text)).join("");
  }
  return cell;
});
// each law prints three lines: its number, its state and the codes it rests on; its claim; and the test that holds it
const LAW = /^law (\d+) +(\w+) +(.+)\n {4}(.+)\n {4}held by (.+)$/gm;
const laws = cells.flatMap((c) => [...(c.output || "").matchAll(LAW)].map((m) => ({ n: +m[1], state: m[2], codes: m[3] === "the registry" ? [] : m[3].split(" "), claim: m[4], held_by: m[5] })));
laws.forEach((l, k) => { if (l.n !== k + 1) throw new Error(`law ${l.n} is the ${k + 1}th`); });
// each law's test, found in its file at the same tag: a test the tag does not hold stops the build, and the line it
// starts on is where the page's link to it goes
const files = new Map();
for (const l of laws) {
  const [path, test, more] = l.held_by.split("::");
  if (!test || more !== undefined) throw new Error(`law ${l.n}: "${l.held_by}" is not path::test`);
  if (!files.has(path)) {
    const f = await fetch(`https://raw.githubusercontent.com/FastWSP/fastwsp/v${pin}/${path}`, { headers: { "User-Agent": "fastwsp.com site build" } });
    if (!f.ok) throw new Error(`law ${l.n}: ${path} at v${pin}: ${f.status}`);
    files.set(path, (await f.text()).split("\n"));
  }
  const at = files.get(path).findIndex((line) => new RegExp(`^\\s*(?:pub )?(?:async )?(?:fn|def) ${test}\\b`).test(line));
  if (at < 0) throw new Error(`law ${l.n}: v${pin}'s ${path} has no test ${test}`);
  Object.assign(l, { path, test, line: at + 1 });
}
const out = { version: pin, file: FILE, source: `https://github.com/FastWSP/fastwsp/blob/v${pin}/${FILE}`, cells, laws };
writeFileSync(join(root, "src/data/scaffold.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`src/data/scaffold.json: ${FILE} at v${pin}, ${cells.length} cells (${cells.filter((c) => c.type === "markdown").length} markdown, ${cells.filter((c) => c.type === "code").length} code), ${laws.length} laws, ${laws.filter((l) => l.state === "green").length} green, their tests found in ${files.size} files`);
