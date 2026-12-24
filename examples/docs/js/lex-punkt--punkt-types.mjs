import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { punktTypes, Splitter } = ground.lex;

const splitter = Splitter.read(
  "splitter\nterminators .\nclosers\nopeners\nabbreviations\ninitials no\nlist-markers\n" +
    "apostrophes\njoiners",
);
const text = "It was 5 p.m. there. At 6 p.m. we left. By 7 p.m. it was dark there";
const types = punktTypes(splitter, text);
assert.deepEqual([types.tokens, types.periods], [17, 5]);
// `p.m` has an internal full stop and never lacks its final one; `there` once does.
assert.deepEqual(types.abbreviations, ["p.m"]);
