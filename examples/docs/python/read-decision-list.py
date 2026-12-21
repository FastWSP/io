from fastwsp import Refused
from fastwsp.know.read import RuleList

rules = RuleList("if x0 >= 5: 1\nelif x0 + x1 > 6: 2\nelse: 0", 2, 3)
assert rules.decide([7, 9]) == 1
assert rules.decide([3, 4]) == 2
assert rules.size == 2
# `>` is read in place as `>=`.
assert rules == RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)
try:
    RuleList("if x0 * x1 >= 5: 1\nelse: 0", 2, 3)
    raise AssertionError("a product was read")
except Refused:
    pass
