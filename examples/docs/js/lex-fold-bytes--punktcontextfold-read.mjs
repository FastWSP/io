import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { punktContextFoldBytes, punktContextFoldRead } = ground.lex;

const bytes = new TextEncoder().encode(
  "record 18\npunkt-context-fold\nstop 1\n.\nterminators 5\n! . ?\n" +
    "abbreviations 0\n\ncollocation 6\n197/25\nstarter 2\n30\nordinals 2\nno\n" +
    "tokens 1\n5\nsure 1\n1\nnumber 5\n1 0 0\ntype 7\n1 0 2 a\ntype 9\n2 1 3 the\n" +
    "pair 16\n1 ##number## the\n",
);
const fold = punktContextFoldRead(bytes);
assert.deepEqual([fold.tokens, fold.sure, fold.distinct, fold.pairs], [5, 1, 2, 1]);
assert.deepEqual(fold.counts("the"), [2, 1]);
assert.deepEqual(punktContextFoldBytes(fold), bytes);
fold.free();
