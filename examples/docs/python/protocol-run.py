from fastwsp.ground.edit import diff
from fastwsp.host.protocol import judge, plan
from fastwsp.host.task import Task
from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.measure.stat import SuccessRule

d7 = from_rule("D7")
# P5, the healthy control: leaving the network as it is is allowed.
task = Task.healthy(d7, d7.reference, 0)
rule = SuccessRule("P5")
# Two arms, 4 repeats: every refusal comes now, before any call.
run = plan(task, rule, rule.digest(), ["keep", "break"], 4, 1, 0)
harm = str(diff(d7.reference, plant(d7.reference, "hot_unit", unit=1)))
outcomes = []
for i, call in enumerate(run.calls):
    answer = "" if call[3] == "keep" else harm
    outcomes.append(run.start(i).submit(answer))
record = judge(run, outcomes)
assert len(record.calls) == 8
# Each arm judged by the rule, its repeats together.
tags = [judgement[0] for _, judgement in record.judgements]
assert tags == ["success", "failed"]
