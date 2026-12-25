import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { NameRules, name, nameWords } = ground.token;

const rules = NameRules.read("names\nseparators _\ncuts l|U a|9 9|a");
assert.deepEqual(nameWords("x86_64", name(rules, "x86_64")), ["x", "86", "64"]);
// The tokens of another name do not fit this one.
assert.throws(() => nameWords("x86", name(rules, "x86_64")));
rules.free();
