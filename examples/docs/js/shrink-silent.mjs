import assert from "node:assert/strict";
import { know, make } from "@fastwsp/fastwsp";
const { dropUnheard } = know.shrink;
const { xor } = make.build;
const { addSilentUnit } = make.grow;

const wider = addSilentUnit(xor(), "L1", [5, -7], 3);
assert.ok(dropUnheard(wider).equals(xor()));
