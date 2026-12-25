import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { NameRules, checkName, name } = ground.token;

const rules = NameRules.read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a");
const found = name(rules, "HTTPServer2Go");
const seen = found.pieces().map((p) => [p.start, p.end, p.label]);
// HTTP, then Server by rule 1, 2 by rule 2 and Go by rule 3; the labels cross as their
// numbers, 1 where a run starts and 2 + k where rule k cuts.
assert.deepEqual(seen, [[0, 4, 1], [4, 10, 3], [10, 11, 4], [11, 13, 5]]);
assert.ok(checkName(rules, "HTTPServer2Go", found));
for (const value of [rules, found]) value.free();
