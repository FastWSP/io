import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const net = ground.text.parse("arch 1-1 linear\nL1.W[:, :] = [1/3]\nL1.b[:] = [1/7]");
const domain = [[0, 1, 2]];
const bound = ground.num.floatError(net, domain);
assert.ok(bound > 0 && bound < 1e-12);
