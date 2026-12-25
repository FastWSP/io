import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Choice, choose } = ground.seed;

const weights = ["1", "2", "3"];
const c = choose(weights, "plain", 7, "choice", 0, 64);
assert.deepEqual([c.index, c.used, c.draws, c.refused], [0, 2n, 2, 0]);
const same = new Choice("plain", 3, 0, 0n, 2n, 2, 0);
assert.ok(c.equals(same));
const text = "seed-choice\nscale plain\noptions 3\nat 0\nused 2\ndraws 2\nrefused 0\nindex 0\n";
assert.equal(c.text(), text);
for (const v of [c, same]) v.free();
