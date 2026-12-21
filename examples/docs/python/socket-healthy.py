from fastwsp.host.socket import Session
from fastwsp.host.task import Task
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget

d7 = from_rule("D7")
task = Task.healthy(d7, d7.reference, 0)
# The empty edit is a permitted answer: the network is already right.
outcome = Session("healthy", task, d7, split(d7, 1, 5), Budget(0)).submit("")
assert outcome.verdict == (True, 0)  # unchanged, no damage
