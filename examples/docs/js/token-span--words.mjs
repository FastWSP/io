import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Splitter } = ground.lex;
const { checkWords, words } = ground.token;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const text = "1,000.5x";
const found = words(splitter, text);
// Two tokens that abut: a number, then a word, the labels as their numbers, 2 and 1.
const seen = found.pieces().map((p) => [p.start, p.end, p.label]);
assert.deepEqual(seen, [[0, 7, 2], [7, 8, 1]]);
assert.ok(checkWords(splitter, text, found));
for (const value of [splitter, found]) value.free();
