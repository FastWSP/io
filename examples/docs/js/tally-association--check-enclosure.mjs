import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Association, checkEnclosure } = ground.tally;

const a = new Association(2, 1, 2, 12, 4);
const [lower, upper] = a.information();
assert.ok(checkEnclosure(a, false, lower, upper));
assert.ok(!checkEnclosure(a, true, lower, upper)); // log₂ 3 is 2 below
assert.ok(checkEnclosure(a, false, 3, 4));
a.free();
