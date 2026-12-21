import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { forward } = ground.net;
// The majority of 3 bits: f(s) for s = 0, 1, 2, 3.
const majority = make.build.compileSymmetric([0, 0, 1, 1]);
assert.deepEqual(majority.widths, [3, 3, 1]);
assert.deepEqual(forward(majority, [1, 0, 1]), ["1"]);
assert.deepEqual(forward(majority, [0, 0, 1]), ["0"]);
