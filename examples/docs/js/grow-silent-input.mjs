import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const more = make.grow.addSilentInput(make.build.xor());
assert.deepEqual(more.widths, [3, 2, 1]);
// Whatever the new input holds, the outputs are xor's.
for (const z of [-4, 0, 9]) {
  assert.deepEqual(ground.net.forward(more, [1, 0, z]), ["1"]);
}
