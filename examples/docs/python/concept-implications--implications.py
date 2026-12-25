from fastwsp import BudgetSpent
from fastwsp.make.concept import Context, implications

# Each object has one attribute: any two of them give the third.
c = Context(3, [[0], [1], [2]])
base = implications(c, 8)  # 5 closed sets and 3 pseudo-closed: t = 8
assert len(base) == 3
assert base.rules[0] == ((1, 2), (0,))
try:
    implications(c, 7)
    raise AssertionError("a budget of 7 made a base that meets 8 sets")
except BudgetSpent as refused:
    assert refused.budget == 7
