import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { priority } = make.build;
// 8 = 4 + 2 + 1 + 1: each weight beats every later one and the default together.
assert.deepEqual(priority(3), ["8", "4", "2"]); // whole numbers, as exact text
assert.deepEqual(priority(0), []);
assert.throws(() => priority(128));
