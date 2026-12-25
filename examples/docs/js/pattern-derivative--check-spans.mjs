import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Pattern, checkSpans } = ground.pattern;

const bytes = (text) => new TextEncoder().encode(text);
const digit = Pattern.symbols([[48, 57]]);
const digits = Pattern.seq([digit, digit.star()]);
assert.deepEqual(checkSpans(digits, bytes("a12b3"), [[1, 3], [4, 5]]), []);
assert.equal(checkSpans(digits, bytes("a12b3"), [[1, 2], [4, 5]]).length, 2);
for (const value of [digit, digits]) value.free();
