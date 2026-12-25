import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Rule } = ground.pick;
const { Collection, bestMatch } = measure.rank;

const docs = [[0, 1, 1], [1, 2], [2, 2, 3]];
const c = new Collection();
for (const d of docs) c.add(d);
// The best must score above 0; no margin beyond the slack.
const rule = new Rule(0, 0);
const m = bestMatch(c, [0], docs, "6/5", "3/4", 16, rule);
assert.deepEqual([m.slack, m.decision.verdict, m.decision.choice], [3, "chosen", 0]);
assert.deepEqual([m.carried, m.scores], [[[[0, "20885"]]], ["20885"]]);
assert.ok(m.text().endsWith("tied 0\ngap 20885\ncarried 0 0:20885\n"));
assert.deepEqual(m.bytes(), new TextEncoder().encode(m.text()));
assert.ok(m.digest().startsWith("99fc4ed9"));
for (const value of [m, rule, c]) value.free();
