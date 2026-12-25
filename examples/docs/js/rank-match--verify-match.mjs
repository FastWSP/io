import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Rule } = ground.pick;
const { Collection, Match, bestMatch, verifyMatch } = measure.rank;

const docs = [[0, 1, 1], [1, 2], [2, 2, 3]];
const c = new Collection();
for (const d of docs) c.add(d);
const [k1, b] = ["6/5", "3/4"];
const rule = new Rule(0, 0);
const m = bestMatch(c, [0], docs, k1, b, 16, rule);
assert.deepEqual(verifyMatch(c, [0], docs, k1, b, 16, rule, m), []);
// A match that carries one unit more is found.
const forged = new Match(m.slack, m.decision, [[[0, 20886]]]);
assert.ok(verifyMatch(c, [0], docs, k1, b, 16, rule, forged).length > 0);
for (const value of [m, forged, rule, c]) value.free();
