import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { checkIndex, UnitIndex } = ground.span;

const index = new UnitIndex("aé€😀z", 4);
assert.ok(checkIndex("aé€😀z", index));
// Another text of the same 11 bytes: its boundaries differ.
assert.ok(!checkIndex("😀€éaz", index));
