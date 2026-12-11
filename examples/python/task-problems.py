from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task, view, score

t = from_rule("D5")
faulty = plant(t.reference, "output_bias", row=0)
task = Task.repair(t, faulty, 0, split(t, 20261204))
print(task.problem, task.kind)
for name, value in view(task):
    print(f"{name}: {value}")

for answer in ["L3.b[0] = 1", "L3.b[0] += 1"]:
    recovery, edit, full = score(task, answer)
    print(f"{answer} -> recovery {recovery}, edit {edit}, full {full}")
tag, reasons = score(task, "not an edit")
print(f"not an edit -> {tag}: {', '.join(reasons)}")
