import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { punktFoldBytes, punktFoldRead } = ground.lex;

const bytes = new TextEncoder().encode(
  "record 10\npunkt-fold\nstop 1\n.\nalternative 6\n99/100\nthreshold 4\n3/10\n" +
    "tokens 1\n2\nperiods 1\n1\ntype 6\n1 0 dr\n",
);
const fold = punktFoldRead(bytes);
assert.deepEqual([fold.tokens, fold.distinct], [2, 1]);
assert.deepEqual(punktFoldBytes(fold), bytes);
// One token cannot hold two: refused, and nothing is built.
const forged = new TextEncoder().encode(
  "record 10\npunkt-fold\nstop 1\n.\nalternative 6\n99/100\nthreshold 4\n3/10\n" +
    "tokens 1\n1\nperiods 1\n1\ntype 5\n1 1 a\n",
);
assert.throws(() => punktFoldRead(forged));
fold.free();
