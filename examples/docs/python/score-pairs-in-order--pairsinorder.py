from fractions import Fraction

from fastwsp.measure.score import PairsInOrder

pairs = PairsInOrder(6, 2, 4, 4, 3)
assert pairs.twice == 14
assert pairs.share == Fraction(7, 12)
