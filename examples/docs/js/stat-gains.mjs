import assert from "node:assert/strict";
import { ground, make, measure, search } from "@fastwsp/fastwsp";
const { Network } = ground.net;
const { fromRule, split } = make.data;
const { Budget, Host } = measure.oracle;
const { gains } = measure.stat;
const { reference } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(0));
// A run that left the reference in place: a full repair, recorded as the reference arm ends it.
const run = reference(host, Network.zerosLike(d7.reference), d7.reference);
const g = gains([run]);
assert.equal(g.recovery, "1");
assert.deepEqual([g.full, g.runs], [1, 1]);
assert.equal(g.seen, null); // it scored nothing
