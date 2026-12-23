import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { PunktFold, Splitter } = ground.lex;

const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
const fold = new PunktFold(splitter);
for (let i = 0; i < 4; i++) {
  fold.add("We met Dr. Lee and Dr. Kay at noon. The talk ran late, the room was full.");
}
const types = fold.result();
fold.free();
// `dr` always takes a full stop and is short: an abbreviation. `noon` and `full` take one
// too, but they are long, so their scores stay under 3/10.
assert.deepEqual(types.abbreviations, ["dr"]);
const noon = types.types.find((t) => t.word === "noon");
assert.equal(noon.verdict, "ordinary");
// The learnt list goes into the splitter, and "Dr." no longer ends a sentence.
const learnt = splitter.withAbbreviations(types.abbreviations);
assert.equal(learnt.split("Dr. Lee came. It rained.").sentences().length, 2);
assert.equal(splitter.split("Dr. Lee came. It rained.").sentences().length, 3);
