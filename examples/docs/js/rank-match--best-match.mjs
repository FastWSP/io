import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Rule } = ground.pick;
const { Collection, bestMatch, verifyMatch } = measure.rank;

const docs = [[0, 1, 1], [1, 2], [2, 2, 3]];
const c = new Collection();
for (const d of docs) c.add(d);
const [k1, b] = ["6/5", "3/4"];
// At least 1, to count as a match at all.
const rule = new Rule(0, undefined, 1);
// By BM25 document 2 alone leads; with the floor, documents 0 and 2 tie, one term each.
const m = bestMatch(c, [3, 1, 0], docs, k1, b, 16, rule);
assert.deepEqual([m.decision.verdict, m.decision.tied], ["tied", [0, 2]]);
assert.deepEqual(m.carried, [[[0, "20885"]], [[3, "20885"]]]);
assert.deepEqual(verifyMatch(c, [3, 1, 0], docs, k1, b, 16, rule, m), []);
// A term in two documents of three adds nothing: no document matches.
const none = bestMatch(c, [1], docs, k1, b, 16, rule);
assert.deepEqual([none.decision.verdict, none.slack], ["nothing", 0]);
for (const value of [m, none, rule, c]) value.free();
