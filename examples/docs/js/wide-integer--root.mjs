import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Root, WideInteger, checkRoot } = ground.wide;

const n = new WideInteger(123456789, 64);
const claimed = new Root(new WideInteger(11111, 64), new WideInteger(2468, 64));
// A root has no equals here: its root and its remainder are compared.
const made = n.sqrtRem();
assert.ok(made.root.equals(claimed.root) && made.remainder.equals(claimed.remainder));
assert.ok(checkRoot(n, claimed));
for (const value of [n, claimed, made]) value.free();
