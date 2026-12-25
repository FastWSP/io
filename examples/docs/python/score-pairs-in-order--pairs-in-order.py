from fractions import Fraction

from fastwsp.measure.score import pairs_in_order

q = Fraction
pairs = pairs_in_order([q(1, 2)], [q(1, 3), q(1, 2), q(2, 3)])
assert (pairs.greater, pairs.tied, pairs.less) == (1, 1, 1)
assert pairs.share == q(1, 2)
