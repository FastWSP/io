import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Script, editScript } = ground.align;

const [first, second] = [["the", "cat", "sat"], ["the", "dog", "sat", "down"]];
const script = editScript(first, second, 100);
assert.equal(
  script.text(),
  new Script("edit", [["keep", 1], ["substitute", 1], ["keep", 1], ["insert", 1]]).text(),
);
assert.equal(script.text(), "alignment\nkind edit\nkeep 1\nsubstitute 1\nkeep 1\ninsert 1\n");
assert.equal(script.check(first, second), undefined);
