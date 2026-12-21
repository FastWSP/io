import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const deeper = make.grow.addNearIdentityLayer(make.build.xor(), "L1", new ground.num.Rational(1, 100));
assert.deepEqual(deeper.widths, [2, 2, 2, 1]);
const y = ground.net.forward(deeper, [1, 0], "float");
assert.ok(Math.abs(y[0] - 1) < 1e-3); // near, not equal: tanh has no exact identity
