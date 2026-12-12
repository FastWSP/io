from fastwsp import BudgetSpent, OutsideDomain
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task
from fastwsp.host.socket import Session
from fastwsp.measure.oracle import Budget

t = from_rule("D5")
parts = split(t, 20261204)
faulty = plant(t.reference, "output_bias", row=0)
task = Task.repair(t, faulty, 0, parts)

session = Session("once", task, t, parts, Budget(0))
ticket = session.offer(faulty)
try:
    session.score(ticket)
except BudgetSpent as e:
    print(f"tried the oracle: BudgetSpent, {e}")
out = session.submit("L3.b[0] = 1")
recovery, edit, full = out.verdict
print(f"recovery {recovery}, edit {edit}, full {full}")
print(f"calls {out.calls}")
try:
    Session("once", task, t, parts, Budget(5))
except OutsideDomain as e:
    print(f"OutsideDomain: {e}")
