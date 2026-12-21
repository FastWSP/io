import assert from "node:assert/strict";
import { law } from "@fastwsp/fastwsp";

const { compiledSize, params } = law.count;
// 4 rules over 2 inputs, with 3 distinct comparisons and 2 actions: widths [2, 6, 4, 2].
assert.equal(compiledSize(2, 3, 4, 2, "weighted"), params([2, 6, 4, 2]));
assert.equal(compiledSize(2, 3, 4, 2, "weighted"), "56"); // a count, as exact text
// The layered layout adds a layer of 4 units.
assert.equal(compiledSize(2, 3, 4, 2, "layered"), params([2, 6, 4, 4, 2]));
