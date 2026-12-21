import assert from "node:assert/strict";
import { know, make } from "@fastwsp/fastwsp";
const { grade, RuleList } = know.read;
const { compileTruthTable } = make.build;

const bits = [[0, 1], [0, 1]];
const xor = compileTruthTable([0, 1, 1, 0], 0, 2, "weighted", 16);
const right = new RuleList("if x0 + x1 == 1: 1\nelse: 0", 2, 2);
const or = new RuleList("if x0 + x1 >= 1: 1\nelse: 0", 2, 2);
assert.equal(grade(right, xor, bits)[0], "1");
assert.deepEqual(grade(or, xor, bits), ["3/4", 1]); // wrong at (1, 1)
