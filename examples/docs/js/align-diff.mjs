import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { commonLength } = ground.align;

const first = [..."ABCABBA"];
const second = [..."CBABAC"];
assert.equal(commonLength(first, second, 56), 4);
assert.throws(() => commonLength([], [], 0));
