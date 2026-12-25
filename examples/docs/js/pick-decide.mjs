import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rule } = ground.pick;

const rule = new Rule("1/2", 0);
assert.equal(rule.text(), "pick-rule\nabove 0\nat-least none\nmargin 1/2\n");
assert.equal(rule.above, "0");
assert.equal(rule.atLeast, undefined);
// A negative margin is refused.
assert.throws(() => new Rule(-1));
rule.free();
