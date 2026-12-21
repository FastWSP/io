import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { apply, Edit } = ground.edit;
// The XOR network without its biases computes a + b on bits: the edit sets them.
const net = ground.text.parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL2.W[:, :] = [1, -2]");
const edit = new Edit("L1.b[:] = [0, -1]");
assert.equal(edit.length, 1); // one statement
const xor = apply(net, edit);
assert.deepEqual(ground.net.forward(xor, [1, 1]), ["0"]);
