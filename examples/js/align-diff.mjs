import { ground } from "@fastwsp/fastwsp";
const { Script, commonLength, diffScript, editScript } = ground.align;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// a script's runs, written out
const written = (s) => s.runs.map(([step, count]) => `${step} ${count}`).join(", ");

// two drafts of a recipe card: the lines are the tokens, each compared whole
const before = [
  "weigh the flour", "warm the milk", "add the yeast",
  "knead ten minutes", "rest an hour", "bake"
];
const after = [
  "weigh the flour", "warm the water", "add the yeast", "add the salt",
  "knead ten minutes", "rest an hour", "shape", "bake"
];
// the caller states the table it allows: a cell for each pair of positions, ends included
const cells = (before.length + 1) * (after.length + 1);
const common = commonLength(before, after, cells);
const sizes = `${before.length} lines before, ${after.length} after`;
console.log(`${sizes}: ${common} in common, in their order`);

// the script read against the two drafts: a line kept, a line put in (+), a line taken out (-)
const script = diffScript(before, after, cells);
const mark = { keep: " ", insert: "+", delete: "-" };
let i = 0, j = 0;
for (const [step, count] of script.runs) {
  for (let k = 0; k < count; k++) {
    const line = step === "insert" ? after[j] : before[i];
    console.log(`  ${mark[step]} ${line}`);
    if (step !== "insert") i += 1;
    if (step !== "delete") j += 1;
  }
}
// its cost is the two lengths less twice what it keeps:
// the longest common subsequence gives the shortest script
const moves = `${script.deleted} taken out, ${script.inserted} put in`;
const formula = `${before.length} + ${after.length} - 2 x ${script.kept}`;
const total = before.length + after.length - 2 * script.kept;
console.log(`cost ${script.cost}: ${moves}; ${formula} = ${total}`);

// checked in one pass with no table:
// the kept lines are common to both, in order, and the cost is reached
const checked = refusal(() => script.check(before, after));
console.log(`checked against the two drafts: ${checked}`);
const twice = refusal(() => script.check(before, before));
console.log(`checked against the first draft twice: ${twice}`);
// a script of this kind has no substitution, and says its kind in its text
const substituted = refusal(() => new Script("diff", [["keep", 1], ["substitute", 1]]));
console.log(`a diff with a substitution: ${substituted}`);
console.log(script.text().trimEnd().split("\n").join(" | "));

// with substitutions allowed the same change costs less:
// a substitution is a line taken out and a line put in
const edit = editScript(before, after, cells);
const asEdits = `cost ${edit.cost} (${written(edit)})`;
console.log(`as edits: ${asEdits}, against ${script.cost} with none substituted`);

// letters as tokens, and of several shortest scripts always the same one
const [first, second] = [[..."ABCABBA"], [..."CBABAC"]];
const letters = diffScript(first, second, 56);
const shared = `${commonLength(first, second, 56)} letters in common`;
console.log(`ABCABBA to CBABAC: ${shared}, cost ${letters.cost} (${written(letters)})`);
const turned = diffScript(["a", "b"], ["b", "a"], 9);
console.log(`a b to b a: ${written(turned)}`);
// one cell fewer than the table has is refused before any work
const fewer = refusal(() => commonLength(before, after, cells - 1));
console.log(`with ${cells - 1} cells stated: ${fewer}`);
script.free(); edit.free(); letters.free(); turned.free();
