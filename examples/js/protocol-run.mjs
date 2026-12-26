import { make, measure, host } from "@fastwsp/fastwsp";
const { Task } = host.task;
const { plan, judge } = host.protocol;

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const task = Task.repair(t, hot, 2, make.data.split(t, 20261204));
const rule = new measure.stat.SuccessRule("P2", { budget: 2 });
const answers = { fix: "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20", blank: null };

const p = plan(task, rule, rule.digest(), Object.keys(answers), 4, 20261204);
const sessions = p.calls.map((_, i) => p.start(i));
const outcomes = sessions.map((session, i) => session.submit(answers[p.calls[i][3]]));
const record = judge(p, outcomes);
const order = JSON.stringify(record.order).replaceAll(",", ", ");
console.log(`order ${order} calls ${record.calls.length}`);
for (const [name, [tag, unmet, figures]] of record.judgements) {
  const [recovery, placebo, overSearch] = figures;
  console.log(
    `${name} ${tag}: recovery ${recovery}, placebo ${placebo}, over search ${overSearch}`,
  );
  for (const [condition, reason] of unmet) console.log(`  ${condition}: ${reason}`);
}
