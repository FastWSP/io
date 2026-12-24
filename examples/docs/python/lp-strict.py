from fractions import Fraction
from fastwsp.ground.lp import feasible, verify_feasible

# 0 < x < 1: the point half way, which keeps a half from both rows.
rows = [([1], 1), ([-1], 0)]
half = Fraction(1, 2)
answer = feasible(rows, [True, True])
assert answer == ("point", [half], half)
assert verify_feasible(rows, [True, True], answer) == []
