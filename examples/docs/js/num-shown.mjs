import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Shown } = ground.num;

const shown = Shown.read("0.50");
assert.deepEqual([shown.value, shown.digits], ["1/2", 2]);
assert.deepEqual([shown.lo, shown.hi], ["99/200", "101/200"]);
assert.equal(shown.against("51/100"), "below");
assert.equal(shown.against("1/2"), "cannot-tell");
assert.equal(shown.decimal(), "0.50");
assert.equal(shown.text(), "num-shown\nvalue 1/2\ndigits 2\nlo 99/200\nhi 101/200\n");
shown.free();
