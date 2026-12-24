import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { editDistance } = ground.align;

const first = [..."kitten"];
const second = [..."sitting"];
assert.equal(editDistance(first, second, 56), 3);
assert.throws(() => editDistance(first, second, 55));
// Tokens are compared whole.
assert.equal(editDistance(["ab", "c"], ["a", "bc"], 9), 2);
