from fractions import Fraction
from fastwsp.measure.rank import average_precision

# The TREC appendix's example: relevant at ranks 1, 2, 4 and 7, four relevant in all.
g = [1, 1, 0, 1, 0, 0, 1]
ap = average_precision(g, 4)
assert ap.exact == Fraction(93, 112)  # (1 + 1 + 3/4 + 4/7) / 4
assert ap.bounds.contains(Fraction(93, 112))
# A fifth relevant document never retrieved.
assert average_precision(g, 5).exact == Fraction(93, 140)
