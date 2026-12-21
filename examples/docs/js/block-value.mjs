import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { Rational } = ground.num;
const [half, quarter] = [new Rational(1, 2), new Rational(1, 4)];
const block = ground.block.Block.fromRationals([2], [half, quarter]);
assert.deepEqual(block.shape, [2]);
assert.deepEqual(block.values(), [String(half), String(quarter)]);
assert.equal(block.value(1), String(quarter));
