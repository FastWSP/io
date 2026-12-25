from fractions import Fraction

from fastwsp import BudgetSpent
from fastwsp.ground.seed import choose

gaps = [Fraction(0), Fraction(-1), Fraction(-1, 2)]
c = choose(gaps, "exp", 7, "choice", 0, 64)
assert (c.index, c.draws, c.refused) == (0, 1, 0)
weights = [Fraction(w) for w in (1, 2, 3)]
try:
    choose(weights, "plain", 7, "choice", 0, 0)
    raise AssertionError("a draw was made with no budget")
except BudgetSpent:
    pass
