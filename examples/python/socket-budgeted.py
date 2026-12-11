from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.ground.edit import apply
from fastwsp.host.task import Task
from fastwsp.host.socket import budgeted
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
parts = split(t, 20261204)
hot = plant(t.reference, "hot_unit", unit=3)
task = Task.repair(t, hot, 5, parts)
edits = ["L1.b[3] = 0", "L1.W[3, :] *= 0\nL1.b[3] = 0", "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20"]

def programmer(view, oracle):
    scores = [oracle.evaluate(apply(hot, edit))[0] for edit in edits]
    print("aim scores", *scores)
    return edits[scores.index(max(scores))]

host = Host(t, parts, Budget(5))
out = budgeted(task, programmer, host)
recovery, edit, full = out.verdict
print(f"recovery {recovery}, edit {edit}, full {full}")
print(f"calls {out.calls}, left {host.remaining}")
