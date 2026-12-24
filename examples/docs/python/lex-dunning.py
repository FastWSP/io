from fractions import Fraction

from fastwsp.ground.lex import log_likelihood

# 30 of 100 against 10 of 100.
found = log_likelihood(30, 100, 10, 100)
ratio = found.ratio
assert 12.97 < ratio.lo and ratio.hi < 12.98 and ratio.hi - ratio.lo < 1e-11
assert found.ordering == 1
# Above 7.88, the 99.5% point of χ² with one degree of freedom, and proved so.
assert found.reaches(Fraction(788, 100)) is True
# Equal proportions: exactly 0.
assert log_likelihood(3, 10, 30, 100).ratio.hi == 0.0
