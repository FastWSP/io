import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Permutations } = measure.stat;

// Two blocks of two units: 2!·2! = 4 arrangements, the identity and 3 others, all dealt.
const perms = new Permutations([2, 2], 100, 1, "example");
assert.ok(perms.exhaustive);
assert.equal(perms.count, 3);
assert.deepEqual(perms.arrangement(0), [0, 1, 3, 2]);
// The caller's statistic at each arrangement, against the observed 5: one reaches it.
const p = perms.pValue(5, [1, 5, 2]);
assert.deepEqual([p.extreme, p.arrangements], [1, 3]);
assert.equal(p.p, "1/2"); // (1 + 1)/(3 + 1)
