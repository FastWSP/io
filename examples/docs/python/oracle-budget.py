from fastwsp import BudgetSpent
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget, Host

d7 = from_rule("D7")
# Budget(0): the zero-feedback setting. The first scored call is refused.
host = Host(d7, split(d7, 1, 5), Budget(0))
try:
    host.aim.evaluate(d7.reference)
    raise AssertionError("a call was scored")
except BudgetSpent as refused:
    assert "0" in str(refused)
