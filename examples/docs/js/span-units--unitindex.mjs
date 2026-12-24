import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { UnitIndex } = ground.span;

const text = "aé€😀z"; // characters of 1, 2, 3, 4 and 1 bytes
const index = new UnitIndex(text, 4);
const lengths = ["byte", "scalar", "utf16"].map((unit) => index.length(unit));
assert.deepEqual(lengths, [11, 5, 6]);
assert.equal(index.convert(text, 10, "byte", "utf16"), 5);
assert.equal(index.convert(text, 3, "utf16", "byte"), 6);
// Byte 8 is inside the fourth character: refused, and the boundaries beside it are given.
assert.throws(() => index.convert(text, 8, "byte", "scalar"));
assert.deepEqual(index.neighbours(text, 8, "byte"), [6, 10]);
assert.deepEqual(UnitIndex.read(index.bytes()).bytes(), index.bytes());
