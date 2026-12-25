import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { PunktContextFold, Splitter } = ground.lex;
const { punktContextFoldBytes, punktContextFoldDigest, punktContextFoldRead } = ground.lex;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const texts = ["We wrote to Acme Inc. about the bill.", "The bill was paid on 3. May."];
const whole = new PunktContextFold(splitter, ["inc"]);
const begun = new PunktContextFold(splitter, ["inc"]);
whole.add(texts[0]);
whole.add(texts[1]);
begun.add(texts[0]);
// Written after the first text, read elsewhere, and gone on with.
const carried = punktContextFoldRead(punktContextFoldBytes(begun));
carried.add(texts[1]);
assert.ok(carried.equals(whole));
assert.equal(punktContextFoldDigest(carried), punktContextFoldDigest(whole));
for (const fold of [whole, begun, carried]) fold.free();
