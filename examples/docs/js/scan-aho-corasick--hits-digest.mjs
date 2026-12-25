import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { hitsDigest } = ground.scan;

assert.equal(hitsDigest([{ start: 1, end: 4, pattern: 3 }]).length, 64);
assert.notEqual(hitsDigest([{ start: 1, end: 4, pattern: 3 }]), hitsDigest([]));
