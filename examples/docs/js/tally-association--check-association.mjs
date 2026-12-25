import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Association, checkAssociation } = ground.tally;

const marks = ["new", "york", null, "new", "york"];
const a = new Association(2, 2, 2, 4, 1);
assert.ok(checkAssociation(marks, "new", "york", a));
assert.ok(!checkAssociation(marks, "new", "delhi", a));
const once = new Association(1, 2, 2, 4, 1);
assert.ok(!checkAssociation(marks, "new", "york", once));
for (const value of [a, once]) value.free();
