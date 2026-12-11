from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task
from fastwsp.host.protocol import run
from fastwsp.measure.stat import SuccessRule

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
task = Task.repair(t, hot, 2, split(t, 20261204))
rule = SuccessRule("P2", budget=2)
arms = [
    ("fix", lambda view, oracle: "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20"),
    ("blank", lambda view, oracle: None),
]
record = run(task, rule, rule.digest, arms, 4, 20261204)
print("order", record.order, "calls", len(record.calls))
for name, (tag, unmet, figures) in record.judgements:
    recovery, placebo, over_search, _ = figures
    print(f"{name} {tag}: recovery {recovery}, placebo {placebo}, over search {over_search}")
    for condition, reason in unmet:
        print(f"  {condition}: {reason}")
