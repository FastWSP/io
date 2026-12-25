import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { ClassCounts } = measure.score;

const c = new ClassCounts(3, 2, 0);
assert.equal(c.precision, "3/5");
assert.equal(c.recall, "1");
assert.equal(c.f1, "3/4");
c.free();
