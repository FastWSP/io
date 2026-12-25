import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideInteger } = ground.wide;

const two64 = WideInteger.parse("18446744073709551616", 3);
const square = two64.mul(two64);
assert.equal(square.toString(), "340282366920938463463374607431768211456");
assert.deepEqual([square.limbs, square.bits, square.budget], [3, 129, 3]);
// The same product under a budget of two limbs is refused, never cut short.
const narrow = two64.withBudget(2);
assert.throws(() => narrow.mul(narrow), { name: "BudgetSpent", budget: 2 });
// Division is Euclidean: the remainder is never negative.
const d = new WideInteger(-7, 64).divRem(new WideInteger(2, 64));
// toBigInt narrows nothing: a BigInt holds any whole number.
assert.deepEqual([d.quotient.toBigInt(), d.remainder.toBigInt()], [-4n, 1n]);
const read = WideInteger.read(square.bytes(), 3);
assert.ok(read.equals(square));
for (const value of [two64, square, narrow, d, read]) value.free();
