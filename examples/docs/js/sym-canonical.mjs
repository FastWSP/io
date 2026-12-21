import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
const { canonical, permute, rescale } = law.sym;
const moved = rescale(permute(xor, "L1", [1, 0]), "L1", 0, new ground.num.Rational(5, 2));
// Two settings of one function under the symmetries share one canonical form.
assert.ok(!moved.equals(xor));
assert.ok(canonical(moved).equals(canonical(xor)));
