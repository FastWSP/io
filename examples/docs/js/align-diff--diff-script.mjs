import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { diffScript } = ground.align;

const script = diffScript(["a", "b"], ["b", "a"], (1n << 64n) - 1n);
assert.equal(script.kind, "diff");
assert.deepEqual(script.runs, [["insert", 1], ["keep", 1], ["delete", 1]]);
assert.deepEqual([script.kept, script.cost], [1, 2]);
