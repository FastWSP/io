import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { NameRules, name, nameWords } = ground.token;

const rules = NameRules.read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a");
assert.deepEqual([rules.separators(), rules.cuts, rules.cut(1)], [["_", "-", "."], 4, "U|Ul"]);
for (const written of ["fooBar", "FooBar", "foo_bar", "FOO__BAR", "foo-bar", "foo.bar"]) {
  assert.deepEqual(nameWords(written, name(rules, written)), ["foo", "bar"]);
}
// A table has no equals here: by its one text, the same digest is the same table.
const read = NameRules.read(rules.text());
assert.equal(read.digest(), rules.digest());
for (const value of [rules, read]) value.free();
