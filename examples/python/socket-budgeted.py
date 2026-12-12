from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.ground.edit import apply
from fastwsp.host.task import Task
from fastwsp.host.socket import Session
from fastwsp.measure.oracle import Budget

t = from_rule("D5")
parts = split(t, 20261204)
hot = plant(t.reference, "hot_unit", unit=3)
task = Task.repair(t, hot, 5, parts)
edits = ["L1.b[3] = 0", "L1.W[3, :] *= 0\nL1.b[3] = 0", "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20"]

session = Session("budgeted", task, t, parts, Budget(5))
tickets = [session.offer(apply(hot, edit)) for edit in edits]
scores = [session.score(ticket)[0] for ticket in reversed(tickets)][::-1]
print("aim scores", *scores)
left = session.remaining
out = session.submit(edits[scores.index(max(scores))])
recovery, edit, full = out.verdict
print(f"recovery {recovery}, edit {edit}, full {full}")
print(f"calls {out.calls}, left {left}")
