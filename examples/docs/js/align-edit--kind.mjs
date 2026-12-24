import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Script } = ground.align;

assert.ok(new Script("edit", [["substitute", 1]]));
assert.throws(() => new Script("diff", [["substitute", 1]]));
