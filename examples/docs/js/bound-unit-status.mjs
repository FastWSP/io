import assert from "node:assert/strict";
import { know, make } from "@fastwsp/fastwsp";
const { unitStatus } = know.bound;
const { xor } = make.build;

// On [0, 1]², a + b ≥ 0 always, and a + b − 1 takes both signs; the output layer is linear.
const status = unitStatus(xor(), [[0, 1], [0, 1]]);
assert.deepEqual(status, [["active", "unstable"], null]);
