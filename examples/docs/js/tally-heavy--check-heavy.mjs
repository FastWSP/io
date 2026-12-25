import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { HeavyFold, checkHeavy } = ground.tally;

const fold = new HeavyFold(1);
fold.push(["1", "1", "2", "3", "3"]);
assert.deepEqual(fold.items(), [["3", 1]]);
assert.ok(checkHeavy(["1", "1", "2", "3", "3"], fold));
assert.ok(!checkHeavy(["1", "1", "2", "3"], fold)); // another input
fold.free();
