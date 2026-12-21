import assert from "node:assert/strict";
import { ground, know } from "@fastwsp/fastwsp";
const { parse } = ground.text;
const { decisionSafe } = know.bound;

// Outputs x and −x; at x = 3 the decision is 0, by a margin of 6.
const net = parse("arch 1-2 linear\nL1.W[:, :] = [1, -1]\nL1.b[:] = [0, 0]");
const x = [3];
// Each output moves by at most δ · (3 + 1): safe while 8δ < 6.
assert.ok(decisionSafe(net, x, "1/2"));
assert.ok(!decisionSafe(net, x, "1"));
