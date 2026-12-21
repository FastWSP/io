import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { fromRule, split } = make.data;
const d7 = fromRule("D7");
const parts = split(d7, 1, 5);
assert.ok(parts.split);
assert.equal(parts.aim.length + parts.select.length + parts.report.length, d7.points.length);
// Too few points to split into parts of at least 30 each: every role sees the whole table.
assert.ok(!split(d7, 1, 30).split);
