import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { punktMarks, Splitter } = ground.lex;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const text = "It was 5 p.m. there. At 6 p.m. we left. By 7 p.m. it was dark there. The end";
const tags = punktMarks(splitter, text).map((m) => m.tag);
// `p.m` is learnt as an abbreviation; a lower-case word after it is no new sentence.
assert.deepEqual(tags, ["A", "S", "A", "S", "A", "S"]);
