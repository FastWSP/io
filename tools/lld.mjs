// fastwsp.com: reads fastwsp's design, FASTWSP-SPEC-LLD.md ("the low-level design of fastwsp"), at the tag of the
// release the site pins, into src/data/lld.json: the document as the tag holds it, word for word, and its headings
// with the anchors GitHub gives them, so a link into the design on GitHub has a page here that holds the same anchor.
// The pages are drawn from it by tools/lld-pages.mjs, at /lld/. Run at each pin: `npm run lld`.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies["@fastwsp/fastwsp"];
const FILE = "FASTWSP-SPEC-LLD.md";
const url = `https://raw.githubusercontent.com/FastWSP/fastwsp/v${pin}/${FILE}`;
const r = await fetch(url, { headers: { "User-Agent": "fastwsp.com site build" } });
if (!r.ok) throw new Error(`${url}: ${r.status}`);
const text = (await r.text()).replace(/\r\n/g, "\n");
if (!text.startsWith("# FASTWSP-SPEC-LLD")) throw new Error(`${FILE} at v${pin} does not start with its title`);
// GitHub's anchor for a heading: lower case, punctuation but - and _ dropped, each space a -, a repeat numbered
export const githubAnchor = (h, seen) => {
  const base = h.replace(/<[^>]+>/g, "").replace(/`/g, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
  const n = seen.get(base) || 0;
  seen.set(base, n + 1);
  return n ? `${base}-${n}` : base;
};
const seen = new Map();
let fence = false;
const headings = [];
text.split("\n").forEach((line, i) => {
  if (/^```/.test(line)) fence = !fence;
  const m = !fence && /^(#{1,6}) (.+)$/.exec(line);
  if (m) headings.push({ level: m[1].length, title: m[2], anchor: githubAnchor(m[2], seen), line: i + 1 });
});
// a heading whose words change takes a new anchor, while a link made before still points at its old one: each heading
// carries forward every anchor it has had, matched by its section number, and the pages draw each one at it. A heading
// with no number that loses its anchor stops the run, to be settled by hand, since nothing says where it went.
const was = (() => { try { return JSON.parse(readFileSync(join(root, "src/data/lld.json"), "utf8")).headings; } catch { return []; } })();
const numOf = (h) => (/^(\d+(?:\.\d+)*)\.?\s/.exec(h.title) || [])[1] || null;
const now = new Set(headings.map((h) => h.anchor));
for (const old of was) {
  const into = now.has(old.anchor) ? headings.find((h) => h.anchor === old.anchor) : numOf(old) && headings.find((h) => numOf(h) === numOf(old));
  if (!into) throw new Error(`the design at v${pin} has no heading for ${old.anchor}, which it had: say where a link to it goes`);
  const keep = [...(old.was || []), ...(old.anchor === into.anchor ? [] : [old.anchor])].filter((a) => a !== into.anchor && !now.has(a));
  if (keep.length) into.was = [...new Set([...(into.was || []), ...keep])];
}
writeFileSync(join(root, "src/data/lld.json"), JSON.stringify({ version: pin, file: FILE, source: `https://github.com/FastWSP/fastwsp/blob/v${pin}/${FILE}`, headings, text }, null, 1) + "\n");
console.log(`src/data/lld.json: ${FILE} at v${pin}, ${text.length} characters, ${text.split("\n").length} lines, ${headings.length} headings (${headings.filter((h) => h.level === 2).length} chapters), ${headings.flatMap((h) => h.was || []).length} earlier anchors kept`);
