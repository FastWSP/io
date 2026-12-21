import assert from "node:assert/strict";
import { know, make } from "@fastwsp/fastwsp";
const { dropUnheardInput } = know.shrink;
const { xor } = make.build;
const { addSilentInput } = make.grow;

const more = addSilentInput(xor());
assert.ok(dropUnheardInput(more, 2).equals(xor()));
// Input 0 is heard: refused.
assert.throws(() => dropUnheardInput(xor(), 0));
