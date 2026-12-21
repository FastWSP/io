import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { decide } = ground.net;
// if x ≥ 5 then 1, else if x + y > 6 then 2, else 0; x and y in 0..=9.
const rules = [
  [[[[1, 0], ">=", 5]], 1],
  [[[[1, 1], ">", 6]], 2],
];
const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const net = make.build.compileRules(rules, 0, 3, [digits, digits], "weighted");
assert.equal(decide(net, [7, 9]), 1); // the first rule wins
assert.equal(decide(net, [3, 4]), 2);
assert.equal(decide(net, [3, 3]), 0);
