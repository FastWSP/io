import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Span } = ground.span;
const { NameRules, Tokens, checkName, name } = ground.token;

const rules = NameRules.read("names\nseparators _\ncuts l|U");
assert.ok(checkName(rules, "fooBar", name(rules, "fooBar")));
// The cut left out: a rule holds inside the one token, which starts a run, label 1.
const whole = new Tokens("byte", 6, [new Span(0, 6, 1)]);
assert.ok(!checkName(rules, "fooBar", whole));
for (const value of [rules, whole]) value.free();
