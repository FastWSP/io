import assert from "node:assert/strict";
import { ground, know } from "@fastwsp/fastwsp";
const { forward } = ground.net;
const { parse } = ground.text;
const { mergeDuplicates } = know.shrink;

// The second unit is twice the first: 3 relu(x − 1) + relu(2x − 2) = 5 relu(x − 1).
const net = parse("arch 1-2-1 relu linear\nL1.W[:, :] = [1, 2]\nL1.b[:] = [-1, -2]\nL2.W[:, :] = [3, 1]");
const merged = mergeDuplicates(net);
assert.deepEqual(merged.widths, [1, 1, 1]);
assert.deepEqual(merged.weights(), parse("arch 1-1-1 relu linear\nL1.W[:, :] = [1]\nL1.b[:] = [-1]\n" +
                                         "L2.W[:, :] = [5]").weights());
for (const x of [-3, 0, 1, 4]) {
  assert.deepEqual(forward(merged, [x]), forward(net, [x]));
}
