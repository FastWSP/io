from fractions import Fraction

from fastwsp.measure.sample import Quantile, quantile

sample = [1, 2, 3, 4]
median = quantile(sample, Fraction(1, 2), 7)
assert median.value == Fraction(5, 2)
assert len(median.bytes()) == 208
assert Quantile.read(median.bytes()) == median
