import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Matcher, Names, verify } = ground.scan;

const bytes = (text) => new TextEncoder().encode(text);
const names = new Names(["he", "she", "his", "hers"].map(bytes), 100);
const hits = new Matcher(names, bytes("")).find(bytes("ushers"), 10);
assert.deepEqual(verify(names, bytes(""), bytes("ushers"), hits), []);
assert.ok(verify(names, bytes(""), bytes("ushers"), hits.slice(1)).length > 0);
assert.ok(
  verify(names, bytes(""), bytes("ushers"), [{ start: 0, end: 2, pattern: 0 }]).length > 0,
);
