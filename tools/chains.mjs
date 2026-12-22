// Each algorithm's chain, lit: a rule a code, written into src/site/site.css between its marks. Where a map of how the
// algorithms stack (src/site/stack-layout.js) has a box pointed at, or with focus, the rule for its code brings to full
// strength, and to the accent colour, everything on that code's chain: each box and line the drawing marks c-CODE, that
// is, all it rests on and all resting on it, so far as the map draws them. Run it when the library gains an algorithm:
//   node tools/chains.mjs           write the rules
//   node tools/chains.mjs --check   say whether they are written as the library has them, and stop if not
// The build (tools/pages.mjs) checks them too.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSS = join(root, "src/site/site.css");
const OPEN = "/* each algorithm's chain: written by tools/chains.mjs */\n", CLOSE = "/* end of the chains */\n";

export const chainRules = (codes) => codes.map((c) => `.scaf:has(.n-${c}:hover, .n-${c}:focus-visible) .c-${c} { opacity: 1; --on: var(--accent); --on-w: 2; }\n`).join("");

const parts = (css) => {
  const a = css.indexOf(OPEN), b = css.indexOf(CLOSE);
  if (a < 0 || b < a) throw new Error("src/site/site.css has lost the marks the chains are written between");
  return [css.slice(0, a + OPEN.length), css.slice(a + OPEN.length, b), css.slice(b)];
};
const codesOf = () => JSON.parse(readFileSync(join(root, "src/data/library.json"), "utf8")).capabilities.map((c) => c.code);

// whether the rules in site.css are the library's, one a code in its order
export function chainsCurrent() {
  return parts(readFileSync(CSS, "utf8"))[1] === chainRules(codesOf());
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = readFileSync(CSS, "utf8"), [head, , tail] = parts(css), want = chainRules(codesOf());
  if (process.argv.includes("--check")) {
    if (!chainsCurrent()) { console.error("chains: the rules in src/site/site.css are not the library's: run node tools/chains.mjs"); process.exit(1); }
    console.log(`chains: ${codesOf().length} rules, as the library has them`);
  } else {
    writeFileSync(CSS, head + want + tail);
    console.log(`chains: ${codesOf().length} rules written`);
  }
}
