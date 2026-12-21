import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { isInvisible, plant } = make.fault;
const net = ground.text.parse("arch 2-2 linear\nL1.W[:, :] = [1, 2, 3, 4]\nL1.b[:] = [5, 6]");
// Exchanged outputs: the same numbers, in other places.
assert.ok(isInvisible(plant(net, "swapped_outputs", { rows: [0, 1] }), net));
// A shifted bias changes a number.
assert.ok(!isInvisible(plant(net, "output_bias", { row: 0 }), net));
