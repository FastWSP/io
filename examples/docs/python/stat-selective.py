from fractions import Fraction
from fastwsp.measure.stat import selective

s = selective([1, None, 0, 2], [1, 1, 1, 2])
assert (s.right, s.wrong, s.asked) == (2, 1, 1)
assert s.coverage == Fraction(3, 4)
assert s.risk == Fraction(1, 3)  # wrong among the answered
