import assert from "node:assert/strict";
import { ground, make, measure, search } from "@fastwsp/fastwsp";
const { Network } = ground.net;
const { fromRule, split } = make.data;
const { Budget, Host, Run } = measure.oracle;
const { reference } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(0));
const start = Network.zerosLike(d7.reference);
// The host records a run as an arm ends it: here the reference arm, which leaves the reference in place.
const run = reference(host, start, d7.reference);
assert.equal(run.reported, run.ceiling);
const bytes = run.bytes();
assert.ok(new TextDecoder().decode(bytes).startsWith("record 7\narm-run\n"));
assert.deepEqual(Run.read(bytes).bytes(), bytes);
// The record was the host's one reading of the report part.
assert.throws(() => host.report(start));
