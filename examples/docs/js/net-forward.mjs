import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
for (const [a, b, want] of [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]]) {
  assert.deepEqual(ground.net.forward(xor, [a, b]), [String(want)]);
}
