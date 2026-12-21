import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

// Four token-sequences of 4 tokens: the first two use terms 0 and 1, the last two terms 2 and 3.
const tokens = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
// One block a side: the same terms give cosine 1 (256 with 8 binary places), different terms 0.
assert.deepEqual(ground.lex.blockScores(tokens, 4, 1, 8), ["256", "0", "256"]);
