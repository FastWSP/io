import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Shares, apportion } = ground.pick;

const claims = [2, 1];
// Rounding down, the second seat is as fairly the first claim's as the second's.
const s = apportion(claims, 2, "jefferson");
const fields = [s.method, s.seats, s.sure, s.tied, s.open];
assert.deepEqual(fields, ["jefferson", 2, [1, 0], [0, 1], 1]);
// Shares have no equals here: by their one text, the same digest is the same shares.
const built = new Shares("jefferson", 2, [1, 0], [0, 1], 1);
assert.equal(s.digest(), built.digest());
assert.equal(s.only, undefined);
assert.deepEqual([s.answer([0]), s.answer([1])], [[2, 0], [1, 1]]);
assert.ok(s.contains([1, 1]) && !s.contains([0, 2]));
assert.equal(s.text(), "pick-shares\nmethod jefferson\nseats 2\nsure 1 0\ntied 0 1\nopen 1\n");
for (const value of [s, built]) value.free();
