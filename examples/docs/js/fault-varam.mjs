import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { plant } = make.fault;
const net = ground.text.parse("arch 2-2 linear\nL1.W[:, :] = [1, 0, 0, 1]\nL1.b[:] = [0, 0]");
const swapped = plant(net, "swapped_outputs", { rows: [0, 1] });
assert.deepEqual(ground.net.forward(swapped, [3, 5]), ["5", "3"]);
// A unit the network does not have is refused.
assert.throws(() => plant(net, "hot_unit", { unit: 9 }));
