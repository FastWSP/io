import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { mcnemar, selectivePaired } = measure.stat;

// Two classifiers on ten items, null an abstention. The first is right on seven the second
// gets wrong, and wrong on one the second gets right; they tie on the other two.
const key = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
const a = [0, 1, 0, 1, 0, 1, 0, 1, null, 0];
const b = [1, 0, 1, 0, 1, 0, 1, 1, null, 1];
const [wins, losses] = selectivePaired(a, b, key);
assert.deepEqual([wins, losses], [7, 1]);
// Fagerland, Lydersen & Laake's first table: 0.0703 and 0.0391, exactly.
const test = mcnemar(wins, losses);
assert.equal(test.exact, "9/128");
assert.equal(test.midExact, "5/128");
// Past 127 discordant items the fractions pass 128 bits; the bounds always hold the value.
const large = mcnemar(400, 600);
assert.equal(large.exact, null);
assert.ok(2.7e-10 < large.bounds.lo && large.bounds.hi < 2.8e-10);
