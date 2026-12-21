from fractions import Fraction
from fastwsp.measure.stat import depth, width

q = Fraction(1, 4)
# Two fresh candidates: 1 − (3/4)²
assert width(q, 2) == Fraction(7, 16)
# One candidate revised once, a revision succeeding half the time: 1 − (3/4)(1/2)
assert depth(q, Fraction(1, 2), 2) == Fraction(5, 8)
