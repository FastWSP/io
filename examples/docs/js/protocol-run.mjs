import assert from "node:assert/strict";
import { ground, host, make, measure } from "@fastwsp/fastwsp";
const { diff } = ground.edit;
const { judge, plan } = host.protocol;
const { Task } = host.task;
const { fromRule } = make.data;
const { plant } = make.fault;
const { SuccessRule } = measure.stat;

const d7 = fromRule("D7");
// P5, the healthy control: leaving the network as it is is allowed.
const task = Task.healthy(d7, d7.reference, 0);
const rule = new SuccessRule("P5", {});
// Two arms, 4 repeats: every refusal comes now, before any call.
const run = plan(task, rule, rule.digest(), ["keep", "break"], 4, 1, 0);
const harm = String(diff(d7.reference, plant(d7.reference, "hot_unit", { unit: 1 })));
const outcomes = run.calls.map((call, i) => run.start(i).submit(call[3] === "keep" ? "" : harm));
const record = judge(run, outcomes);
assert.equal(record.calls.length, 8);
// Each arm judged by the rule, its repeats together.
const tags = record.judgements.map(([, judgement]) => judgement[0]);
assert.deepEqual(tags, ["success", "failed"]);
