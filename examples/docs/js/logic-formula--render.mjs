import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { canonical } = ground.logic;

const text = canonical("statement p\nstatement q\nreal x\nc:(p and q)and not(x-1>=-x)\n");
assert.equal(text, "statement p\nstatement q\nreal x\nc: (p and q) and not x - 1 >= -x\n");
// The value crosses as its text: read again, it writes the same.
assert.equal(canonical(text), text);
