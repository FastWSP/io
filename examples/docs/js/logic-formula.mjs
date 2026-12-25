import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { canonical } = ground.logic;

const loose = "real x\nreal y\n\na:  ((1 x+ 2/4 y>=0.50))";
assert.equal(canonical(loose), "real x\nreal y\na: x + 1/2 y >= 1/2\n");
// Every line that does not read is named, with its number and the first thing wrong with it.
assert.throws(() => canonical("real x\nc: y <= 1\nreal x\nd: x <\n"), {
  name: "GrammarError",
  errors: [
    [2, "y is not declared"],
    [3, "a declaration after a claim"],
    [4, "unexpected end of line"],
  ],
});
