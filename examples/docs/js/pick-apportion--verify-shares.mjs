import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Shares, apportion, verifyShares } = ground.pick;

const claims = [3, 1];
const s = apportion(claims, 2, "jefferson");
assert.deepEqual(s.only, [2, 0]);
assert.deepEqual(verifyShares(claims, s), []);
// One seat each is not what rounding down gives, and the checker says so.
const forged = new Shares("jefferson", 2, [1, 1], [], 0);
assert.ok(verifyShares(claims, forged).length > 0);
for (const value of [s, forged]) value.free();
