import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";
const { parse } = ground.text;
const { tabulate } = law.table;

const and = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-1]\nL2.W[:, :] = [1]");
const bits = [[0, 1], [0, 1]];
const outs = tabulate(and, bits).map(([, y]) => y[0]);
assert.deepEqual(outs, ["0", "0", "0", "1"]);
