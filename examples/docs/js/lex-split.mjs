import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const splitter = ground.lex.Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations dr\ninitials yes\n" +
    "list-markers -\napostrophes '\njoiners . ,",
);
const pieces = splitter.split("Dr. Lee came. It rained! Did it?");
assert.deepEqual(pieces.sentences(), ["Dr. Lee came.", "It rained!", "Did it?"]);
assert.deepEqual(splitter.words("It's 2.5 m."), ["it's", "2.5", "m"]);
