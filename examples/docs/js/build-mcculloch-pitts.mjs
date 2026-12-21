import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { forward } = ground.net;
const and3 = make.build.conj(3);
assert.deepEqual(and3.widths, [3, 1, 1]);
assert.deepEqual(forward(and3, [1, 1, 1]), ["1"]);
assert.deepEqual(forward(and3, [1, 0, 1]), ["0"]);
