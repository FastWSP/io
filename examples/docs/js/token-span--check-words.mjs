import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Splitter } = ground.lex;
const { Span } = ground.span;
const { Tokens, checkWords, words } = ground.token;

const splitter = Splitter.read(
  "splitter\nterminators .\nclosers\nopeners\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes\njoiners",
);
assert.ok(checkWords(splitter, "to be", words(splitter, "to be")));
// One token over the whole text is not its words; a word's label is 1.
const forged = new Tokens("byte", 5, [new Span(0, 5, 1)]);
assert.ok(!checkWords(splitter, "to be", forged));
for (const value of [splitter, forged]) value.free();
