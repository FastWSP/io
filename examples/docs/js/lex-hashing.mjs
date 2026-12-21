import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { fnv1a64, hashedCounts } = ground.lex;
const bytes = (s) => new TextEncoder().encode(s);
const counts = hashedCounts(["to", "be", "or", "not", "to", "be"], 1024, false);
// Each token adds 1 to its slot, the FNV-1a hash of its bytes modulo the slots.
assert.equal(counts.reduce((sum, [, n]) => sum + n, 0), 6);
// "to" and "or" fall in one slot of the 1024: a collision, counted together.
const slot = fnv1a64(bytes("to")) % 1024n;
assert.equal(slot, fnv1a64(bytes("or")) % 1024n);
assert.ok(counts.some(([s, n]) => BigInt(s) === slot && n === 3));
