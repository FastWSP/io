import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const { editSize } = law.count;
const a = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]\nL1.b[:] = [0]");
const b = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 5]\nL1.b[:] = [-1]");
// One weight and one bias differ.
assert.equal(editSize(a, b), 2);
assert.equal(editSize(a, a), 0);
