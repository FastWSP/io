from fastwsp import BudgetSpent
from fastwsp.ground.edit import diff
from fastwsp.host.socket import Session
from fastwsp.host.task import Task
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget

d7 = from_rule("D7")
faulty = plant(d7.reference, "hot_unit", unit=1)
parts = split(d7, 1, 5)
task = Task.repair(d7, faulty, 0, parts)
session = Session("once", task, d7, parts, Budget(0))
# No look at a score: every offer is BudgetSpent, and costs nothing.
ticket = session.offer(d7.reference)
try:
    session.score(ticket)
    raise AssertionError("a score was seen")
except BudgetSpent:
    pass
outcome = session.submit(str(diff(faulty, d7.reference)))
recovery, edit, full = outcome.verdict
assert full
