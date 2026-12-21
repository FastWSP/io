import assert from "node:assert/strict";
import { law, make } from "@fastwsp/fastwsp";

const { xor } = make.build;
const bits = [[0, 1], [0, 1]];
const wider = make.grow.addSilentUnit(xor(), "L1", [5, -7], 3);
assert.deepEqual(wider.widths, [2, 3, 1]);
assert.ok(law.table.sameFunction(wider, xor(), bits));
