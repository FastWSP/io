import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Choice, choose, verifyChoice } = ground.seed;

const weights = ["1", "2", "3"];
const c = choose(weights, "plain", 7, "choice", 0, 64);
assert.deepEqual(verifyChoice(weights, 7, "choice", c), []);
const forged = new Choice("plain", 3, 2, 0n, 2n, 2, 0);
assert.ok(verifyChoice(weights, 7, "choice", forged).length > 0);
for (const v of [c, forged]) v.free();
