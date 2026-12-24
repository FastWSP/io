import { ground } from "@fastwsp/fastwsp";
const { Script, editDistance, editScript, errorRate } = ground.align;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a line of a harbour log as it was said, and as it was taken down: the words are the tokens
const said = "the tide turned at nine and the boats came in before dark".split(" ");
const taken = "the tide turned at night and boats came in well before dark".split(" ");
// the caller states the table it allows: a cell for each pair of positions, ends included
const cells = (said.length + 1) * (taken.length + 1);
const least = editDistance(said, taken, cells);
const sizes = `${said.length} words said, ${taken.length} taken down`;
console.log(`${sizes}: ${least} edits at the least, in a table of ${cells} cells`);

// a script holds steps and no word: read against the two lines, each run names its words
const script = editScript(said, taken, cells);
let i = 0, j = 0;
for (const [step, count] of script.runs) {
  const heard = said.slice(i, i + count).join(" ");
  const noted = taken.slice(j, j + count).join(" ");
  const words = step === "substitute" ? `${heard} -> ${noted}` : step === "insert" ? noted : heard;
  console.log(`  ${step} ${count}: ${words}`);
  if (step !== "insert") i += count;
  if (step !== "delete") j += count;
}
console.log(
  `kept ${script.kept}, substituted ${script.substituted}, deleted ${script.deleted},`,
  `inserted ${script.inserted}: cost ${script.cost}`
);
// the word error rate: the edits over the words said, an exact fraction
console.log(`word error rate ${errorRate(said, taken, cells)}`);

// the script proves its cost is reached: checked in one pass, with no table
const checked = refusal(() => script.check(said, taken));
console.log(`checked against the two lines: ${checked}`);
const swapped = refusal(() => script.check(taken, said));
console.log(`checked with the two lines changed round: ${swapped}`);
// a forged script, every word kept, is refused at the first two words that differ
const forged = new Script("edit", [["keep", said.length]]);
const keepsAll = refusal(() => forged.check(said, taken));
console.log(`a script that keeps all ${said.length}: ${keepsAll}`);
// one cell fewer than the table has is refused before any work
const fewer = refusal(() => editDistance(said, taken, cells - 1));
console.log(`with ${cells - 1} cells stated: ${fewer}`);

// a script has one text, and a digest of it; only that text is read back
const text = script.text();
console.log(text.trimEnd().split("\n").join(" | "));
const back = Script.read(text);
const digest = script.digest();
const same = back.digest() === digest;
console.log(`digest ${digest.slice(0, 16)}, read back from its text the same: ${same}`);

// tokens are compared whole: letters, and two words cut two ways
const letters = editScript([..."kitten"], [..."sitting"], 56);
const runs = letters.runs.map(([step, count]) => `${step} ${count}`).join(", ");
console.log(`kitten to sitting by letters: ${letters.cost} (${runs})`);
const asWords = editDistance(["ab", "c"], ["a", "bc"], 9);
const asLetters = editDistance([..."abc"], [..."abc"], 16);
console.log(`"ab c" against "a bc": ${asWords} as words, ${asLetters} as letters`);
// the rate can pass 1: one word said, three taken down
const rate = errorRate(["a"], ["b", "c", "d"], 8);
console.log(`one word said, three taken down: rate ${rate}`);
script.free(); forged.free(); back.free(); letters.free();
