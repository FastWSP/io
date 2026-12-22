import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { fromPoints } = make.data;

const i = (n) => [n];
const classes = ["no", "yes"];
const points = [[i(0), 0], [i(0), 1], [i(0), 0], [i(1), 1]];
const o = fromPoints([[0, 1]], classes, points);
assert.equal(o.ceiling, "3/4");
assert.deepEqual(o.conflicts, [["0"]]);
