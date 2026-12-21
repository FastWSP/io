import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { fromRule } = make.data;
const d7 = fromRule("D7");
assert.equal(d7.points.length, 100); // every point of 0..=9 × 0..=9
// D1 draws its parameters, so it needs a seed; the same seed draws the same table.
assert.throws(() => fromRule("D1"));
// A table is named by its digest: the same digest, the same table.
assert.equal(fromRule("D1", 7).digest(), fromRule("D1", 7).digest());
