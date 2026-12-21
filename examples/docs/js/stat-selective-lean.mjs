import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Reply, selectiveLean } = measure.stat;

const replies = [
  new Reply("answer", 1),
  new Reply("ask", 1, false),
  new Reply("ask", null, false),
  new Reply("nothing", null),
];
const s = selectiveLean(replies, [1, 1, 0, 0]);
assert.deepEqual([s.right, s.wrong, s.asked, s.nothing], [1, 0, 2, 1]);
// Of the asks, one leaned, and to the right class.
assert.deepEqual([s.askedWithLean, s.askedWithoutLean, s.askedLeanRight], [1, 1, 1]);
