import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const rules = ground.lex.SuffixRules.read(
  "suffix-rules\nletters a b c d e f g h i j k l m n o p q r s t u v w x y z\nvowels a e i o u\n" +
    "semivowels y\ncvc-not w x y\nshortest 3\nstep 1a\nSSES -> SS\nIES -> I\nSS -> SS\nS ->",
);
assert.equal(rules.stem("caresses"), "caress");
assert.equal(rules.stem("ponies"), "poni");
assert.equal(rules.stem("cats"), "cat");
assert.equal(rules.measure("trouble"), 1);
