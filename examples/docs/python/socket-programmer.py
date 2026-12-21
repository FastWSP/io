from fastwsp.ground.edit import diff
from fastwsp.host.socket import Session
from fastwsp.host.task import Task
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget

d7 = from_rule("D7")
faulty = plant(d7.reference, "hot_unit", unit=1)
parts = split(d7, 1, 5)
task = Task.repair(d7, faulty, 2, parts)
session = Session("budgeted", task, d7, parts, Budget(2))
# The caller shows the view, offers candidates, scores them when it likes, and submits.
assert session.view.startswith(b"task 6\nrepair\n")
ticket = session.offer(faulty)
assert session.score(ticket)[0] < 1
outcome = session.submit(str(diff(faulty, d7.reference)))
recovery, edit, full = outcome.verdict
assert full
assert outcome.calls == 1
