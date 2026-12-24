import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { editScript } = ground.align;

const first = [..."kitten"];
const second = [..."sitting"];
const script = editScript(first, second, (1n << 64n) - 1n);
assert.deepEqual(
  script.runs,
  [["substitute", 1], ["keep", 3], ["substitute", 1], ["keep", 1], ["insert", 1]],
);
assert.equal(script.cost, 3);
assert.equal(script.check(first, second), undefined);
