import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Proportion, proportion } = measure.sample;

const limits = proportion(3, 10, "1/20", 8, 64);
assert.deepEqual([limits.lower, limits.upper], ["17/256", "21/32"]);
assert.equal(limits.bytes().length, 136);
const back = Proportion.read(limits.bytes());
assert.ok(back.equals(limits));
limits.free();
back.free();
