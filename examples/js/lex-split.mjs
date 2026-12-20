import { readFileSync } from "node:fs";
import { ground } from "@fastwsp/fastwsp";
const { Pieces, Splitter } = ground.lex;

// fastwsp holds no language: the rules come in as a value, read whole and named by the digest of its bytes
const splitter = Splitter.read(readFileSync("examples/data/lex-splitter.txt", "utf8"));
console.log(`the splitter: ${splitter.bytes().length} bytes, digest ${splitter.digest().slice(0, 16)}...`);

const text = 'Dr. Land met Prof. Doig at the LSE. "Branch and bound?" she asked. They wrote it in 1960.\n\n' +
  "The method:\n1. bound each branch;\n2. drop the ones that cannot win.";
const pieces = splitter.split(text);
pieces.paragraphs().forEach((paragraph, i) => {
  for (const sentence of paragraph) console.log(`  paragraph ${i}: ${sentence}`);
});
// a list item is a sentence of its own, and its marker never ends one; an abbreviation never does either
console.log("words:", splitter.words("The rules don't hold a language: they cut words, that's all.").join(" | "));
const back = Pieces.read(pieces.text()).digest() === pieces.digest();
console.log("the pieces read back from their text:", back ? "the same" : "different");
