import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Matcher, Names } = ground.scan;

const bytes = (text) => new TextEncoder().encode(text);
const names = ["he", "she", "his", "hers"].map(bytes);
const matcher = new Matcher(new Names(names, 100), bytes(""));
assert.deepEqual(matcher.find(bytes("ushers"), 10), [
  { start: 1, end: 4, pattern: 3 },
  { start: 2, end: 4, pattern: 0 },
  { start: 2, end: 6, pattern: 1 },
]);
