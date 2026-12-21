import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { forward } = ground.net;
// A tent: up from (0, 0) to (1, 1), down to (2, 0).
const tent = make.build.curve([[0, 0], [1, 1], [2, 0]]);
assert.deepEqual(tent.widths, [1, 2, 1]);
assert.deepEqual(forward(tent, [new ground.num.Rational(1, 2)]), ["1/2"]);
assert.deepEqual(forward(tent, [-5]), ["0"]); // y_0 before the first knot
assert.deepEqual(forward(tent, [3]), ["-1"]); // the last slope after the last
