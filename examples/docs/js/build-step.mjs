import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { forward } = ground.net;
const { step } = make.build;
// [x + y ≥ 2]
const s = step([1, 1], 2);
assert.deepEqual(forward(s, [1, 1]), ["1"]);
assert.deepEqual(forward(s, [1, 0]), ["0"]);
assert.deepEqual(s.widths, [2, 2, 1]);
// A coefficient that is not whole is refused.
assert.throws(() => step([new ground.num.Rational(1, 2), 1], 2));
