import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Pattern, simulate } = ground.pattern;

const bytes = (text) => new TextEncoder().encode(text);
const [a, b] = [Pattern.symbols([[97, 97]]), Pattern.symbols([[98, 98]])];
const p = Pattern.seq([a, b]).star();
assert.deepEqual([simulate(p, bytes("abab")), simulate(p, bytes("aba"))], [true, false]);
for (const value of [a, b, p]) value.free();
