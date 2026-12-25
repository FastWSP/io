import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Space, meet, verifyMeeting } = ground.vec;

const s = new Space(1024, "counts", "fnv1a64");
const a = s.counts(["to", "be", "or", "not", "to", "be"]);
const b = s.counts(["to", "be"]);
const m = meet(s, a, s, b);
assert.deepEqual([m.shared, m.first, m.dot], [2, 164, "5"]);
assert.deepEqual(verifyMeeting(s, a, s, b, m), []);
for (const v of [s, m]) v.free();
