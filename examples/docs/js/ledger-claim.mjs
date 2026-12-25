import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Claim, verifyClaim } = measure.ledger;

const bytes = (text) => new TextEncoder().encode(text);
const c = new Claim(bytes("2 + 2 = 4"), bytes(""), "sum", "holds", []);
assert.equal(c.claimBytes, 9);
assert.equal(c.bytes().length, 355);
assert.equal(c.digest(), "712b834b28c3c1f3eadfc220fef14df9c74a878524874b5d98723793364beec9");
// The record chained after ZERO is the claim's own bytes, which write prev as ZERO.
const record = c.bytes();
assert.deepEqual(verifyClaim(record, bytes("2 + 2 = 4"), bytes(""), "sum", "holds", []), []);
assert.ok(verifyClaim(record, bytes("2 + 2 = 5"), bytes(""), "sum", "holds", []).length > 0);
c.free();
