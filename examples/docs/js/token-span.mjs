import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Splitter } = ground.lex;
const { Tokens, words } = ground.token;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const text = "It's 2.5 m.";
const found = words(splitter, text);
// The labels cross as their numbers: 0 a gap, 1 a word, 2 a number.
const labels = found.pieces().map((piece) => piece.label);
assert.deepEqual(labels, [1, 0, 2, 0, 1, 0]);
// The text is ASCII, so a byte offset is a UTF-16 unit's.
const texts = found.tokens().map((t) => text.slice(t.start, t.end));
assert.deepEqual(texts, ["It's", "2.5", "m"]);
// Byte 6 is in piece 2, the number; the bytes read back as the same value.
assert.equal(found.at(6), 2);
// Tokens have no equals here: by their one byte form, the same digest is the same value.
const read = Tokens.read(found.bytes());
assert.equal(read.digest(), found.digest());
for (const value of [splitter, found, read]) value.free();
