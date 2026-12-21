import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { forward, scaled } = ground.net;
const net = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1/2, 1/3]\nL1.b[:] = [1/6]");
const domain = [[0, 1, 2], [0, 1, 2]];
const whole = scaled(net, domain);
// Computed in whole numbers, it gives the network's own outputs.
for (const x of [[0, 0], [1, 2], [2, 1]]) {
  assert.deepEqual(whole.forward(x), forward(net, x));
}
