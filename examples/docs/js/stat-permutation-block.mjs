import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { blockTest, verifyBlockTest } = measure.stat;

// Three pairs, each pair's two units exchangeable: 2·2·2 = 8 arrangements, all taken.
const values = [5, 3, 4, 1, 6, 2];
const weights = [1, -1, 1, -1, 1, -1];
const test = blockTest(values, weights, [2, 2, 2], "upper", 100, 1n, "example");
assert.ok(test.exact);
assert.deepEqual([test.observed, test.extreme, test.arrangements], ["9", 0, 7]);
assert.equal(test.p, "1/8");
assert.deepEqual(verifyBlockTest(values, weights, test), []);
test.free();
