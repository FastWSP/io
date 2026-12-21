import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { checkEveryDraw } = make.data;
const draws = checkEveryDraw("D1");
assert.ok(draws.count > 1);
assert.ok(draws.compilerExact); // the compiled list is right on every point of every draw
// D7 draws nothing, so it has no draws to check.
assert.throws(() => checkEveryDraw("D7"));
