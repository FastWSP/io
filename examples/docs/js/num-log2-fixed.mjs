import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { log2Fixed } = ground.num;
// log₂ 8 = 3, so with 4 binary places it is 3 · 16.
assert.equal(log2Fixed(8, 4), "48");
// log₂ 3 = 1.58496…, and 1.58496… · 256 = 405.75…: the answer is 405, or one below.
const r = log2Fixed(3, 8);
assert.ok(r === "404" || r === "405");
assert.throws(() => log2Fixed(0, 8), { name: "OutsideDomain" });
