from fastwsp import Refused
from fastwsp.host.socket import Session
from fastwsp.host.task import Task
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget

d7 = from_rule("D7")
faulty = plant(d7.reference, "hot_unit", unit=1)
parts = split(d7, 1, 5)
session = Session("budgeted", Task.repair(d7, faulty, 5, parts), d7, parts, Budget(5))
assert session.remaining == 5
# A host with no calls left is the zero-feedback setting, not this one.
try:
    Session("budgeted", Task.repair(d7, faulty, 0, parts), d7, parts, Budget(0))
    raise AssertionError("a budgeted session with no calls was started")
except Refused:
    pass
