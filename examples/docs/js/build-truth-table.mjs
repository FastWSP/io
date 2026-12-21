import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { decide } = ground.net;
const { compileTruthTable } = make.build;
// XOR: actions for 00, 01, 10, 11; default 0, two actions, at most 16 inputs.
const xor = compileTruthTable([0, 1, 1, 0], 0, 2, "weighted", 16);
assert.equal(decide(xor, [0, 1]), 1);
assert.equal(decide(xor, [1, 1]), 0);
// A table of 2^n entries only.
assert.throws(() => compileTruthTable([0, 1, 1], 0, 2, "weighted", 16));
