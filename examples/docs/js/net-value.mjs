import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
assert.deepEqual(xor.widths, [2, 2, 1]);
// Its text reads back as the same network.
assert.ok(ground.text.parse(ground.text.render(xor, "dense", null)).equals(xor));
