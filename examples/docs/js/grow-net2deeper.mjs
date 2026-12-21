import assert from "node:assert/strict";
import { law, make } from "@fastwsp/fastwsp";

const { xor } = make.build;
const { addIdentityLayer } = make.grow;
const bits = [[0, 1], [0, 1]];
const deeper = addIdentityLayer(xor(), "L1", false);
assert.deepEqual(deeper.widths, [2, 2, 2, 1]);
assert.ok(law.table.sameFunction(deeper, xor(), bits));
// After a linear layer a plain relu identity would clip, and is refused.
assert.throws(() => addIdentityLayer(xor(), "L2", false));
assert.deepEqual(addIdentityLayer(xor(), "L2", true).widths, [2, 2, 1, 2, 1]);
