import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Splitter } = ground.lex;
const { Span } = ground.span;
const { Tokens, checkSentences, sentences } = ground.token;

const splitter = Splitter.read(
  "splitter\nterminators .\nclosers\nopeners\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes\njoiners",
);
const text = "It came. It went.";
assert.ok(checkSentences(splitter, text, sentences(splitter, text)));
// Two sentences given as one are refused.
const merged = new Tokens("byte", 17, [new Span(0, 17, 1)]);
assert.ok(!checkSentences(splitter, text, merged));
for (const value of [splitter, merged]) value.free();
