import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { PunktFold, Splitter, punktFoldBytes, punktFoldDigest, punktFoldRead } = ground.lex;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const whole = new PunktFold(splitter);
whole.add("Dr. Lee met Dr. Kay.");
whole.add("It rained.");
// Begun here, written, read elsewhere and gone on with: the same fold.
const begun = new PunktFold(splitter);
begun.add("Dr. Lee met Dr. Kay.");
const bytes = punktFoldBytes(begun);
assert.ok(new TextDecoder().decode(bytes).startsWith("record 10\npunkt-fold\nstop 1\n.\n"));
const carried = punktFoldRead(bytes);
carried.add("It rained.");
assert.ok(carried.equals(whole));
assert.equal(punktFoldDigest(carried), punktFoldDigest(whole));
for (const fold of [whole, begun, carried]) fold.free();
