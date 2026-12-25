from fractions import Fraction

from fastwsp.measure.score import PairsFold

fold = PairsFold()
for s in [3, 5, 5, 9]:
    fold.add_high(s)
for s in [1, 5, 7]:
    fold.add_low(s)
pairs = fold.result()
assert (pairs.greater, pairs.tied, pairs.less) == (6, 2, 4)
assert pairs.share == Fraction(7, 12)
