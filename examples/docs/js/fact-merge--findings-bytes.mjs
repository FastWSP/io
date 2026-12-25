import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { findingsBytes } = ground.fact;

const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const said = fact(0, 1, 2, false, 3, 1);
const denied = fact(0, 1, 2, true, 2, "3/4");
const found = findingsBytes([{ found: "denied", first: said, second: denied }]);
assert.equal(found.length, 16 + 184);
const head = new TextDecoder().decode(found.slice(0, 16));
assert.equal(head, "findings 1     \n");
assert.equal(new TextDecoder().decode(findingsBytes([])), "findings 0     \n");
