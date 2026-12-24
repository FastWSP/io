import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { edit, text } = ground;

const net = text.parse("arch 1-1 linear\nL1.W[0, 0] = 2");
const doubled = edit.apply(net, "L1.W[:, :] *= 2\nL1.b[0] = 1/2");
assert.equal(text.render(doubled, "dense", null),
             "arch 1-1 linear\nL1.W[:, :] = [4]\nL1.b[:] = [1/2]");
