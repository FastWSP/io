import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { edit, text } = ground;

const net = text.parse("arch 2-3 linear\nL1.W[:, :] = [3, 1, 0, 1, 0, 1]");
const d = [1, 2, 2];
const e = edit.projectOut(net, "L1", d, [0]);
assert.equal(String(e), "L1.W[:, 0] = [8/3, -2/3, -2/3]");
