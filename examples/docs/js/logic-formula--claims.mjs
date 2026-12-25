import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { canonical, value } = ground.logic;

const text = "whole n\nstatement p\nc1: n <= 25\nc2: p implies n >= 32\n";
assert.equal(canonical(text), text);
assert.deepEqual(value(text, [true], [30]), [false, false]);
