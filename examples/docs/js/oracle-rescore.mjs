import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { parse } = ground.text;
const { rescoreExact } = measure.oracle;

// Two outputs, x and −x: the decision is 0 for x > 0 and 1 for x < 0.
const net = parse("arch 1-2 linear\nL1.W[:, :] = [1, -1]\nL1.b[:] = [0, 0]");
const points = [[[1], 0], [[2], 0], [[-1], 1], [[-3], 0]];
assert.equal(rescoreExact(net, points), "3/4");
