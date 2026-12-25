import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Space } = ground.vec;

const hashed = new Space(1024, "counts", "fnv1a64");
const counted = hashed.counts(["to", "be", "or", "not", "to", "be"]);
assert.deepEqual(counted, [[164, 3], [320, 2], [842, 1]]);
const signed = new Space(1024, "counts", "fnv1a64-signed");
assert.throws(() => hashed.same(signed), { name: "OutsideDomain" });
for (const s of [hashed, signed]) s.free();
