import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { interCoder } = measure.stat;

const k = interCoder([0, 0, 1, 1], [0, 1, 1, 1], 2);
assert.equal(k.observed, "3/4");
// Cohen: chance from each coder's own shares, 1/2 · 1/4 + 1/2 · 3/4.
assert.deepEqual([k.cohenExpected, k.cohenKappa], ["1/2", "1/2"]);
// Scott: chance from the pooled shares, (3/8)² + (5/8)².
assert.deepEqual([k.scottExpected, k.scottPi], ["17/32", "7/15"]);
