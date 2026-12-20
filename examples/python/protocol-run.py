from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task
from fastwsp.host.protocol import plan, judge
from fastwsp.measure.stat import SuccessRule

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
task = Task.repair(t, hot, 2, split(t, 20261204))
rule = SuccessRule("P2", budget=2)
answers = {"fix": "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20", "blank": None}

p = plan(task, rule, rule.digest(), list(answers), 4, 20261204)
sessions = [p.start(i) for i in range(len(p.calls))]
outcomes = [session.submit(answers[call[3]]) for session, call in zip(sessions, p.calls)]
record = judge(p, outcomes)
print("order", record.order, "calls", len(record.calls))
for name, (tag, unmet, figures) in record.judgements:
    recovery, placebo, over_search, _ = figures
    print(f"{name} {tag}: recovery {recovery}, placebo {placebo}, over search {over_search}")
    for condition, reason in unmet:
        print(f"  {condition}: {reason}")
