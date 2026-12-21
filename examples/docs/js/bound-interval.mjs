import assert from "node:assert/strict";
import { know, make } from "@fastwsp/fastwsp";
const { interval } = know.bound;
const { xor } = make.build;

// xor = relu(a + b) − 2 relu(a + b − 1) on [0, 1]²: the units lie in [0, 2] and [0, 1].
const bounds = interval(xor(), [[0, 1], [0, 1]]);
assert.deepEqual(bounds, [["-2", "2"]]);
