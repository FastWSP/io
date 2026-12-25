import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Division, WideInteger, checkDivision } = ground.wide;

const [n, d] = [new WideInteger(7, 64), new WideInteger(-2, 64)];
const claimed = new Division(new WideInteger(-3, 64), new WideInteger(1, 64));
// A division has no equals here: its quotient and its remainder are compared.
const made = n.divRem(d);
assert.ok(made.quotient.equals(claimed.quotient) && made.remainder.equals(claimed.remainder));
assert.ok(checkDivision(n, d, claimed));
for (const value of [n, d, claimed, made]) value.free();
