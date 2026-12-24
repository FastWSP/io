import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { PunktContextFold, Splitter } = ground.lex;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const text = "We wrote to Acme Inc. about the bill. The reply came from Acme Inc. The bill was paid.";
const fold = new PunktContextFold(splitter, ["inc"]);
fold.add(text);
const context = fold.result();
const marks = context.marks(text);
fold.free();
context.free();
const tags = marks.map((m) => m.tag);
// "the" is written lower-case in the text and never upper-case inside a sentence, so "The"
// after "Inc." is evidence of a new sentence; "about" after it is evidence of none.
assert.deepEqual(tags, ["A", "S", "AS", "S"]);
assert.equal(marks[2].reason, "orthographic");
assert.equal(marks[2].first, "A");
// A sentence ends just past each mark that says so.
const ends = marks.filter((m) => m.endsSentence).map((m) => m.end);
assert.equal(text.slice(0, ends[0]), "We wrote to Acme Inc. about the bill.");
