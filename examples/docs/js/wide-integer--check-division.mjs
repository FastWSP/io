import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Division, WideInteger, checkDivision } = ground.wide;

const w = (n) => new WideInteger(n, 64);
assert.ok(checkDivision(w(-7), w(2), new Division(w(-4), w(1))));
// −7 = −3·2 − 1 holds as arithmetic, and is refused: a remainder is never negative.
assert.ok(!checkDivision(w(-7), w(2), new Division(w(-3), w(-1))));
assert.throws(() => checkDivision(w(1), w(0), new Division(w(0), w(1))));
