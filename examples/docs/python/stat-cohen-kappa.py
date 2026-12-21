from fractions import Fraction
from fastwsp.measure.stat import inter_coder

k = inter_coder([0, 0, 1, 1], [0, 1, 1, 1], 2)
assert k.observed == Fraction(3, 4)
# Cohen: chance from each coder's own shares, 1/2 · 1/4 + 1/2 · 3/4.
assert (k.cohen_expected, k.cohen_kappa) == (Fraction(1, 2), Fraction(1, 2))
# Scott: chance from the pooled shares, (3/8)² + (5/8)².
assert (k.scott_expected, k.scott_pi) == (Fraction(17, 32), Fraction(7, 15))
