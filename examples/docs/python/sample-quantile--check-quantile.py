from fractions import Fraction

from fastwsp.measure.sample import Quantile, check_quantile, quantile

sample = [1, 2, 4, 8, 16]
q = quantile(sample, Fraction(2, 5), 6)
shuffled = [8, 1, 16, 4, 2]
assert check_quantile(shuffled, q)
forged = Quantile(q.rule, q.p, q.count, q.lower_index, q.upper_index, q.weight,
                  q.lower, q.upper, Fraction(3))
assert not check_quantile(sample, forged)
