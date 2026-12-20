import { readFileSync } from "node:fs";
import { ground } from "@fastwsp/fastwsp";
const { SuffixRules, TermMap } = ground.lex;

// Porter's rules of 1980, written in his own notation and read as a value; the crate runs whatever rules it is given
const rules = SuffixRules.read(readFileSync("examples/data/lex-porter-1980.txt", "utf8"));
console.log(`the rules: ${rules.bytes().length} bytes, digest ${rules.digest().slice(0, 16)}...`);
for (const word of ["caresses", "ponies", "relational", "conditional", "hopping", "generalization", "agreed", "sky"]) {
  console.log(`  ${word} -> ${rules.stem(word)}, measure ${rules.measure(word)}`);
}

// any other normaliser's output comes in as a term map; what it does not hold is counted
const irregular = TermMap.read("term-map\nmice\tmouse\nran\trun\n");
const { terms, outside } = irregular.map(["mice", "ran", "fast"]);
console.log("mice ran fast ->", terms.join(" "), `(${outside} not in the map)`);
try {
  SuffixRules.read("suffix-rules\nletters a b\nstep 1a\nX -> Y\n");
} catch (e) {
  console.log("rules that do not read:", e.name, e.message);
}
