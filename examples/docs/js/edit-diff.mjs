import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { apply, diff } = ground.edit;
const a = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]\nL1.b[:] = [0]");
const b = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 5]\nL1.b[:] = [-1]");
const d = diff(a, b);
assert.equal(d.length, 2);
assert.ok(apply(a, d).equals(b));
