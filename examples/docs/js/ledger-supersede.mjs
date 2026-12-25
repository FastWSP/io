import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Ruling, inForce } = measure.ledger;

// ZERO, 64 zeros, is what a first ruling replaces;
// the bindings give no ZERO, so it is written out here.
const ZERO = "0".repeat(64);
const first = new Ruling("rate", ZERO, "1/4");
const next = new Ruling("rate", first.id, "1/5");
const s = inForce([next, first], "rate");
assert.equal(s.standing, "chain");
assert.equal(s.inForce, next.id);
const read = Ruling.read(next.bytes());
assert.deepEqual([read.id, read.bytes()], [next.id, next.bytes()]);
for (const value of [s, read, next, first]) value.free();
