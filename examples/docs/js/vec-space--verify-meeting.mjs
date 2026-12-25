import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Space, Meeting, meet, verifyMeeting } = ground.vec;

const s = new Space(1024, "counts", "fnv1a64");
const [a, b] = [[[3, 1], [5, 1]], [[3, 1], [5, -1]]];
const m = meet(s, a, s, b);
assert.deepEqual(verifyMeeting(s, a, s, b, m), []);
const disjoint = new Meeting(s.digest(), 0, undefined, undefined);
assert.ok(verifyMeeting(s, a, s, b, disjoint).length > 0);
for (const v of [s, m, disjoint]) v.free();
