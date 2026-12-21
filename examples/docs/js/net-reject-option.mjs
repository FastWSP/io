import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { decideOrAbstain } = ground.net;
// Two outputs, x and −x.
const net = ground.text.parse("arch 1-2 linear\nL1.W[:, :] = [1, -1]\nL1.b[:] = [0, 0]");
assert.equal(decideOrAbstain(net, [3], 1, "exact"), 0);
// A lead of 6 is not more than a margin of 10, and a tie always abstains.
assert.equal(decideOrAbstain(net, [3], 10, "exact"), null);
assert.equal(decideOrAbstain(net, [0], 1, "exact"), null);
