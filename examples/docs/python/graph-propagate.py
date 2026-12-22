from fractions import Fraction
from fastwsp.ground.graph import Rows, propagate

# A path 0 → 1 → 2, restarting at 0, damping 1/2, two steps.
rows = Rows(3, [(0, 1, 1), (1, 2, 1)])
half = Fraction(1, 2)
p = propagate(rows, [(0, 1)], half, 2)
# Exactly: x₂ = (1/2, 1/4, 1/4). Here every floor is exact, so the slack is 0.
assert p.lower(0) == half
assert p.upper(1) == Fraction(1, 4)
assert p.slack == 0
# Nodes 1 and 2 are tied exactly, and are given as one group.
assert p.top(2) == [[0], [1, 2]]
