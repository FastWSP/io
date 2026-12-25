import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Root, WideInteger, checkRoot } = ground.wide;

const w = (n) => new WideInteger(n, 64);
assert.ok(checkRoot(w(17), new Root(w(4), w(1))));
// 3² + 8 is 17, but the claim is false: a remainder above twice the root is not the floor's.
assert.ok(!checkRoot(w(17), new Root(w(3), w(8))));
assert.throws(() => checkRoot(w(-1), new Root(w(0), w(0))));
