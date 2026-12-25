import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Splitter } = ground.lex;
const { checkSentences, sentences } = ground.token;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations dr\ninitials no\n" +
    "list-markers\napostrophes\njoiners",
);
const text = "Dr. Lee came. It\nrained!\n\nDid it?";
const found = sentences(splitter, text);
const seen = found.tokens().map((t) => [text.slice(t.start, t.end), t.label]);
assert.deepEqual(seen, [["Dr. Lee came.", 1], ["It\nrained!", 1], ["Did it?", 2]]);
assert.ok(checkSentences(splitter, text, found));
for (const value of [splitter, found]) value.free();
