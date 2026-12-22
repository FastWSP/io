from fractions import Fraction
from fastwsp.measure.rank import normalized_cumulated_gain

# Their G' against their ideal I' = 3, 3, 3, 2, 2, 2, 1, 1, 1, 1: nCG'[2] = 5/6.
g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
n = normalized_cumulated_gain(g, [1, 2, 3, 1, 2, 3, 1, 2, 3, 1])
assert (n[0], n[1], n[9]) == (1, Fraction(5, 6), Fraction(16, 19))
