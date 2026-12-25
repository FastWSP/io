import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { findingsDigest } = ground.fact;

const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const a = fact(0, 1, 2, false, 2, 1);
const b = fact(0, 1, 2, false, 3, 1);
const one = { found: "agrees", first: a, second: b };
const other = { found: "agrees", first: b, second: a };
assert.equal(findingsDigest([one]).length, 64);
assert.notEqual(findingsDigest([one]), findingsDigest([other]));
