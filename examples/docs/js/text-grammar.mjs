import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { parse } = ground.text;

const net = parse("arch 1-2-1-2 relu relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-10, -11]\n" +
  "L2.W[:, :] = [1, -1]\nL2.b[:] = [0]\nL3.W[:, :] = [0, 2]\nL3.b[:] = [1, 0]");
assert.deepEqual(net.widths, [1, 2, 1, 2]);
