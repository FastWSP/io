import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

// The gaps' scores dip at gap 2: the one boundary.
const scores = [4, 4, 0, 4, 4];
const tiling = ground.lex.tile(scores, 2, 0, "liberal", 1);
assert.deepEqual(tiling.boundaries, [2]);
