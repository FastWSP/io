import assert from "node:assert/strict";
import { ground, know } from "@fastwsp/fastwsp";
const { forward } = ground.net;
const { parse } = ground.text;
const { dropDead } = know.shrink;

// relu(x) + relu(−x) = |x|; on x ∈ [0, 5] the second unit is dead.
const net = parse("arch 1-2-1 relu linear\nL1.W[:, :] = [1, -1]\nL2.W[:, :] = [1, 1]");
const small = dropDead(net, [[0, 5]]);
assert.deepEqual(small.widths, [1, 1, 1]);
assert.deepEqual(forward(small, [4]), forward(net, [4]));
// No claim off the box.
assert.notDeepEqual(forward(small, [-2]), forward(net, [-2]));
