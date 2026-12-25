import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { WideInteger, WideRational } = ground.wide;

// A part is read as WideInteger reads one: from a BigInt, a safe integer or decimal text.
const [p, q] = [new WideInteger(6, 64), new WideInteger(-4, 64)];
const a = new WideRational(p.toBigInt(), q.toBigInt(), 64);
assert.equal(a.toString(), "-3/2");
assert.ok(a.equals(WideRational.parse("-1.5", 64)));
// (7/8)^48 passes what a Rational holds, and stays exact here.
const step = WideRational.parse("7/8", 64);
let power = WideRational.parse("1", 64);
for (let i = 0; i < 48; i++) power = power.mul(step);
assert.equal(power.denominator.bits, 145);
assert.throws(() => power.toRational(), { name: "Overflow" });
assert.ok(a.toRational().equals(new Rational(-3, 2)));
for (const value of [p, q, a, step, power]) value.free();
