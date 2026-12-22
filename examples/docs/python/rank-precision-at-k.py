from fractions import Fraction
from fastwsp.measure.rank import precision_at_k

# Järvelin & Kekäläinen's (2000) gain vector: 3 of the first 5 are relevant.
g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
assert precision_at_k(g, 5) == Fraction(3, 5)
assert precision_at_k(g, 20) == Fraction(7, 20)  # the missing 10 are not relevant
