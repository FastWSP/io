import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { forward } = ground.net;
const p = make.build.parity(4);
assert.deepEqual(p.widths, [4, 4, 1]);
assert.deepEqual(forward(p, [1, 0, 1, 1]), ["1"]);
assert.deepEqual(forward(p, [1, 0, 0, 1]), ["0"]);
