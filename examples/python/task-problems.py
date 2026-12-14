from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task

t = from_rule("D5")
faulty = plant(t.reference, "output_bias", row=0)
task = Task.repair(t, faulty, 0, split(t, 20261204))
print(task.problem, task.kind)
for name, value in task.view():
    print(f"{name}: {value}")

for answer in ["L3.b[0] = 1", "L3.b[0] += 1"]:
    recovery, edit, full = task.score(answer)
    print(f"{answer} -> recovery {recovery}, edit {edit}, full {full}")
tag, reasons = task.score("not an edit")
print(f"not an edit -> {tag}: {', '.join(reasons)}")
