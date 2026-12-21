import assert from "node:assert/strict";
import { know, make } from "@fastwsp/fastwsp";
const { dropIdentityLayers } = know.shrink;
const { xor } = make.build;
const { addIdentityLayer } = make.grow;

const deeper = addIdentityLayer(addIdentityLayer(xor(), "L1", false), "L2", true);
assert.deepEqual(deeper.widths, [2, 2, 2, 1, 2, 1]);
assert.ok(dropIdentityLayers(deeper).equals(xor()));
