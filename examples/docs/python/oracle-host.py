from fastwsp import BudgetSpent
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget, Host

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(1))
aim = host.aim
# A candidate that fails a gate is told which, and costs no call.
assert aim.evaluate("not a network") == (None, ["shape"])
assert aim.calls == 0
# A scored call: the reference gets every point of the aim part right.
assert aim.evaluate(d7.reference) == (1, [])
assert aim.remaining == 0
try:
    aim.evaluate(d7.reference)
    raise AssertionError("a second call was scored")
except BudgetSpent:
    pass
